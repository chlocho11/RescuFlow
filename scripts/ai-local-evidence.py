"""Read existing local monitoring files without fetching or rewriting source times.

Coordinates are used only by the trusted selector; its resulting bundle has no
precise rescue/station coordinates. No JPS or external network request is made.
"""
from collections import Counter
from datetime import datetime, timedelta
import json
import math
from pathlib import Path
import re
import sys


def _load(path):
    if path.stat().st_size > 4 * 1024 * 1024:
        raise ValueError('Monitoring file exceeds local size limit')
    return json.loads(path.read_text(encoding='utf-8-sig'))


def _time(value):
    if not isinstance(value, str):
        return False
    try:
        return datetime.fromisoformat(value.replace('Z', '+00:00')).tzinfo is not None
    except ValueError:
        return False


def _number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def monitoring_candidates(repo_root, published=None):
    root = Path(repo_root)
    result = {'items': [], 'limitations': []}
    configs = [
        ('selangorJpsStations.json', 'jps-water-levels.json', 'river_level', 'levelM', 'm', False),
        ('jpsRainfallStations.json', 'jps-rainfall.json', 'rainfall', 'oneHourMm', 'mm/hour', True),
    ]
    for catalogue, saved, kind, value_field, unit, with_state in configs:
        try:
            stations = _load(root / 'user-web/src/components/maps' / catalogue)
            payload = (_load(root / 'user-web/public/data' / saved) if published is None
                       else published.get('water' if kind == 'river_level' else 'rainfall'))
            if not isinstance(stations, list) or payload.get('schemaVersion') != 1 or not isinstance(payload.get('stations'), list):
                raise ValueError('Invalid local monitoring format')
            def key(row):
                return (row.get('state'), row.get('historyKey')) if with_state else row.get('historyKey')
            readings = [row for row in payload['stations'] if isinstance(row, dict)]
            counts = Counter(key(row) for row in readings)
            catalogue_counts = Counter(key(row) for row in stations if isinstance(row, dict))
            by_key = {key(row): row for row in readings if counts[key(row)] == 1}
            for station in stations:
                if not isinstance(station, dict) or catalogue_counts[key(station)] != 1:
                    continue
                row = by_key.get(key(station))
                if not row or row.get('sourceStatus') != 'read':
                    continue
                value = row.get(value_field)
                lat, lng = station.get('lat'), station.get('lng')
                if not _number(value) or value == -9999 or (kind == 'rainfall' and value < 0):
                    continue
                if not _number(lat) or not _number(lng) or abs(lat) > 90 or abs(lng) > 180:
                    continue
                if not _time(row.get('observedAt')) or not _time(row.get('retrievedAt')):
                    continue
                state = f"{station['state']}:" if with_state else ''
                result['items'].append({
                    'id': f"jps:{kind}:{state}{station['historyKey']}",
                    'kind': kind, 'source': 'JPS Public Infobanjir',
                    'lat': lat, 'lng': lng, 'value': value, 'unit': unit,
                    'observed_at': row['observedAt'], 'fetched_at': row['retrievedAt'],
                    'scope': station.get('district', ''),
                    'station_name': station.get('name') or station['historyKey'],
                    'warning_threshold': (row.get('thresholds') or {}).get('warningM'),
                    'alert_threshold': (row.get('thresholds') or {}).get('alertM'),
                    'danger_threshold': (row.get('thresholds') or {}).get('dangerM'),
                })
        except (OSError, ValueError, TypeError, KeyError, AttributeError):
            result['limitations'].append(f'{"Local" if published is None else "Published"} {kind} observations unavailable or invalid.')
    return result


def load_towns(repo_root):
    """Parse the existing static approved catalogue; never execute TypeScript."""
    path = Path(repo_root) / 'supabase/functions/_shared/homeAreas.ts'
    pattern = r'^\s*"([^"]+)":\s*\{\s*lat:\s*(-?\d+(?:\.\d+)?),\s*lng:\s*(-?\d+(?:\.\d+)?),\s*district:\s*"([^"]+)"\s*\},?\s*$'
    return {town: {'lat': float(lat), 'lng': float(lng), 'district': district}
            for town, lat, lng, district in re.findall(pattern, path.read_text(encoding='utf-8-sig'), re.M)}


def report_district(original, towns):
    """Count only explicit unambiguous town names, never nearest-town guesses."""
    address = original.get('location', {}).get('address', '')
    if not isinstance(address, str):
        return None
    # Match longer names first so Kuala Selangor does not also match Selangor
    # substrings and a name embedded inside another recognised town is not reused.
    matched = set()
    remaining = address
    for town in sorted(towns, key=len, reverse=True):
        pattern = r'(?<!\w)' + re.escape(town) + r'(?!\w)'
        if re.search(pattern, remaining, re.I):
            matched.add(towns[town]['district'])
            remaining = re.sub(pattern, ' ', remaining, flags=re.I)
    return next(iter(matched)) if len(matched) == 1 else None


def warning_candidates(cache, at):
    """Read only bulletins observed in the local cache by the report time."""
    if not cache or not isinstance(cache[0], list) or not cache[1] or cache[1] > at:
        return []
    result = []
    for n, bulletin in enumerate(cache[0]):
        if not isinstance(bulletin, dict) or not all(_time(bulletin.get(k)) for k in ('validFrom','validTo','issuedAt')):
            continue
        issued = datetime.fromisoformat(bulletin['issuedAt'].replace('Z','+00:00'))
        valid_from = datetime.fromisoformat(bulletin['validFrom'].replace('Z','+00:00'))
        valid_to = datetime.fromisoformat(bulletin['validTo'].replace('Z','+00:00'))
        if issued > cache[1] or issued > at or valid_from >= valid_to:
            continue
        if valid_from > at:
            continue
        districts = bulletin.get('districts')
        if not isinstance(districts, list):
            continue
        for scope in districts:
            if isinstance(scope, str):
                result.append(dict(id=f'warning:{n}:{scope}', kind='warning', scope=scope,
                                   source='MET Malaysia', value=bulletin.get('title'),
                                   issued_at=bulletin['issuedAt'], valid_until=bulletin['validTo'],
                                   fetched_at=cache[1].isoformat()))
    return result

def build_evidence_bundle(original, now, repo_root, cache_candidates=None, published=None, warning_cache=None):
    root = Path(repo_root)
    service = str(root / 'ai-service')
    if service not in sys.path:
        sys.path.insert(0, service)
    from app.evidence import select_evidence
    candidates = monitoring_candidates(root, published)
    try:
        towns = load_towns(root)
        district = report_district(original, towns)
    except (OSError, ValueError):
        district = None
        towns = {}
    location = original.get('location') or {}
    point = location.get('point') or {} if location.get('confirmed') is True else {}
    if not point:
        district = None
    selected = select_evidence(
        candidates['items'] + list(cache_candidates or []),
        latitude=point.get('lat'), longitude=point.get('lng'), now=now,
        areas=[district] if district else [], use_published=published is not None,
    )
    selected['limitations'] = list(dict.fromkeys([
        *selected.get('limitations', []), *candidates['limitations'],
        *([] if district else ['District could not be confidently matched; area warnings excluded.']),
        *([] if cache_candidates else ['No local forecast or official warning cache supplied; no new feed retrieval was attempted.']),
    ]))
    selected['checks'] = alignment_checks(original, district, towns, selected['items'],
                                          candidates['items'] + list(cache_candidates or []), now=now,
                                          use_published=published is not None, warning_cache=warning_cache)
    return selected


def alignment_checks(original, district, towns, selected, raw, now=None, use_published=False, warning_cache=None):
    from app.evidence import distance_km
    checks = []

    def coverage(reason, source_times=(), expiry=None):
        if now is None:
            return None
        eligible = expiry is not None and (expiry > now or (use_published and expiry == now)) and bool(source_times)
        return dict(usable=eligible, checked_at=now.isoformat(),
                    valid_until=(expiry if expiry is not None else now).isoformat(),
                    reason=reason, sources=[dict(name=name, timestamp=stamp)
                                            for name, stamp in source_times])

    def reading_coverage(item):
        if now is None:
            return None
        stamps = [('Fetched', item.get('fetched_at'))]
        stamps.insert(0, ('Issued' if item['kind'] == 'warning' else 'Observed',
                          item.get('issued_at') if item['kind'] == 'warning' else item.get('observed_at')))
        if any(not _time(stamp) for _, stamp in stamps):
            return coverage('A required source timestamp is missing.')
        parsed = [datetime.fromisoformat(stamp.replace('Z', '+00:00')) for _, stamp in stamps]
        if any(stamp > now + timedelta(minutes=2) for stamp in parsed):
            return coverage('A source timestamp is in the future.')
        expires = parsed[-1] + timedelta(minutes=30)
        if item['kind'] == 'warning':
            if not _time(item.get('valid_until')):
                return coverage('Warning expiry is unavailable.')
            expires = min(expires, datetime.fromisoformat(item['valid_until'].replace('Z', '+00:00')))
        else:
            expires = min(expires, parsed[0] + timedelta(minutes=30))
        times = [(f"{item['source']} · {label.lower()}", stamp) for label, stamp in stamps]
        if use_published and item['kind'] != 'warning':
            return coverage('Latest published observation selected at SOS submission; see source time.', times, now)
        return coverage('Applicable source data is available within its freshness window.'
                        if expires > now else 'The source data is stale or expired.', times, expires)

    def add(kind, status, detail, sources=(), data_coverage=None):
        check = dict(kind=kind, status=status, detail=detail, sources=list(sources))
        if now is not None:
            check['coverage'] = data_coverage or coverage('No usable check data was available.')
        checks.append(check)

    location = original.get('location', {})
    point = location.get('point') or {}
    confirmed = location.get('confirmed') is True and all(_number(point.get(k)) and abs(point[k]) <= limit
                                                        for k, limit in [('lat',90),('lng',180)])
    # Compare explicit place clues ("in front of", "at", "di", etc.); a town
    # mentioned in passing or an ambiguous shop name is not a rescue locality.
    text = original.get('description', '')
    clues = {info['district'] for town, info in towns.items()
             if re.search(r'\b(?:in front of|near|at|di|dekat)\s+' + re.escape(town) + r'\b', text, re.I)}
    if confirmed and district and len(clues) == 1:
        clue = next(iter(clues))
        add('location', 'supporting' if clue == district else 'discrepancy',
            f'Reported locality is in {clue}; the submitted pin address indicates {district}.',
            ['Citizen message and confirmed pin address (district comparison only).'],
            coverage('The reported locality was compared with the confirmed submission address.',
                     [('Citizen SOS and confirmed submission address', now.isoformat())],
                     now + timedelta(minutes=30)) if now is not None else None)
    else:
        add('location', 'insufficient', 'Citizen-confirmed rescue pin saved. No district comparison available.' if confirmed else 'Confirmed rescue pin unavailable.')

    by_id = {r.get('id'):r for r in raw}
    for kind, output in [('warning','warning'),('rainfall','rainfall'),('river_level','water_level')]:
        findings = []
        unavailable_coverage = None
        if confirmed:
            for item in selected:
                if item['kind'] != kind:
                    continue
                if item.get('historical') and not use_published:
                    unavailable_coverage = unavailable_coverage or reading_coverage(item)
                    continue
                value = item['value']
                if kind == 'warning':
                    if not item.get('issued_at') or not isinstance(value,str) or not value.strip():
                        continue
                    if not re.search(r'\b(?:heavy rain|continuous rain|flood|thunderstorms?)\b', value, re.I) or re.search(r'cancel|withdraw|ended|lifted|no (?:active )?warning', value, re.I):
                        continue
                    findings.append((True, f"{value} · {item['scope']}",
                                     f"{item['source']} · {item['issued_at']} to {item['valid_until']}",
                                     reading_coverage(item)))
                    continue
                candidate = by_id[item['id']]
                if not _number(value) or item['unit'] != ('m' if kind == 'river_level' else 'mm/hour'):
                    continue
                distance = distance_km(point['lat'], point['lng'], candidate['lat'], candidate['lng'])
                threshold = candidate.get('warning_threshold')
                danger = candidate.get('danger_threshold')
                alert = candidate.get('alert_threshold')
                if use_published and kind == 'river_level' and not (
                    all(_number(x) for x in (alert, threshold, danger)) and alert < threshold < danger
                ):
                    threshold = danger = None
                support = (value >= 11 if use_published else value > 0) if kind == 'rainfall' else _number(threshold) and value >= threshold
                detail = f"{value:g} {item['unit']} measured nearby"
                if kind == 'river_level':
                    detail += f" · {'at or above' if support else 'below'} station warning level {threshold:g} m" if _number(threshold) else ' · warning level unavailable'
                    if use_published and _number(danger) and value >= danger:
                        detail += ' · danger threshold reached'
                if kind == 'rainfall' and support:
                    detail += ' · danger threshold reached' if use_published and value > 30 else ' · supports nearby rainfall only'
                findings.append((support, detail, f"{item['source']} · {candidate.get('station_name', item['id'])} · {distance:.1f} km · {item['observed_at']}",
                                 reading_coverage(item)))
        if findings:
            support, detail, source, data_coverage = next((f for f in findings if f[0]), findings[0])
            add(output, 'supporting' if support else 'insufficient', detail, [source], data_coverage)
        elif (kind == 'warning' and confirmed and district and now is not None and warning_cache
              and isinstance(warning_cache[0], list) and warning_cache[1] is not None
              and timedelta(0) <= now - warning_cache[1] < timedelta(minutes=30)
              and all(isinstance(entry, dict) and isinstance(entry.get('title'), str)
                      and re.search(r'\b(?:heavy rain|continuous rain|flood|thunderstorms?)\b', entry['title'], re.I)
                      and isinstance(entry.get('districts'), list) and len(entry['districts']) > 0
                      and all(isinstance(area, str) for area in entry['districts'])
                      and all(_time(entry.get(key)) for key in ('validFrom', 'validTo', 'issuedAt'))
                      and datetime.fromisoformat(entry['validFrom'].replace('Z','+00:00')) < datetime.fromisoformat(entry['validTo'].replace('Z','+00:00'))
                      and datetime.fromisoformat(entry['issuedAt'].replace('Z','+00:00')) <= warning_cache[1]
                      for entry in warning_cache[0])):
            fetched = warning_cache[1]
            add(output, 'insufficient', f'No active official warning matched {district} at SOS submission.',
                ['MET Malaysia warning cache'],
                coverage('Official warning cache checked at submission.',
                         [('MET Malaysia · fetched', fetched.isoformat())], fetched + timedelta(minutes=30)))
        else:
            add(output, 'insufficient', 'No applicable report-time evidence available.',
                data_coverage=unavailable_coverage)
    return checks

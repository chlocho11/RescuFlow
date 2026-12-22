import math
from datetime import datetime, timedelta, timezone
from app.contracts import EvidenceItem


def distance_km(lat1, lng1, lat2, lng2):
    p1,p2 = math.radians(lat1),math.radians(lat2)
    dp,dl = math.radians(lat2-lat1),math.radians(lng2-lng1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 6371.0088 * 2 * math.asin(min(1,math.sqrt(a)))


def select_evidence(candidates, latitude, longitude, now, areas=None, use_published=False):
    areas = {area.strip().casefold() for area in (areas or [])}
    groups = {kind:[] for kind in ("river_level","rainfall","forecast","warning")}
    limitations = []
    for raw in candidates:
        try:
            item = EvidenceItem.model_validate_json(__import__("json").dumps({k:v for k,v in raw.items() if k not in ("lat","lng","warning_threshold","alert_threshold","danger_threshold","station_name")}))
            age = now-item.fetched_at
            if age < (timedelta(0) if use_published else -timedelta(minutes=2)):
                continue
            distance = 0
            if item.kind in ("river_level","rainfall"):
                if latitude is None or longitude is None or raw.get("lat") is None or raw.get("lng") is None:
                    continue
                if not (-90 <= raw["lat"] <=90 and -180 <= raw["lng"] <=180):
                    continue
                distance = distance_km(latitude,longitude,raw["lat"],raw["lng"])
                if distance > 30 or item.observed_at is None or item.observed_at > now + (timedelta(0) if use_published else timedelta(minutes=2)):
                    continue
                item.historical = now-item.observed_at >= timedelta(minutes=30)
            else:
                if not item.scope or item.scope.strip().casefold() not in areas:
                    continue
                fresh = timedelta(minutes=15 if item.kind=="forecast" else 30)
                if age >= fresh or item.valid_until is None or item.valid_until <= now:
                    continue
                if item.issued_at and item.issued_at > now+timedelta(minutes=2):
                    continue
            groups[item.kind].append((distance,item))
        except (ValueError,TypeError,KeyError):
            limitations.append("Some monitoring records could not be validated.")
    selected = []
    seen = set()
    for kind, records in groups.items():
        for _, item in sorted(records,key=lambda pair:(pair[0],pair[1].id))[:5]:
            if item.id in seen:
                continue
            seen.add(item.id)
            selected.append(item.model_dump(mode="json"))
    if any(x["historical"] for x in selected) and not use_published:
        limitations.append("Some readings are historical (30 minutes or older); they do not establish current conditions.")
    if not selected or (not use_published and not any(not x["historical"] for x in selected)):
        limitations.append("No current applicable monitoring evidence is available; conditions are unknown.")
    if latitude is None or longitude is None:
        limitations.append("Confirmed rescue coordinates are missing; nearby station selection is unavailable.")
    return {"items":selected,"limitations":list(dict.fromkeys(limitations))}

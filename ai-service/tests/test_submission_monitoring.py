from copy import deepcopy
import json
from app.submission_worker import monitoring_evidence
from app.contracts import EvidenceBundle
from app.evidence import select_evidence
from datetime import datetime, timezone

TIME = '2026-12-01T00:00:00Z'
OLD = '2026-11-01T00:00:00Z'
JOB = {'received_at': TIME, 'report': {'description': 'Floodwater rising'},
       'location': {'confirmed': True, 'address': 'Klang', 'point': {'lat': 3.048056, 'lng': 101.444806}}}
SNAPSHOT = {
    'water': {'schemaVersion': 1, 'stations': [{'historyKey': '27233', 'sourceStatus': 'read',
        'levelM': 2, 'thresholds': {'alertM': 1, 'warningM': 1.5, 'dangerM': 3}, 'observedAt': OLD, 'retrievedAt': OLD}]},
    'rainfall': {'schemaVersion': 1, 'stations': [{'state': 'SEL', 'historyKey': '3014080_',
        'sourceStatus': 'read', 'oneHourMm': 12, 'observedAt': OLD, 'retrievedAt': OLD}]},
    'warnings_fetched_at': TIME,
    'warnings': [{'title': 'Continuous Rain Warning', 'detail': 'Selangor (Klang)',
        'issuedAt': '2026-11-30T23:55:00Z', 'validFrom': '2026-11-30T23:55:00Z',
        'validTo': '2026-12-01T03:00:00Z', 'districts': ['Klang']}],
}


def test_latest_published_nearby_readings_and_matching_warning_support_context():
    bundle = monitoring_evidence(JOB, SNAPSHOT)
    EvidenceBundle.model_validate_json(json.dumps(bundle))
    checks = {item['kind']: item for item in bundle['checks']}
    for kind in ('warning', 'rainfall', 'water_level'):
        assert checks[kind]['status'] == 'supporting'
        assert checks[kind]['coverage']['usable'] is True
    assert checks['rainfall']['coverage']['sources'][0]['timestamp'] == OLD
    assert all('lat' not in item and 'lng' not in item for item in bundle['items'])


def test_outside_30km_missing_sources_and_expired_warning_never_support():
    job = deepcopy(JOB)
    job['location']['point'] = {'lat': 4.5, 'lng': 102}
    snapshot = deepcopy(SNAPSHOT)
    snapshot['warnings'][0]['validTo'] = TIME
    checks = {item['kind']: item for item in monitoring_evidence(job, snapshot)['checks']}
    assert all(checks[kind]['status'] == 'insufficient' for kind in ('warning', 'rainfall', 'water_level'))
    assert all(check['status'] == 'insufficient' for check in monitoring_evidence(JOB, None)['checks'])


def test_normal_rain_and_water_and_wrong_district_do_not_count_as_support():
    snapshot = deepcopy(SNAPSHOT)
    snapshot['rainfall']['stations'][0]['oneHourMm'] = 0
    snapshot['water']['stations'][0]['levelM'] = 0.2
    snapshot['warnings'][0]['districts'] = ['Petaling']
    checks = {item['kind']: item for item in monitoring_evidence(JOB, snapshot)['checks']}
    assert all(checks[kind]['status'] == 'insufficient' for kind in ('warning', 'rainfall', 'water_level'))
    assert checks['warning']['detail'].startswith('No active official warning matched')
    assert checks['warning']['coverage']['usable'] is True


def test_old_warning_cache_is_not_a_confirmation_that_no_warning_exists():
    snapshot = deepcopy(SNAPSHOT)
    snapshot['warnings'] = []
    snapshot['warnings_fetched_at'] = OLD
    warning = monitoring_evidence(JOB, snapshot)['checks'][1]
    assert warning['coverage']['usable'] is False
    assert not warning['detail'].startswith('No active official warning')


def test_unconfirmed_location_does_not_select_nearby_monitoring():
    job = deepcopy(JOB)
    job['location']['confirmed'] = False
    assert monitoring_evidence(job, SNAPSHOT)['items'] == []


def test_danger_and_incomplete_thresholds_are_distinguished():
    snapshot = deepcopy(SNAPSHOT)
    snapshot['rainfall']['stations'][0]['oneHourMm'] = 31
    snapshot['water']['stations'][0]['levelM'] = 3
    checks = {item['kind']: item for item in monitoring_evidence(JOB, snapshot)['checks']}
    assert all('danger threshold reached' in checks[kind]['detail'] for kind in ('rainfall', 'water_level'))
    snapshot['water']['stations'][0]['thresholds'] = {'warningM': 1}
    water = monitoring_evidence(JOB, snapshot)['checks'][3]
    assert water['status'] == 'insufficient'
    assert 'warning level unavailable' in water['detail']


def test_radius_includes_29km_and_excludes_31km():
    now = datetime(2026, 12, 1, tzinfo=timezone.utc)
    def reading(name, km):
        return {'id':name, 'kind':'rainfall', 'source':'TEST', 'lat':km / 111.195, 'lng':0,
                'observed_at':TIME, 'fetched_at':TIME, 'value':12, 'unit':'mm/hour'}
    result = select_evidence([reading('inside',29), reading('outside',31)], 0, 0, now, use_published=True)
    assert [item['id'] for item in result['items']] == ['inside']


def test_observations_after_submission_are_not_used():
    snapshot = deepcopy(SNAPSHOT)
    snapshot['rainfall']['stations'][0]['retrievedAt'] = '2026-12-01T00:00:01Z'
    checks = {item['kind']: item for item in monitoring_evidence(JOB, snapshot)['checks']}
    assert checks['rainfall']['status'] == 'insufficient'

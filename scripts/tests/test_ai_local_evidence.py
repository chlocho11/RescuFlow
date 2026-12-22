"""Synthetic checks for the local-only cached monitoring adapter."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from datetime import datetime, timezone

MODULE = Path(__file__).resolve().parents[1] / 'ai-local-evidence.py'


class CachedEvidenceTests(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location('local_evidence', MODULE)
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def write(self, relative, value):
        target = self.root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(value), encoding='utf-8')

    def fixture(self, rows=None):
        self.write('user-web/src/components/maps/selangorJpsStations.json', [
            {'historyKey': 'SYNTHETIC', 'lat': 3.04, 'lng': 101.45, 'district': 'Klang', 'name': 'TEST ONLY gauge'}])
        self.write('user-web/public/data/jps-water-levels.json', {'schemaVersion': 1, 'stations': rows if rows is not None else [
            {'historyKey': 'SYNTHETIC', 'sourceStatus': 'read', 'levelM': 0.0,
             'observedAt': '2026-11-23T23:50:00+08:00', 'retrievedAt': '2026-11-23T16:00:00Z'}]})

    def test_zero_is_real_reading_and_source_times_are_preserved(self):
        self.fixture()
        result = self.module.monitoring_candidates(self.root)
        item = result['items'][0]
        self.assertEqual(item['value'], 0.0)
        self.assertEqual(item['observed_at'], '2026-11-23T23:50:00+08:00')
        self.assertEqual(item['fetched_at'], '2026-11-23T16:00:00Z')
        self.assertEqual(item['kind'], 'river_level')

    def test_duplicate_missing_or_sentinel_readings_are_excluded(self):
        for rows in [[], [{'historyKey': 'SYNTHETIC', 'sourceStatus': 'read', 'levelM': -9999}],
                     [{'historyKey': 'SYNTHETIC', 'sourceStatus': 'missing', 'levelM': 1.2}],
                     [{'historyKey': 'SYNTHETIC', 'sourceStatus': 'read', 'levelM': None}]]:
            self.fixture(rows)
            self.assertEqual(self.module.monitoring_candidates(self.root)['items'], [])
        self.fixture()
        path = self.root / 'user-web/public/data/jps-water-levels.json'
        payload = json.loads(path.read_text())
        payload['stations'] *= 2
        path.write_text(json.dumps(payload))
        self.assertEqual(self.module.monitoring_candidates(self.root)['items'], [])

    def test_rainfall_has_separate_kind_unit_and_state_key(self):
        self.write('user-web/src/components/maps/jpsRainfallStations.json', [
            {'state': 'SEL', 'historyKey': 'SYNTHETIC', 'lat': 3.04, 'lng': 101.45, 'district': 'Klang'}])
        self.write('user-web/public/data/jps-rainfall.json', {'schemaVersion': 1, 'stations': [
            {'state': 'SEL', 'historyKey': 'SYNTHETIC', 'sourceStatus': 'read', 'oneHourMm': 4.2,
             'observedAt': '2026-11-23T15:50:00Z', 'retrievedAt': '2026-11-23T16:00:00Z'}]})
        result = self.module.monitoring_candidates(self.root)['items']
        self.assertEqual(result[0]['kind'], 'rainfall')
        self.assertEqual(result[0]['unit'], 'mm/hour')
        self.assertEqual(result[0]['value'], 4.2)

    def test_missing_files_are_limitations_not_fabricated_conditions(self):
        result = self.module.monitoring_candidates(self.root)
        self.assertEqual(result['items'], [])
        self.assertGreaterEqual(len(result['limitations']), 2)

    def test_nonfinite_coordinates_and_unzoned_times_are_excluded(self):
        self.fixture([{'historyKey': 'SYNTHETIC', 'sourceStatus': 'read', 'levelM': 2,
                       'observedAt': '2026-11-23T15:50:00', 'retrievedAt': '2026-11-23T16:00:00Z'}])
        self.assertEqual(self.module.monitoring_candidates(self.root)['items'], [])

    def test_towns_use_existing_catalogue_and_ambiguous_area_is_unmatched(self):
        self.write('unused.json', {})
        path = self.root / 'supabase/functions/_shared/homeAreas.ts'
        path.parent.mkdir(parents=True)
        path.write_text('export const homeAreas = {\n  "Klang": { lat: 3.04, lng: 101.45, district: "Klang" },\n  "Petaling Jaya": { lat: 3.1, lng: 101.6, district: "Petaling" },\n} as const;')
        towns = self.module.load_towns(self.root)
        self.assertEqual(towns['Klang']['district'], 'Klang')
        self.assertEqual(self.module.report_district({'location': {'address': 'TEST ONLY, Klang'}}, towns), 'Klang')
        self.assertIsNone(self.module.report_district({'location': {'address': 'Klang or Petaling Jaya'}}, towns))
        self.assertIsNone(self.module.report_district({'location': {'address': 'unknown'}}, towns))

    def test_normalized_bundle_uses_real_selector_and_retains_historical_limits(self):
        self.fixture()
        result = self.module.build_evidence_bundle(
            {'location': {'confirmed': True, 'point': {'lat': 3.04, 'lng': 101.45}, 'address': 'TEST ONLY unknown town'}},
            datetime(2026, 11, 24, 0, tzinfo=timezone.utc), self.root)
        self.assertEqual(len(result['items']), 1)
        self.assertTrue(result['items'][0]['historical'])
        self.assertNotIn('lat', result['items'][0])
        self.assertNotIn('lng', result['items'][0])
        self.assertTrue(any('historical' in item for item in result['limitations']))


    def test_conflicting_localities_request_review_without_hiding_other_checks(self):
        origin = {'description': 'Tolong, near Petaling Jaya', 'location': {
            'confirmed': True, 'point': {'lat': 3, 'lng': 101}}}
        result = self.module.alignment_checks(origin, 'Klang', {'Petaling Jaya': {'district': 'Petaling'}}, [], [])
        self.assertEqual([c['status'] for c in result], ['discrepancy'] + ['insufficient'] * 3)

    def test_wrong_warning_type_does_not_support_report(self):
        origin = {'location': {'confirmed': True, 'point': {'lat': 3, 'lng': 101}}}
        for value in ['Heat warning', 'Continuous rain warning cancelled']:
            item = dict(kind='warning', value=value, issued_at='2026-11-29T01:00:00Z')
            checks = self.module.alignment_checks(origin, 'Klang', {}, [item], [])
            self.assertEqual(checks[1]['status'], 'insufficient')

if __name__ == '__main__':
    unittest.main()

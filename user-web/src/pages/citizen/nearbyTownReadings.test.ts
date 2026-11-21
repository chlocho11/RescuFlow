import { expect, it } from 'vitest';
import type { CitizenMapRecord } from '../../components/maps/citizenMapData';
import { homeAreas } from './homeAreas';
import { nearbyTownReadings, townDistanceKm } from './nearbyStationReadings';

const now = Date.parse('2026-11-21T08:00:00Z');
const time = new Date(now - 60000).toISOString();
function water(id: string, change: Partial<CitizenMapRecord> = {}): CitizenMapRecord {
  return { id, kind: 'station', title: `TEST ONLY ${id}`, position: homeAreas.Klang,
    summary: '', meta: '', status: 'Observation', sample: false,
    waterLevel: { levelM: 4.2, observedAt: time, retrievedAt: time, district: 'Klang', condition: 'warning' }, ...change };
}
it('calculates distance from the selected town and excludes stations outside 30 km', () => {
  expect(townDistanceKm(homeAreas.Klang, homeAreas.Klang)).toBe(0);
  expect(townDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.195, 2);
  const result = nearbyTownReadings([water('near'), water('pj', { position: homeAreas['Petaling Jaya'] }), water('far', { position: { lat: 4, lng: 102 } })], 'Klang', now);
  expect(result.entries.map(entry => entry.record.id)).toEqual(['near', 'pj']);
});
it('skips stale, future, missing, normal and sample water readings', () => {
  const stale = water('stale'); stale.waterLevel!.observedAt = new Date(now - 30 * 60000).toISOString();
  const future = water('future'); future.waterLevel!.observedAt = new Date(now + 1).toISOString();
  const missing = water('missing'); missing.waterLevel!.levelM = null;
  const normal = water('normal'); normal.waterLevel!.condition = 'normal';
  const result = nearbyTownReadings([stale, future, missing, normal, water('sample', { sample: true })], 'Klang', now);
  expect(result.entries).toEqual([]);
  expect(result.freshReadings).toBe(1);
});
it('includes positive measured one-hour rainfall without inventing warning severity', () => {
  const rainfall = (id: string, amount: number | null): CitizenMapRecord => ({ ...water(id), kind: 'rainfall', waterLevel: undefined,
    rainfall: { state: 'SEL', district: 'Klang', oneHourMm: amount, observedAt: time, retrievedAt: time } });
  const result = nearbyTownReadings([rainfall('wet', 2.1), rainfall('dry', 0), rainfall('missing', null)], 'Klang', now);
  expect(result.entries).toHaveLength(1);
  expect(result.entries[0]).toMatchObject({ label: 'Measured rainfall', value: '2.1 mm in the last hour', distanceKm: 0 });
  expect(result.freshReadings).toBe(2);
});
it('sorts by distance, deduplicates station IDs and retains total count', () => {
  const stations = Array.from({ length: 7 }, (_, index) => water(`station-${index}`, { position: { lat: homeAreas.Klang.lat + index * .001, lng: homeAreas.Klang.lng } }));
  const result = nearbyTownReadings([...stations, stations[0]], 'Klang', now);
  expect(result.entries).toHaveLength(7);
  expect(result.entries[0].record.id).toBe('station-0');
});

import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NearbyTownReadings } from './NearbyTownReadings';
import type { CitizenMapRecord, CitizenMapSnapshot } from '../../components/maps/citizenMapData';
import { homeAreas } from './homeAreas';

const loaders = vi.hoisted(() => ({ water: vi.fn(), rain: vi.fn() }));
vi.mock('../../components/maps/selangorWaterLevels', () => ({ loadSelangorWaterLevels: loaders.water }));
vi.mock('../../components/maps/jpsRainfall', () => ({ loadJpsRainfall: loaders.rain }));
const now = Date.parse('2026-11-21T08:00:00Z');
const record: CitizenMapRecord = { id: 'test-station', title: 'TEST ONLY river', kind: 'station', position: homeAreas.Klang,
  summary: '', meta: '', status: 'Observation', sample: false,
  waterLevel: { levelM: 4.2, observedAt: new Date(now - 60000).toISOString(), retrievedAt: null, district: 'Klang', condition: 'warning' } };
beforeEach(() => {
  vi.setSystemTime(now); loaders.water.mockReset(); loaders.rain.mockReset();
  loaders.water.mockResolvedValue({ status: 'ready', records: [record] });
  loaders.rain.mockResolvedValue({ status: 'ready', records: [] });
});
afterEach(() => { vi.useRealTimers(); });
it('shows structured nearby observations with a station map destination', async () => {
  render(<MemoryRouter><NearbyTownReadings area="Klang" /></MemoryRouter>);
  const link = await screen.findByRole('link', { name: /Water level · warning/ });
  expect(link).toHaveAttribute('href', '/map?area=Klang&category=station&record=test-station');
  expect(screen.getByText(/4.20 m at station datum · 0.0 km/)).toBeVisible();
  expect(screen.getByText(/Within 10 km of Klang town centre/)).toBeVisible();
});
it('uses Volunteer map destinations and preserves partial source failures', async () => {
  loaders.rain.mockRejectedValue(new Error('offline'));
  render(<MemoryRouter initialEntries={['/volunteer/home']}><NearbyTownReadings area="Klang" /></MemoryRouter>);
  expect(await screen.findByText('Rainfall data is unavailable.')).toBeVisible();
  expect(screen.getByRole('link', { name: /Water level · warning/ })).toHaveAttribute('href', '/volunteer/map?area=Klang&category=station&record=test-station');
});
it('does not show a late response for the previous town', async () => {
  let resolveFirst!: (value: CitizenMapSnapshot) => void;
  loaders.water.mockImplementationOnce(() => new Promise<CitizenMapSnapshot>(resolve => { resolveFirst = resolve; }));
  const { rerender } = render(<MemoryRouter><NearbyTownReadings area="Klang" /></MemoryRouter>);
  await waitFor(() => expect(loaders.water).toHaveBeenCalledOnce());
  rerender(<MemoryRouter><NearbyTownReadings area="Kajang" /></MemoryRouter>);
  expect(await screen.findByText(/No fresh station readings available within 10 km/)).toBeVisible();
  await act(async () => { resolveFirst({ status: 'ready', records: [record] }); });
  expect(screen.queryByText('TEST ONLY river')).toBeNull();
  expect(screen.getByText(/Within 10 km of Kajang town centre/)).toBeVisible();
});
it('removes readings exactly when they become 30 minutes old', async () => {
  vi.useFakeTimers(); vi.setSystemTime(now);
  loaders.water.mockResolvedValue({ status: 'ready', records: [{ ...record, waterLevel: { ...record.waterLevel!, observedAt: new Date(now - 30 * 60000 + 1000).toISOString() } }] });
  await act(async () => { render(<MemoryRouter><NearbyTownReadings area="Klang" /></MemoryRouter>); });
  expect(screen.getByRole('link', { name: /Water level · warning/ })).toBeVisible();
  await act(async () => { await vi.advanceTimersByTimeAsync(1001); });
  expect(screen.queryByText('TEST ONLY river')).toBeNull();
  expect(screen.getByText(/No fresh station readings available/)).toBeVisible();
});

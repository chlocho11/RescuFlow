import { afterEach, expect, it, vi } from 'vitest';
import { localSnapshotRefreshAvailable } from './localRefreshAvailability';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it('permits local snapshot refresh only for a development build on loopback', () => {
  expect(localSnapshotRefreshAvailable(true, 'localhost')).toBe(true);
  expect(localSnapshotRefreshAvailable(true, '127.0.0.1')).toBe(true);
  expect(localSnapshotRefreshAvailable(false, 'localhost')).toBe(false);
  expect(localSnapshotRefreshAvailable(true, 'rescuflow.web.app')).toBe(false);
  expect(localSnapshotRefreshAvailable(false, 'rescuflow.web.app')).toBe(false);
});
it('never POSTs monitoring refresh to a static production site', async () => {
  vi.stubEnv('DEV', false);
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher);
  const monitoring = await import('./monitoringRefresh');
  await expect(monitoring.refreshMonitoring()).rejects.toThrow('Refresh unavailable');
  expect(fetcher).not.toHaveBeenCalled();
  expect(monitoring.monitoringRefreshSnapshot().busy).toBe(false);
});

import { expect, it, vi } from 'vitest';

it('shares one request, publishes reload after success, and reports failure without clearing existing readings', async () => {
  vi.resetModules();
  const module = await import('./monitoringRefresh');
  let finish!: (value: Response) => void;
  const fetcher = vi.fn(() => new Promise<Response>(resolve => { finish = resolve; }));
  vi.stubGlobal('fetch', fetcher);
  const reload = vi.fn();
  window.addEventListener(module.monitoringUpdatedEvent, reload);
  const first = module.refreshMonitoring();
  const second = module.refreshMonitoring();
  expect(fetcher).toHaveBeenCalledTimes(1);
  finish(new Response(JSON.stringify({ ok: true, partial: false }), { status: 200 }));
  await Promise.all([first, second]);
  expect(reload).toHaveBeenCalledTimes(1);
  expect(module.monitoringRefreshSnapshot().busy).toBe(false);
  fetcher.mockResolvedValueOnce(new Response('{}', { status: 503 }));
  await expect(module.refreshMonitoring()).rejects.toThrow();
  expect(reload).toHaveBeenCalledTimes(1);
  expect(module.monitoringRefreshSnapshot().message).toMatch(/Couldn’t refresh/);
  window.removeEventListener(module.monitoringUpdatedEvent, reload);
  vi.unstubAllGlobals();
});

/// <reference types="node" />
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { expect, it, vi } from 'vitest';

function worker() {
  const listeners: Record<string, (event: unknown) => void> = {};
  const showNotification = vi.fn(async () => {}), openWindow = vi.fn(async () => {});
  const skipWaiting = vi.fn(async () => {}), claim = vi.fn(async () => {});
  vm.runInNewContext(readFileSync('public/citizen-push-worker.js', 'utf8'), {
    URL, self: { skipWaiting, addEventListener: (name: string, listener: (event: unknown) => void) => { listeners[name] = listener; },
      registration: { scope: 'https://app.example.test/', showNotification },
      clients: { claim, matchAll: async () => [], openWindow } },
  });
  return { listeners, showNotification, openWindow, skipWaiting, claim };
}
it('displays weather notifications with a dedicated title and same-app Alerts destination', async () => {
  const w = worker(); let task: Promise<unknown> | undefined;
  w.listeners.push({ data: { json: () => ({ body: 'Klang: thunderstorm warning', kind: 'weather', tag: 'weather-test', area: 'Klang' }) }, waitUntil: (value: Promise<unknown>) => { task = value; } });
  await task;
  expect(w.showNotification).toHaveBeenCalledWith('RescuFlow weather warning', expect.objectContaining({ body: 'Klang: thunderstorm warning', data: { path: 'alerts?area=Klang' } }));
  w.listeners.notificationclick({ notification: { data: { path: 'alerts?area=Klang' }, close: vi.fn() }, waitUntil: (value: Promise<unknown>) => { task = value; } });
  await task;
  expect(w.openWindow).toHaveBeenCalledWith('https://app.example.test/alerts?area=Klang');
});
it('preserves SOS tracking and refuses arbitrary external notification-click destinations', async () => {
  const w = worker(); let task: Promise<unknown> | undefined;
  w.listeners.notificationclick({ notification: { data: { path: 'https://evil.example/' }, close: vi.fn() }, waitUntil: (value: Promise<unknown>) => { task = value; } });
  await task;
  expect(w.openWindow).toHaveBeenCalledWith('https://app.example.test/track');
});
it('activates the weather-capable worker for existing open tabs', async () => {
  const w = worker(); const pending: Promise<unknown>[] = [];
  const event = { waitUntil: (task: Promise<unknown>) => pending.push(task) };
  w.listeners.install(event); w.listeners.activate(event);
  await Promise.all(pending);
  expect(w.skipWaiting).toHaveBeenCalledOnce(); expect(w.claim).toHaveBeenCalledOnce();
});
it('does not show an already expired weather warning after delayed delivery', () => {
  const w = worker();
  w.listeners.push({ data: { json: () => ({ kind: 'weather', area: 'Klang', body: 'Expired TEST ONLY', expiresAt: new Date(Date.now()-1000).toISOString() }) }, waitUntil: vi.fn() });
  expect(w.showNotification).not.toHaveBeenCalled();
});

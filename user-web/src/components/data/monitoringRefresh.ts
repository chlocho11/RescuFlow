import { useSyncExternalStore } from 'react';

export const monitoringUpdatedEvent = 'rescuflow:monitoring-updated';
const stateEvent = 'rescuflow:monitoring-refresh';
type RefreshState = { busy: boolean; message: string; failed?: boolean };
let state: RefreshState = { busy: false, message: '' };
let pending: Promise<void> | undefined;
export const monitoringRefreshSnapshot = () => state;
function publish(next: RefreshState) { state = next; window.dispatchEvent(new Event(stateEvent)); }
function subscribe(listener: () => void) {
  window.addEventListener(stateEvent, listener);
  return () => window.removeEventListener(stateEvent, listener);
}
export function useMonitoringRefresh() { return useSyncExternalStore(subscribe, monitoringRefreshSnapshot); }

// Explicit gestures only. Reading the saved snapshot never starts JPS collection.
export function refreshMonitoring(): Promise<void> {
  if (pending) return pending;
  publish({ busy: true, message: 'Refreshing readings…' });
  pending = (async () => {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/monitoring/refresh`, {
        method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(150_000),
      });
      if (!response.ok) throw new Error('Monitoring refresh unavailable');
      const result = await response.json();
      if (result?.ok !== true) throw new Error('Monitoring refresh failed');
      publish({ busy: false, message: result.partial
        ? 'Some readings couldn’t update. Previous readings kept.' : 'Latest available readings loaded.' });
      window.dispatchEvent(new Event(monitoringUpdatedEvent));
    } catch (error) {
      publish({ busy: false, failed: true, message: 'Couldn’t refresh readings. Previous readings kept.' });
      throw error;
    } finally { pending = undefined; }
  })();
  return pending;
}

import { useSyncExternalStore } from 'react';
import { localSnapshotRefreshAvailable } from './localRefreshAvailability';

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
  if (!localSnapshotRefreshAvailable()) return Promise.reject(new Error('Refresh unavailable'));
  if (pending) return pending;
  publish({ busy: true, message: 'Refreshing readings…' });
  pending = (async () => {
    // A cached result still gets a readable loading cue; longer requests keep
    // their actual pending state rather than stopping on a timer.
    const feedbackDelay = new Promise<void>(resolve => window.setTimeout(resolve, 1200));
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}api/monitoring/refresh`, {
        method: 'POST', credentials: 'same-origin', signal: AbortSignal.timeout(150_000),
      });
      if (!response.ok) throw new Error('Monitoring refresh unavailable');
      const result = await response.json();
      if (result?.ok !== true) throw new Error('Monitoring refresh failed');
      await feedbackDelay;
      publish({ busy: false, message: result.partial
        ? 'Some readings couldn’t update. Previous readings kept.' : 'Latest available readings loaded.' });
      window.dispatchEvent(new Event(monitoringUpdatedEvent));
    } catch (error) {
      await feedbackDelay;
      publish({ busy: false, failed: true, message: 'Couldn’t refresh readings. Previous readings kept.' });
      throw error;
    } finally { pending = undefined; }
  })();
  return pending;
}

import { useSyncExternalStore } from 'react';
import type { HomeArea } from '../pages/citizen/homeAreas';

export type WeatherSyncState = {
  uid: string;
  area: HomeArea;
  status: 'saving' | 'saved' | 'failed' | 'disabled';
  confirmedArea?: HomeArea;
};
let state: WeatherSyncState | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const snapshot = () => state;
export function publishWeatherSyncState(next?: WeatherSyncState) {
  state = next;
  listeners.forEach(listener => listener());
}
/** Status is deliberately memory-only and cannot cross account/town boundaries. */
export function useWeatherSyncState(uid: string | undefined, area: HomeArea): WeatherSyncState | undefined {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  return uid && current?.uid === uid && current.area === area ? current : undefined;
}
export function retryWeatherPreferenceSync() {
  window.dispatchEvent(new Event('rescuflow:weather-preference-retry'));
}

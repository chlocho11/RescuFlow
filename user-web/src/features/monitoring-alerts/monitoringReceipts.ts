import type { MonitoringAlert } from './monitoringAlerts';

export function retainActiveReceipts(ids: string[], alerts: MonitoringAlert[], unavailableKinds: MonitoringAlert['kind'][]): string[] {
  const active = new Set(alerts.map(item => item.id));
  return ids.filter(id => {
    if (active.has(id)) return true;
    try { const parts: unknown = JSON.parse(id);
      return Array.isArray(parts) && unavailableKinds.includes(parts[1]);
    } catch { return false; }
  });
}

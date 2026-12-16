// Logic and data helpers for published Monitoring.
export type MonitoringKind = "water" | "rainfall" | "pps";
export type PublishedMonitoring = {
  kind: MonitoringKind;
  payload: Record<string, unknown>;
  revision: number;
  publishedAt: string;
};
// Handles published Monitoring Updated Event for this feature.
export const publishedMonitoringUpdatedEvent = "rescuflow:monitoring-updated";
const confirmed = new Map<MonitoringKind, PublishedMonitoring>();
const checked = new Map<
  MonitoringKind,
  { at: number; value: PublishedMonitoring | null }
>();
const maxBytes = 2 * 1024 * 1024;
// Handles reset Published Monitoring for this feature.
export function resetPublishedMonitoring() {
  confirmed.clear();
  checked.clear();
}
// Handles invalidate Published Monitoring for this feature.
export function invalidatePublishedMonitoring() {
  checked.clear();
}
// Handles shared Monitoring Configured for this feature.
export function sharedMonitoringConfigured() {
  return (
    !!import.meta.env.VITE_SUPABASE_URL &&
    !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  );
}
// Handles public Rpc for this feature.
async function publicRpc(name: string, body: unknown, signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  if (!sharedMonitoringConfigured())
    throw Error("Shared monitoring is not configured.");
  const url = new URL(
    `/rest/v1/rpc/${name}`,
    import.meta.env.VITE_SUPABASE_URL,
  );
  if (url.protocol !== "https:")
    throw Error("Invalid shared monitoring source.");
  const response = await fetch(url.href, {
    method: "POST",
    headers: {
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  if (!response.ok || Number(response.headers.get("content-length")) > maxBytes)
    throw Error("Published readings unavailable.");
  const text = await response.text();
  if (text.length > maxBytes) throw Error("Published snapshot is too large.");
  return JSON.parse(text) as unknown;
}
// Handles parse for this feature.
function parse(
  value: unknown,
  kind: MonitoringKind,
): PublishedMonitoring | null {
  if (value === null) return null;
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Invalid published snapshot.");
  const row = value as Record<string, unknown>,
    payload = row.payload as Record<string, unknown> | undefined;
  if (
    row.kind !== kind ||
    !Number.isSafeInteger(row.revision) ||
    Number(row.revision) < 1 ||
    typeof row.publishedAt !== "string" ||
    !Number.isFinite(Date.parse(row.publishedAt)) ||
    !payload ||
    payload.schemaVersion !== 1 ||
    !Array.isArray(payload[kind === "pps" ? "shelters" : "stations"])
  )
    throw Error("Invalid published snapshot.");
  return row as PublishedMonitoring;
}
// Handles read Published Monitoring for this feature.
export async function readPublishedMonitoring(
  kind: MonitoringKind,
  signal: AbortSignal,
  force = false,
): Promise<PublishedMonitoring | null> {
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  const previous = checked.get(kind);
  if (!force && previous && Date.now() - previous.at < 10000)
    return previous.value;
  const result = parse(
    await publicRpc("get_monitoring_snapshot", { p_kind: kind }, signal),
    kind,
  );
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  if (!result && confirmed.has(kind))
    throw Error("Previously published readings unavailable.");
  const current = confirmed.get(kind);
  if (result && current && result.revision < current.revision)
    throw Error("Older published revision refused.");
  if (result) confirmed.set(kind, result);
  checked.set(kind, { at: Date.now(), value: result });
  return result;
}
// Handles load Monitoring Payload for this feature.
export async function loadMonitoringPayload(
  kind: MonitoringKind,
  bundledPath: string,
  signal: AbortSignal,
  force = false,
): Promise<Record<string, unknown>> {
  try {
    const result = await readPublishedMonitoring(kind, signal, force);
    if (result) return result.payload;
  } catch (error) {
    if (signal.aborted) throw error;
    const retained = confirmed.get(kind);
    if (retained) return retained.payload;
  }
  const response = await fetch(bundledPath, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  if (!response.ok) throw Error("Saved readings unavailable.");
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || Array.isArray(payload))
    throw Error("Invalid saved readings.");
  return payload as Record<string, unknown>;
}
// Handles read Monitoring Versions for this feature.
export async function readMonitoringVersions(
  signal: AbortSignal,
): Promise<Array<{ kind: MonitoringKind; revision: number }>> {
  const value = await publicRpc("get_monitoring_snapshot_versions", {}, signal);
  if (!Array.isArray(value) || value.length > 3)
    throw Error("Published versions unavailable.");
  const seen = new Set<string>();
  return value.map((row) => {
    if (
      !row ||
      !["water", "rainfall", "pps"].includes(row.kind) ||
      !Number.isSafeInteger(row.revision) ||
      row.revision < 1 ||
      seen.has(row.kind)
    )
      throw Error("Invalid published revision.");
    seen.add(row.kind);
    return { kind: row.kind, revision: row.revision };
  });
}
// Handles refresh Published Monitoring for this feature.
export async function refreshPublishedMonitoring(signal: AbortSignal) {
  invalidatePublishedMonitoring();
  const results = await Promise.all(
    (["water", "rainfall", "pps"] as const).map((kind) =>
      readPublishedMonitoring(kind, signal, true),
    ),
  );
  return { hasPublished: results.some(Boolean) };
}

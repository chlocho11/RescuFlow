type Role = 'citizen' | 'volunteer' | 'admin';
type Kind = 'chat' | 'mission' | 'admin_review' | 'monitoring_water' | 'monitoring_rainfall' | 'pps' | 'flood_risk' | 'rain_forecast';
type Device = { endpoint: string; p256dh: string; auth_key: string };
type Payload = { version: 1; id: string; kind: Kind; title: string; body: string; path: string;
  expiresAt: string; tag: string; severity?: 'warning' | 'danger' };
type Prepared = { payload: Payload; ttl: number; deliveryId: number | string; deviceId: string };
type Dependencies = {
  now(): number;
  claim(): Promise<unknown>;
  loadDevice(id: string): Promise<Device | null>;
  current(id: number | string, expectedJob: unknown): Promise<boolean>;
  send(device: Device, payload: Payload, ttl: number): Promise<unknown>;
  delivered(id: number | string): Promise<unknown>;
  removeDevice(id: string): Promise<unknown>;
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const object = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
const validId = (value: unknown): value is number | string => typeof value === 'number'
  ? Number.isSafeInteger(value) && value > 0 : typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value);
const publicText = (value: unknown, max: number): value is string => typeof value === 'string' &&
  value.trim().length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
const distance = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10;

/** Reconstruct privacy-safe OS text; never forward raw event body or details. */
export function buildAppPush(value: unknown, now = Date.now()): Prepared | null {
  const job = object(value);
  if (!job || !validId(job.id) || typeof job.notification_id !== 'string' || !uuid.test(job.notification_id) ||
      typeof job.device_id !== 'string' || !uuid.test(job.device_id) || !Number.isFinite(now) ||
      typeof job.expires_at !== 'string') return null;
  const expires = Date.parse(job.expires_at);
  const ttl = Math.min(300, Math.floor((expires - now) / 1000));
  if (!Number.isFinite(expires) || ttl <= 0) return null;
  if (!['citizen', 'volunteer', 'admin'].includes(job.role as string) ||
      !['chat', 'mission', 'admin_review', 'monitoring_water', 'monitoring_rainfall', 'pps', 'flood_risk', 'rain_forecast'].includes(job.kind as string)) return null;
  const role = job.role as Role, kind = job.kind as Kind;
  const reference = typeof job.reference === 'string' && uuid.test(job.reference) ? job.reference : null;
  const details = object(job.details);
  let title: string, body: string, path: string;
  let severity: Payload['severity'];
  if (kind === 'chat') {
    if (!reference || role === 'admin') return null;
    title = 'RescuFlow · New message'; body = 'You have a new rescue message. Open RescuFlow to read it.';
    path = `${role === 'volunteer' ? '/volunteer' : ''}/chat/${reference}`;
  } else if (kind === 'admin_review') {
    if (role !== 'admin') return null;
    title = 'RescuFlow · New SOS'; body = 'A new SOS request needs review.';
    path = reference ? `/admin/sos/${reference}` : '/admin/sos';
  } else if (kind === 'mission') {
    if (role === 'citizen') return null; // Existing Citizen SOS sender remains authoritative.
    title = 'RescuFlow · Mission update'; body = 'A rescue mission has an update. Open RescuFlow for details.';
    if (role === 'admin') path = reference ? `/admin/sos/${reference}` : '/admin/sos';
    else {
      const status = details?.status;
      const validStatus = typeof status === 'string' && ['approved', 'assigned', 'en_route', 'assistance_in_progress', 'completed'].includes(status);
      path = reference && validStatus ? `/volunteer/missions?case=${reference}&tab=${status === 'approved' ? 'available' : 'active'}` : '/volunteer/missions';
    }
  } else if (kind === 'flood_risk') {
    if (job.reference !== null || !publicText(job.area,100) || details?.pushEligible !== true || details.ruleVersion !== 'local-risk-v1' || details.originKind !== 'townCentre' ||
        typeof details.inputFingerprint !== 'string' || !/^[a-f0-9]{32}$/.test(details.inputFingerprint) || !['high','moderate'].includes(details.level as string)) return null;
    severity = details.level === 'high' ? 'danger' : 'warning';
    if (job.severity !== severity || !(details.distanceKm === null || typeof details.distanceKm === 'number' && Number.isFinite(details.distanceKm) && details.distanceKm >= 0 && details.distanceKm <= 20040)) return null;
    const level = details.level === 'high' ? 'High' : 'Moderate';
    title = `${severity === 'danger' ? '⛔' : '⚠️'} RescuFlow · ${level} flood risk`;
    body = `${level} flood risk detected near ${job.area.trim()}` + (details.distanceKm === null ? '' : ` · ${Math.round(details.distanceKm * 10) / 10} km from town centre`);
    path = role === 'admin' ? '/admin/alerts' : role === 'volunteer' ? '/volunteer/alerts' : '/alerts';
  } else if (kind === 'rain_forecast') {
    if (job.reference !== null || !publicText(job.area,100) || details?.pushEligible !== true || !publicText(details.periodId,100) ||
        typeof details.probability !== 'number' || !Number.isFinite(details.probability) || details.probability < 80 || details.probability > 100 ||
        typeof details.startAt !== 'string' || typeof details.endAt !== 'string' || job.severity !== 'warning') return null;
    const start = Date.parse(details.startAt), end = Date.parse(details.endAt);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end || end <= now || start >= now + 7200000 || end > now + 26 * 3600000) return null;
    const date = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'});
    const clock = new Intl.DateTimeFormat('en-MY',{timeZone:'Asia/Kuala_Lumpur',hour:'numeric',minute:'2-digit',...(date.format(start) !== date.format(end) ? {day:'numeric',month:'short'} as const : {})});
    severity = 'warning'; title = '☔ RescuFlow · High chance of rain';
    body = `${job.area.trim()} · Up to ${details.probability}% chance of rain, ${clock.format(start)}–${clock.format(end)} MYT`;
    path = role === 'admin' ? '/admin/alerts' : role === 'volunteer' ? '/volunteer/alerts' : '/alerts';
  } else if (details?.grouped === true && ['monitoring_water','monitoring_rainfall','pps'].includes(kind)) {
    const expectedKind = kind === 'monitoring_water' ? 'water' : kind === 'monitoring_rainfall' ? 'rainfall' : 'pps';
    const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 10000;
    if (reference || details.pushEligible !== true || details.kind !== expectedKind || !publicText(job.area,100) || details.area !== job.area || !publicText(details.stationId,200) || !publicText(details.stationName,200) || !distance(details.distanceKm) || !count(details.warningCount) || !count(details.dangerCount) || !count(details.totalCount) || details.totalCount < 1) return null;
    const expectedSeverity = details.dangerCount > 0 ? 'danger' : details.warningCount > 0 ? 'warning' : null;
    if ((job.severity ?? null) !== expectedSeverity) return null;
    severity = expectedSeverity ?? undefined;
    const summaries: string[] = [];
    if (kind === 'pps') {
      const fields = ['capacity50Count','capacity80Count','capacity100Count','openedCount','closedCount'] as const;
      if (!fields.every(key=>count(details[key])) || fields.reduce((sum,key)=>sum+Number(details[key]),0) !== details.totalCount || details.warningCount !== details.capacity80Count || details.dangerCount !== details.capacity100Count || Number(details.capacity50Count) === details.totalCount) return null;
      for (const [key,label] of [['capacity100Count','full'],['capacity80Count','at 80%'],['openedCount','opened'],['closedCount','no longer listed as open']] as const) if (Number(details[key]) > 0) summaries.push(details[key]+' '+label);
    } else {
      if (details.totalCount !== details.warningCount + details.dangerCount || !severity) return null;
      if(details.dangerCount) summaries.push(details.dangerCount+' at Danger');
      if(details.warningCount) summaries.push(details.warningCount+' at Warning');
    }
    const label = kind === 'pps' ? 'PPS update' : kind === 'monitoring_water' ? 'Water level update' : 'Rainfall update';
    title = (severity === 'danger' ? '⛔' : severity === 'warning' ? '⚠️' : 'ℹ️')+' RescuFlow · '+label;
    body = summaries.join(' · ')+'. Nearest: '+details.stationName.trim()+' ('+(Math.round(details.distanceKm*10)/10)+' km from '+job.area.trim()+').';
    path = role === 'admin' ? '/admin/alerts' : role === 'volunteer' ? '/volunteer/alerts' : '/alerts';
  } else if (kind === 'pps') {
    if (!publicText(job.area, 100) || !publicText(details?.stationName, 200) || !distance(details?.distanceKm) ||
        !['opened', 'closed', 'capacity'].includes(details?.change as string)) return null;
    const change = details!.change, band = details!.band, occupancy = details!.occupancyPercent;
    if(change === 'capacity' && band === 50)return null;
    if (change === 'capacity' && (![50, 80, 100].includes(band as number) || typeof occupancy !== 'number' ||
        !Number.isFinite(occupancy) || occupancy < (band as number))) return null;
    severity = change === 'capacity' && band === 100 ? 'danger' : change === 'capacity' && band === 80 ? 'warning' : undefined;
    title = `${severity === 'danger' ? '⛔' : severity === 'warning' ? '⚠️' : 'ℹ️'} RescuFlow · PPS ${change === 'capacity' ? 'capacity' : 'update'}`;
    const location = `${details!.stationName.trim()} (${Math.round(details!.distanceKm * 10) / 10} km from ${job.area.trim()})`;
    body = change === 'capacity' ? `${location}: occupancy reached ${band}% capacity.` :
      `${location}: ${change === 'closed' ? 'no longer listed as open' : 'listed as open'}.`;
    path = role === 'admin' ? '/admin/alerts' : role === 'volunteer' ? '/volunteer/alerts' : '/alerts';
  } else {
    if (typeof job.area !== 'string' || !job.area.trim() || job.area.length > 100 ||
        /[\u0000-\u001f\u007f]/.test(job.area) || !['warning', 'danger'].includes(job.severity as string)) return null;
    severity = job.severity as 'warning' | 'danger';
    const label = kind === 'monitoring_water' ? 'Water level' : 'Rainfall';
    title = `${severity === 'danger' ? '⛔' : '⚠️'} RescuFlow · ${label} ${severity}`;
    body = `${job.area.trim()}: ${label.toLowerCase()} ${severity}. Open RescuFlow for station details.`;
    // Older queued jobs remain deliverable without guessing missing proximity.
    if (publicText(details?.stationName, 160) && distance(details?.distanceKm)) {
      body = `${details!.stationName.trim()} (${Math.round(details!.distanceKm * 10) / 10} km from ${job.area.trim()}): ${label.toLowerCase()} ${severity}.`;
    }
    path = role === 'admin' ? '/admin/alerts' : role === 'volunteer' ? '/volunteer/alerts' : '/alerts';
  }
  return { deliveryId: job.id, deviceId: job.device_id, ttl,
    payload: { version: 1, id: job.notification_id, kind, title, body, path,
      expiresAt: new Date(expires).toISOString(), tag: `rescuflow-event-${job.notification_id}`, ...(severity ? { severity } : {}) } };
}

function validDevice(device: Device | null): device is Device {
  if (!device || typeof device.endpoint !== 'string' || typeof device.p256dh !== 'string' || typeof device.auth_key !== 'string') return false;
  try { const url = new URL(device.endpoint);
    return url.protocol === 'https:' && !url.username && !url.password && !url.hash && url.pathname.length > 1 &&
      ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(url.hostname);
  } catch { return false; }
}

/** No transport retry here: the transactional database claim owns retry policy. */
export async function deliverAppPushBatch(deps: Dependencies) {
  const jobs = await deps.claim();
  if (!Array.isArray(jobs) || jobs.length > 20) throw new Error('Invalid app notification batch');
  let sent = 0, failed = 0;
  await Promise.all(jobs.map(async job => {
    const first = buildAppPush(job, deps.now());
    if (!first) return;
    let device: Device | null;
    try {
      device = await deps.loadDevice(first.deviceId);
      if (!validDevice(device) || !await deps.current(first.deliveryId, job)) return;
    } catch { failed++; return; }
    const current = buildAppPush(job, deps.now());
    if (!current) return;
    try { await deps.send(device, current.payload, current.ttl); }
    catch (error) {
      failed++;
      const status = (error as { statusCode?: number } | null)?.statusCode;
      if (status === 404 || status === 410) await deps.removeDevice(current.deviceId).catch(() => {});
      return;
    }
    sent++;
    try { await deps.delivered(current.deliveryId); } catch { failed++; }
  }));
  return { claimed: jobs.length, sent, failed };
}

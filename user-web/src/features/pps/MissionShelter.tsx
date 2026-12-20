import { useEffect, useState } from "react";
import { House, Navigation } from "lucide-react";
import { loadMonitoringPayload } from "../monitoring-data/publishedMonitoring";
import { monitoringUpdatedEvent } from "../../components/data/monitoringRefresh";
import { recommendPps, validPoint, validatePpsSnapshot, type PpsPoint, type PpsResult } from "./ppsRanking.mjs";
import "./MissionShelter.css";

type Source = (point: PpsPoint, signal: AbortSignal) => Promise<PpsResult>;
export const loadMissionShelter: Source = async (point, signal) => {
 const snapshot = validatePpsSnapshot(await loadMonitoringPayload("pps", `${import.meta.env.BASE_URL}data/jkm-shelters.json`, signal)) as Record<string, unknown> & { shelters: { occupancyPercent: number | null }[] };
 // Reuse published observations and geographic ranking; never invoke the AI API.
 return recommendPps({ ...snapshot, shelters: snapshot.shelters.filter(s => s.occupancyPercent === null || s.occupancyPercent < 100) }, point);
};
export function MissionShelter({ point, source = loadMissionShelter }: { point?: PpsPoint; source?: Source }) {
 const [state, setState] = useState<{ key: string; result?: PpsResult; error?: boolean }>();
 const [revision, setRevision] = useState(0);
 const key = point ? `${point.lat},${point.lng}` : "";
 useEffect(() => {
  const reload = () => setRevision(value => value + 1);
  window.addEventListener(monitoringUpdatedEvent, reload);
  return () => window.removeEventListener(monitoringUpdatedEvent, reload);
 }, []);
 useEffect(() => {
  if (!point || !validPoint(point)) return;
  const controller = new AbortController();
  setState(undefined);
  void source({ lat: point.lat, lng: point.lng }, controller.signal)
   .then(result => { if (!controller.signal.aborted) setState({ key, result }); })
   .catch(() => { if (!controller.signal.aborted) setState({ key, error: true }); });
  return () => controller.abort();
 }, [key, revision, source]);
 const current = state?.key === key ? state : undefined;
 const shelter = current?.result?.options[0];
 const directions = shelter && point ? `https://www.google.com/maps/dir/?api=1&origin=${point.lat},${point.lng}&destination=${shelter.position.lat},${shelter.position.lng}&travelmode=driving&dir_action=navigate` : undefined;
 return <section className="rf-rescue-facts mission-shelter" aria-label="Suggested shelter">
  <header><h3><House size={20} aria-hidden="true" />Suggested shelter</h3></header>
  {!point || !validPoint(point) ? <p>Saved SOS location unavailable.</p> : current?.error ? <><p role="status">Shelter suggestions unavailable.</p><button type="button" onClick={() => setRevision(value => value + 1)}>Retry shelters</button></> : !current ? <p role="status">Finding nearest shelter…</p> : !shelter ? <p>No open shelter with reported space is listed.</p> : <>
   <strong>{shelter.name}</strong>
   <p>≈ {shelter.distanceKm.toFixed(1)} km from SOS · {shelter.occupancyPercent === null ? "Capacity unconfirmed" : `${shelter.occupancyPercent}% occupied`}</p>
   {shelter.sourceUpdatedAt && Number.isFinite(Date.parse(shelter.sourceUpdatedAt)) && <small>Updated {new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" }).format(new Date(shelter.sourceUpdatedAt))} MYT</small>}
   <p className="mission-shelter-note">Nearest listed active PPS. Confirm space with Admin before travelling.</p>
   <a className="rf-button mission-shelter-directions" href={directions} target="_blank" rel="noopener noreferrer"><Navigation size={18} aria-hidden="true" />Directions from SOS</a>
  </>}
 </section>;
}

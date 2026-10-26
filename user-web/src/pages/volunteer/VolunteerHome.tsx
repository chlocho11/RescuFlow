import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSession } from "../../app/context";
import { FloodHome } from "../common/FloodHome";
import type { HomeDataSource } from "../citizen/homeData";
import { VolunteerMissionPanel } from "./VolunteerMissionPanel";
import { volunteerHomeSource } from "./volunteerHomeData";
import type { VolunteerHomeSnapshot, VolunteerHomeSource } from "./volunteerHomeData";
import "./VolunteerHome.css";

export function VolunteerHome({ dataSource = volunteerHomeSource, awarenessSource, preview = false }: { dataSource?: VolunteerHomeSource; awarenessSource?: HomeDataSource; preview?: boolean }) {
  const { session } = useSession();
  const actorUid = preview ? undefined : session?.uid;
  return <VolunteerHomeContent key={actorUid || "guest"} actorUid={actorUid} dataSource={dataSource} awarenessSource={awarenessSource} />;
}
function VolunteerHomeContent({ actorUid, dataSource, awarenessSource }: { actorUid?: string; dataSource: VolunteerHomeSource; awarenessSource?: HomeDataSource }) {
  const [loaded, setLoaded] = useState<{ source: VolunteerHomeSource; value: VolunteerHomeSnapshot } | null>(null);
  const snapshot = loaded?.source === dataSource ? loaded.value : null;
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [panel, setPanel] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController(); lifetime.current = controller;
    void dataSource.load({ actorUid, signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) { setLoaded({ source: dataSource, value: result }); setError(""); setBusy(false); }
    }).catch(() => { if (!controller.signal.aborted) { setLoaded({ source: dataSource, value: { status: "unavailable" } }); setBusy(false); } });
    return () => controller.abort();
  }, [actorUid, dataSource]);
  const ready = snapshot?.status === "ready" ? snapshot : null;
  async function changeAvailability() {
    const controller = lifetime.current;
    if (!ready || busy || !controller || controller.signal.aborted) return;
    setBusy(true); setError("");
    try {
      const saved = await dataSource.setAvailability(!ready.available, { actorUid, signal: controller.signal });
      if (typeof saved?.available !== "boolean") throw new Error("Availability could not be confirmed. Please try again.");
      if (!controller.signal.aborted) setLoaded({ source: dataSource, value: { ...ready, available: saved.available } });
    } catch (issue) { if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : "Availability could not be saved. Please try again."); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }
  const controls = <section className="volunteer-availability" aria-label="Mission availability">
    <div className="volunteer-availability-row"><span id="volunteer-availability-label">Available for missions</span><button type="button" className="volunteer-availability-switch" role="switch" aria-labelledby="volunteer-availability-label" aria-checked={ready?.available || false} disabled={!ready || busy} aria-busy={busy} onClick={() => { void changeAvailability(); }}><span /></button></div>
    {!snapshot && <p role="status">Loading mission informationâ€¦</p>}{snapshot?.status === "unavailable" && <p role="status">Mission information unavailable.</p>}{error && <p className="volunteer-availability-error" role="alert">{error}</p>}
  </section>;
  return <>
    <FloodHome variant="volunteer" dataSource={awarenessSource} controls={controls} primaryShortcut={<button type="button" className="home-shortcut" disabled={!ready} aria-haspopup="dialog" aria-expanded={panel} onClick={event => { opener.current = event.currentTarget; setPanel(true); }}><span className="home-shortcut-icon"><ClipboardList size={25} aria-hidden="true" /></span><span className="home-shortcut-copy"><strong>Active mission</strong><small>{ready ? ready.activeMission?.status || "No active mission" : "Unavailable"}</small></span><ChevronRight size={19} aria-hidden="true" /></button>} />
    {ready?.activeMission && <button type="button" className="volunteer-progress-tab" aria-haspopup="dialog" onClick={event => { opener.current = event.currentTarget; setPanel(true); }}><ChevronLeft size={16} aria-hidden="true" /><span>In progress</span></button>}
    {panel && ready && <VolunteerMissionPanel mission={ready.activeMission} openerRef={opener} onClose={() => setPanel(false)} />}
  </>;
}

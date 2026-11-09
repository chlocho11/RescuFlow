import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";
import { useSession } from "../../app/context";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import type { RescueLocation } from "../citizen/sosModel";

type Mission = {
  reference: string;
  receivedAt: string;
  status: "approved" | "assigned";
  emergency: string;
  people: number;
  location?: RescueLocation;
  description?: string;
};

export function LiveMissions({ activity = false }: { activity?: boolean }) {
  const { id } = useParams();
  const { session } = useSession();
  return <MissionWorkspace key={session?.uid + ":" + (id ?? "") + ":" + activity} uid={session?.uid} id={id} activity={activity} />;
}

function MissionWorkspace({ uid, id, activity }: { uid?: string; id?: string; activity: boolean }) {
  const [missions, setMissions] = useState<Mission[]>();
  const [error, setError] = useState("");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      if (!uid || auth.currentUser?.uid !== uid) throw new Error("Sign in as a Volunteer to view missions.");
      const result = await supabase.rpc("volunteer_sos_missions", { p_reference: id ?? null }).abortSignal(controller.signal);
      if (controller.signal.aborted || auth.currentUser?.uid !== uid) return;
      if (result.error?.code === "42501") { setApprovalRequired(true); setMissions([]); return; }
      if (result.error || !Array.isArray(result.data)) throw new Error("Missions could not be loaded. Refresh to try again.");
      setApprovalRequired(false);
      setMissions(result.data as Mission[]);
    }
    void load().catch((issue: unknown) => {
      if (!controller.signal.aborted) { setMissions([]); setError(issue instanceof Error ? issue.message : "Missions could not be loaded."); }
    });
    return () => controller.abort();
  }, [uid, id, revision]);

  async function accept(reference: string) {
    if (!uid || auth.currentUser?.uid !== uid || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: issue } = await supabase.rpc("accept_sos_mission", { p_reference: reference });
      if (issue) throw new Error(issue.code === "PT409" ? "This mission is no longer available." : issue.code === "42501" ? "An approved Volunteer application is required." : "Acceptance could not be confirmed. Refresh before trying again.");
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Acceptance could not be confirmed."); }
    finally { setBusy(false); setMissions(undefined); setRevision(value => value + 1); }
  }

  const shown = missions?.filter(mission => id || !activity || mission.status === "assigned");
  return <MobilePage title={id ? "Mission details" : activity ? "Activity" : "Missions"} large back={id ? "/volunteer/missions" : "/volunteer/application-status"} backLabel={id ? "Missions" : "Application status"}>
    <div className="ios-missions">
      <button type="button" className="rf-button" disabled={busy} onClick={() => { setError(""); setMissions(undefined); setRevision(value => value + 1); }}>Refresh missions</button>
      {error && <p role="alert">{error}</p>}
      {!shown && <p role="status">Loading missions…</p>}
      {approvalRequired && <p>An approved Volunteer application is required. <Link to="/volunteer/application-status">Check application status</Link></p>}
      {!approvalRequired && !error && shown?.length === 0 && <p>{id ? "This mission is no longer available." : activity ? "No assignments yet." : "No approved missions are available."}</p>}
      {shown?.map(mission => <article className="ios-inset-group" key={mission.reference}>
        <h2>{mission.emergency}</h2>
        <p>{mission.reference} · {mission.people} people reported</p>
        <p>{mission.status === "assigned" ? "Assigned to you" : "Available to accept"}</p>
        {!id ? <Link to={`/volunteer/missions/${mission.reference}`}>Open mission</Link> : mission.status === "approved" ?
          <><p>The rescue location becomes visible after you accept.</p><button type="button" className="rf-button primary" disabled={busy} onClick={() => void accept(mission.reference)}>{busy ? "Accepting…" : "Accept mission"}</button></> :
          <><p>{mission.location?.address || "Pinned rescue location"}</p>{mission.location?.point && <p>{mission.location.point.lat}, {mission.location.point.lng}</p>}<p>{mission.description}</p></>}
      </article>)}
    </div>
  </MobilePage>;
}

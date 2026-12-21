import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../../../user-web/src/lib/supabase";
import { formatAdminDateTime } from "./adminDateTime";
import { useMissionVolunteerNames } from "./useMissionVolunteerNames";

type Mission = { reference: string; received_at: string; status: string; original: { emergency?: string; location?: { address?: string } } | null };
export function MissionReviewList({ selected, revision, status }: { selected: string; revision: number; status: string }) {
  const [filter, setFilter] = useState<"Ongoing" | "Completed">(status === "completed" ? "Completed" : "Ongoing");
  const [items, setItems] = useState<Mission[]>();
  const volunteerNames = useMissionVolunteerNames((items ?? []).map((item) => item.reference));
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setItems(undefined); setError(false);
    void (async () => {
      const result = await supabase.from("citizen_sos_requests")
        .select("reference:sos_id,received_at,status:sos_status,original:original_report_data")
        .in("sos_status", filter === "Completed" ? ["completed"] : ["assigned", "en_route", "assistance_in_progress"])
        .order("received_at", { ascending: false }).order("sos_id").limit(100).abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      if (result.error) { setError(true); return; }
      setItems(result.data as unknown as Mission[]);
    })().catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [filter, revision]);
  return <aside className="admin-review-queue" aria-label="Mission list">
    <h2>Missions</h2>
    <p className="admin-mission-list-hint">
      Open a mission for its progress, locations, and conversations.
    </p>
    <div className="admin-mission-tabs" aria-label="Mission status">
      {(["Ongoing", "Completed"] as const).map((value) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}
    </div>
    {error ? <p role="alert">Missions unavailable.</p> : !items ? <p role="status">Loading missions…</p> : !items.length ? <p>No {filter.toLowerCase()} missions.</p> : <ul>{items.map((item) => <li key={item.reference}>
      <Link to={`/missions/${encodeURIComponent(item.reference)}`} aria-current={item.reference === selected ? "page" : undefined}>
        <strong>{item.original?.emergency || "Mission"}</strong><span>{item.original?.location?.address || "Location unavailable"}</span>
        <span>Volunteer: {volunteerNames[item.reference] ?? "Name unavailable"}</span><span>{item.status.replaceAll("_", " ")}</span><time dateTime={item.received_at}>{formatAdminDateTime(item.received_at)} MYT</time>
      </Link>
    </li>)}</ul>}
  </aside>;
}

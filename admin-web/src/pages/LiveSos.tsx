import { OperationsDashboard } from "./OperationsDashboard";
import { formatAdminDateTime, formatAdminTime } from "./adminDateTime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Activity, ArrowLeft, LocateFixed, Radio, Search, Siren, X } from "lucide-react";
import { radarZoom } from "../../../user-web/src/components/maps/rainViewer";
import { useRainRadar } from "../../../user-web/src/components/maps/useRainRadar";
import { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { supabase } from "../../../user-web/src/lib/supabase";
import { Section } from "../../../user-web/src/components/ui";
import { ReportPhotos } from "../../../user-web/src/pages/citizen/ReportPhotos";
import type { SosInput } from "../../../user-web/src/pages/citizen/sosModel";
import { DecisionNote, citizenNoteSuggestion } from "../features/ai/DecisionNote";
import "./LiveSosReview.css";
import { AssessmentPanel } from "../features/ai/AssessmentPanel";
import { rescueLocationIsStale, useLiveRescueLocations, type LiveRescueLocation } from "./liveRescueLocations";

import { PriorityBadge, PriorityComparison, PrioritySelection, type AssignedPriority, type Priority } from "../features/ai/PriorityReview";

type Row = {
  priority_level?: Priority | null; priority_reason?: string | null;
  reference: string; received_at: string; status: keyof typeof labels;
  assigned_at: string | null; review_note: string | null; original: Omit<SosInput, "photos">;
  citizen_sos_photos: { ordinal: number; name: string }[];
};
const labels = {
  under_review: "Under review", approved: "Approved", rejected: "Rejected", assigned: "Assigned",
  en_route: "En route", assistance_in_progress: "Assistance in progress", completed: "Completed",
};

type Mode = "queue" | "operations" | "missions" | "dashboard";
type Filter = "All" | "Pending" | "Approved" | "Rejected" | "Ongoing" | "Completed";
const missionStatuses = ["assigned", "en_route", "assistance_in_progress", "completed"];
const ongoingStatuses = missionStatuses.filter(status => status !== "completed");
const titles = { queue: "SOS Approval Queue", operations: "Live Ops", missions: "Mission Monitoring", dashboard: "Operations overview" };
const center = { lat: 3.12, lng: 101.55 };
const liveOpsTopic = "admin:live-ops";
const liveOpsRefreshMs = 15_000;

export function LiveSos({ mode }: { mode: Mode }) {
  const { id } = useParams();
  return <ReviewWorkspace key={mode + ":" + (mode === "operations" ? "" : id ?? "")}
    mode={mode} id={mode === "operations" ? undefined : id} selected={mode === "operations" ? id : undefined} />;
}

function ReviewWorkspace({ id, selected, mode, drawer = false, onDecision, liveRevision = 0, parentError = "" }: {
  id?: string; selected?: string; mode: Mode; drawer?: boolean; onDecision?: () => void; liveRevision?: number; parentError?: string;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [follow, setFollow] = useState<{ reference: string; participant: LiveRescueLocation["participant"] }>();
  const [radarEnabled, setRadarEnabled] = useState(false);
  const [radarCenter, setRadarCenter] = useState(center);
  const radar = useRainRadar(radarEnabled, radarCenter);
  const [filter, setFilter] = useState<Filter>(mode === "missions" ? "Ongoing" : "All");
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<AssignedPriority | "">("");
  const [priorityReason, setPriorityReason] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [broadcastRevision, setBroadcastRevision] = useState(0);
  const [dataRevision, setDataRevision] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string>();
  const locationFeed = useLiveRescueLocations(mode === "operations");
  const refreshLocations = locationFeed.refresh;
  // The workspace owns refresh timing; its drawer follows each confirmed read.
  const automatic = !drawer;
  useEffect(() => {
    if (drawer) return;
    let disposed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let pending: number | undefined;
    function refreshFromBroadcast() {
      if (disposed || document.visibilityState === "hidden" || pending !== undefined) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        setBroadcastRevision(value => value + 1);
      }, 200);
    }
    void supabase.realtime.setAuth().then(() => {
      if (disposed) return;
      channel = supabase.channel(liveOpsTopic, { config: { private: true } });
      if (mode === "operations") channel.on("broadcast", { event: "locations-changed" }, refreshLocations);
      channel.on("broadcast", { event: "cases-changed" }, refreshFromBroadcast).subscribe(status => {
        if (disposed) return;
        if (mode === "operations") setLiveConnected(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") {
          refreshFromBroadcast();
          refreshLocations();
        }
      });
    }).catch(() => {
      // Periodic authorized reads still work when Realtime is unavailable.
    });
    return () => {
      disposed = true;
      window.clearTimeout(pending);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [drawer, mode, refreshLocations]);

  useEffect(() => {
    // A recovery must confirm this detail again; clearing parentError alone
    // must never restore facts/actions retained before its owner's failure.
    if (drawer && parentError) {
      setRows(undefined);
      return;
    }
    const controller = new AbortController();
    let timer: number | undefined;
    let loading = false;
    async function load() {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]);
      const permission = await supabase.rpc("can_review_citizen_sos").abortSignal(signal);
      if (permission.error) throw new Error("SOS reviewer access could not be checked.");
      if (permission.data !== true) throw new Error("This account does not have SOS reviewer access.");
      const fields = "reference,received_at,assigned_at,status,review_note,original,citizen_sos_photos(ordinal,name),priority_level,priority_reason";
      const table = supabase.from("citizen_sos_requests");
      const request = mode === "queue" || mode === "dashboard"
        ? table.select("reference,received_at,assigned_at,status,review_note,original,citizen_sos_photos(ordinal,name),priority_level,priority_reason,priority_order")
        : table.select(fields);
      if (id) request.eq("reference", id);
      else {
        if (mode === "operations") request.not("status", "in", "(completed,rejected,cancelled)");
        if (mode === "missions") {
          request.in("status", filter === "Completed" ? ["completed"] : ongoingStatuses);
        }
        if (mode === "queue") {
          if (filter === "Pending") request.eq("status", "under_review");
          if (filter === "Approved") request.in("status", ["approved", ...missionStatuses]);
          if (filter === "Rejected") request.eq("status", "rejected");
        }
        request.order("received_at", { ascending: false }).order("reference");
        request.limit(100);
      }
      const result = await request.abortSignal(signal);
      if (result.error) throw new Error("Requests could not be loaded.");
      if (!controller.signal.aborted) {
        const next = result.data as Row[];
        setRows(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        if (!drawer) setDataRevision(value => value + 1);
        if (mode === "operations") setCheckedAt(new Date().toISOString());
      }
    }
    function refreshCases() {
      if (loading || controller.signal.aborted || document.visibilityState === "hidden") return;
      window.clearTimeout(timer);
      loading = true;
      void load().then(() => {
        if (!controller.signal.aborted) setError("");
      }).catch((issue: unknown) => {
        if (!controller.signal.aborted) {
          setRows(undefined);
          setError(issue instanceof Error ? issue.message : "Requests could not be loaded.");
        }
      }).finally(() => {
        loading = false;
        if (automatic && !controller.signal.aborted && document.visibilityState !== "hidden") {
          timer = window.setTimeout(refreshCases, liveOpsRefreshMs);
        }
      });
    }
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") window.clearTimeout(timer);
      else refreshCases();
    }
    refreshCases();
    if (automatic) {
      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("online", refreshCases);
    }
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", refreshCases);
    };
  }, [id, mode, revision, filter, automatic, drawer, broadcastRevision, liveRevision, parentError]);

  async function review(reference: string, decision: "approved" | "rejected") {
    if (busy) return;
    if (decision === "rejected" && (!note.trim() || note.trim() === citizenNoteSuggestion)) { setDecisionError("Enter a reason the Citizen can see."); return; }
    const override = priority && priority !== rows?.[0]?.priority_level ? priority : null;
    if (override && !priorityReason.trim()) { setDecisionError("Enter a reason for changing priority."); return; }
    setBusy(true); setDecisionError("");
    try {
      const { error: issue } = await supabase.rpc("review_citizen_sos_with_priority", {
        p_reference: reference, p_decision: decision, p_note: note, p_priority: override,
        p_priority_reason: override ? priorityReason.trim() : null,
      });
      if (issue) throw new Error(issue.code === "40001" ? "This request was already reviewed. Refresh to see the decision." : "The review could not be confirmed. Refresh before trying again.");
      setRows(undefined);
      setRevision(value => value + 1);
      onDecision?.();
    } catch (issue) { setDecisionError(issue instanceof Error ? issue.message : "Review could not be confirmed."); }
    finally { setBusy(false); }
  }

  // Keep the draft mounted, but withdraw stale facts/actions when its refresh owner fails.
  const row = parentError ? undefined : rows?.[0];
  const facts = row?.original;
  const refresh = () => { setRows(undefined); setError(""); setRevision(value => value + 1); };
  const tabs: Filter[] = mode === "missions" ? ["Ongoing", "Completed"] : ["All", "Pending", "Approved", "Rejected"];
  const caseMarkers = useMemo(() => mode === "operations" ? (rows ?? []).flatMap(item => {
      const position = item.original.location.point;
      return position ? [{ id: item.reference, title: `Reported SOS location for ${item.original.emergency}`, kind: "case" as const, sample: false,
        position, summary: item.original.location.address, meta: "", status: labels[item.status] }] : [];
  }) : [], [mode, rows]);
  if (mode === "operations") {
    const caseByReference = new Map(rows?.map(item => [item.reference, item]));
    const selectedCase = selected ? caseByReference.get(selected) : undefined;
    const locations = locationFeed.locations?.filter(fix => caseByReference.has(fix.reference)) ?? [];
    const selectedLocations = locations.filter(fix => fix.reference === selected);
    const stale = (fix: LiveRescueLocation) => rescueLocationIsStale(fix, locationFeed.now);
    const followed = follow?.reference === selected && selectedLocations.find(fix => fix.participant === follow?.participant);
    const followPoint = followed && { lat: followed.latitude, lng: followed.longitude };
    const rescuePoint = selectedCase?.original.location.point;
    const markers = [...caseMarkers, ...locations.map(fix => ({
      id: `${fix.participant}:${fix.reference}`, kind: "volunteer" as const, sample: false,
      title: `${fix.participant === "volunteer" ? "Volunteer" : "Citizen"} location${stale(fix) ? " (stale)" : ""}`,
      position: { lat: fix.latitude, lng: fix.longitude }, summary: "", meta: "", status: "",
      liveMarker: fix.participant, stale: stale(fix),
    }))];
    const query = search.trim().toLowerCase();
    const shown = rows?.filter(item => [item.reference, item.original.emergency, item.original.location.address,
      labels[item.status], item.priority_level].some(value => value?.toLowerCase().includes(query)));
    const metrics = [
      { label: "Active cases", value: rows?.length, icon: Activity },
      { label: "High priority", value: rows?.filter(item => item.priority_level === "high").length, icon: Siren },
      { label: "Missions underway", value: rows?.filter(item => ongoingStatuses.includes(item.status)).length, icon: LocateFixed },
      { label: "Missions with live GPS", value: rows && locationFeed.locations
        ? locations.filter(fix => fix.participant === "volunteer" && !stale(fix)).length : undefined, icon: Radio },
    ];
    function select(reference: string) {
      setFollow(undefined);
      navigate(`/operations/${reference}`);
    }
    return <section className="admin-live-ops" aria-label="Live Ops">
      <header className="admin-ops-heading">
        <div><h1>Live Operations</h1>
          {checkedAt && !error && <small>Cases checked <time dateTime={checkedAt}>{formatAdminTime(checkedAt)} MYT</time></small>}
        </div>
        <div className="admin-ops-feed">
          <span className="admin-status" data-status={error ? "rejected" : liveConnected ? "ready" : "stale"}>
            <Radio size={15} aria-hidden="true" />{error ? "Case feed unavailable" : !rows ? "Connecting" : liveConnected ? "Live updates" : "Automatic refresh"}
          </span>
          <button type="button" onClick={() => { refresh(); refreshLocations(); }}>Refresh</button>
        </div>
      </header>
      <dl className="admin-ops-metrics" aria-label="Operations counts">
        {metrics.map(({ label, value, icon: Icon }) => <div key={label}>
          <dt>{label}</dt><dd>{value ?? "—"}</dd><Icon size={19} aria-hidden="true" />
        </div>)}
      </dl>
      {rows?.length === 100 && <small>Showing the 100 newest active cases.</small>}
      <div className="admin-map-workspace">
      <aside className="admin-active-cases" aria-label="Active cases">
        <header><h2>Case queue</h2></header>
        <label className="admin-ops-search"><Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Search active cases" placeholder="Search cases" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        <div className="admin-ops-case-list">
          {error && <p role="alert">{error}</p>}
          {!rows && !error && <p role="status">Loading cases…</p>}
          {rows?.length === 0 && <p>No active cases.</p>}
          {!!rows?.length && shown?.length === 0 && <p>No cases match your search.</p>}
          {shown?.map(item => <Link className="admin-case-card" aria-current={selected === item.reference ? "true" : undefined}
            key={item.reference} to={`/operations/${item.reference}`} onClick={() => setFollow(undefined)}>
            <strong>{item.original.emergency}</strong>
            <small>{item.original.location.address}</small>
            <div className="admin-case-meta">
              <span className="admin-status" data-status={item.status}>{labels[item.status]}</span>
              <small>{item.original.people} {item.original.people === 1 ? "person" : "people"}</small>
              {item.priority_level === "high" && <PriorityBadge level="high" />}
            </div>
          </Link>)}
        </div>
      </aside>
      <section className="admin-ops-map" aria-label="Operations map">
      <div className="admin-map-tools" role="group" aria-label="Map controls">
        <h2>Operations map</h2>
        <div className="admin-radar">
          <button type="button" aria-pressed={radarEnabled} onClick={() => {
            setFollow(undefined);
            setRadarEnabled(value => !value);
          }}>Rain radar</button>
          {radarEnabled && <>
            {radar.status && <small role="status">{radar.status}</small>}
            {radar.frame && Array.isArray(radar.frames) && <>
              <small>Radar frame <time dateTime={new Date(radar.frame.time * 1000).toISOString()}>
                {formatAdminDateTime(new Date(radar.frame.time * 1000).toISOString())} MYT
              </time></small>
              {radar.frames.length > 1 && <div className="admin-radar-playback">
                <button type="button" onClick={radar.togglePlayback}>{radar.playing ? "Pause" : "Play"}</button>
                <input type="range" aria-label="Radar frame" min={0} max={radar.frames.length - 1}
                  value={radar.index} onChange={event => radar.seek(Number(event.target.value))}
                  aria-valuetext={formatAdminDateTime(new Date(radar.frame.time * 1000).toISOString()) + " MYT"} />
              </div>}
            </>}
            <small><a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Radar by RainViewer</a></small>
          </>}
        </div>
      </div>
      <div className="admin-basemap"><GoogleBasemap items={markers} center={radarEnabled ? center : followPoint || rescuePoint || center}
        zoom={radarEnabled ? radarZoom : followed || rescuePoint ? 15 : 9}
        radarMode={radarEnabled} radarFrame={radar.frame} onViewportCenter={radarEnabled ? setRadarCenter : undefined}
        activeStationId={selected} mapLabel="Reported rescue locations and shared GPS fixes" zoomControl
        onSelect={id => {
          const [participant, reference] = id.split(":");
          if (participant === "volunteer" || participant === "citizen") {
            navigate(`/operations/${reference}`);
            setFollow({ reference, participant });
          } else select(id);
        }} /></div>
      <div className="admin-ops-legend" aria-label="Map legend">
        <span><i className="admin-legend-sos" aria-hidden="true" /> Reported SOS</span>
        <span><i className="admin-location-pin is-volunteer" aria-hidden="true">V</i> Volunteer</span>
        <span><i className="admin-location-pin is-citizen" aria-hidden="true">C</i> Citizen</span>
        <span><i className="admin-location-pin is-stale" aria-hidden="true">·</i> Stale GPS</span>
      </div>
      </section>
      <aside className="admin-case-detail" aria-label="Case details">
        <section className="admin-ops-telemetry" aria-label="Live location status">
          <h2>Location status</h2>
          {locationFeed.error ? <p role="status">Live GPS feed unavailable.</p>
            : !selected ? <p>Select a case to see its live positions.</p>
            : !locationFeed.locations ? <p role="status">Checking for shared locations…</p>
            : (["volunteer", "citizen"] as const).map(participant => {
              const fix = selectedLocations.find(location => location.participant === participant);
              const label = participant === "volunteer" ? "Volunteer" : "Citizen";
              const following = !!followed && followed.participant === participant;
              return <div className="admin-ops-fix" key={participant}>
                <strong>{label}</strong>
                {fix ? <>
                  <span className="admin-status" data-status={stale(fix) ? "stale" : "ready"}>{stale(fix) ? "Stale GPS" : "Recent GPS"}</span>
                  <small>GPS fix at <time dateTime={fix.observed_at}>{formatAdminTime(fix.observed_at)} MYT</time> · ±{Math.round(fix.accuracy)} m</small>
                  <button type="button" aria-pressed={following} onClick={() => {
                    setRadarEnabled(false);
                    setFollow(following ? undefined : { reference: fix.reference, participant });
                  }}>{following ? `Stop following ${label}` : `Follow ${label}`}</button>
                </> : <small>{selectedCase && participant === "volunteer" && !selectedCase.assigned_at
                  ? "Awaiting assignment" : "No recent location shared"}</small>}
              </div>;
            })}
          {selected && selectedLocations.length > 0 && <p>GPS shows a device position. Check in with the Volunteer to confirm their safety.</p>}
        </section>
        {selected && <ReviewWorkspace key={selected} mode="queue" id={selected} drawer
          onDecision={refresh} liveRevision={dataRevision} parentError={error} />}
      </aside>
      </div>
    </section>;
  }

  const back = drawer ? "/operations" : mode === "missions" ? "/missions" : "/sos";
  return <section className={`admin-page${id && !drawer ? " admin-review-workspace" : ""}`}>
    <header className={`admin-page-heading${id ? " admin-review-heading" : ""}`}>
      {id && <Link className="admin-heading-back" to={back}>{drawer ? <X size={22} aria-hidden="true" /> : <ArrowLeft size={24} aria-hidden="true" />}{drawer ? "Close" : "Back"}</Link>}
      {drawer ? <h2>{facts?.emergency ?? titles[mode]}</h2> : <h1>{id && facts ? facts.emergency : titles[mode]}</h1>}
      {!id && <button onClick={refresh}>Refresh</button>}
    </header>
    <div className={id ? "admin-content admin-record" : "admin-content"}>
    {!id && mode !== "dashboard" && <div className="admin-filters" aria-label="Filter by status">
      {tabs.map(tab => <button key={tab} type="button" aria-pressed={filter === tab} onClick={() => {
        if (filter !== tab) { setError(""); setRows(undefined); setFilter(tab); }
      }}>{tab}</button>)}
    </div>}
    {(parentError || error) && <p role="alert">{parentError || error}</p>}
    {!rows && !error && <p role="status">Loading requests…</p>}
    {mode === "dashboard" && rows && <OperationsDashboard rows={rows} revision={revision} />}
    {id && rows?.length === 0 && <p>Request not found.</p>}
    {!id && mode !== "dashboard" && rows && <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr><th>{mode === "missions" ? "Mission" : "Request"}</th><th>Location</th><th>{mode === "missions" ? "Started (MYT)" : "Submitted (MYT)"}</th>{mode === "queue" && <th>Priority</th>}<th>Status</th><th><span className="admin-visually-hidden">Action</span></th></tr></thead>
      <tbody>{rows.map(item => <tr key={item.reference}>
        <td><strong>{item.original.emergency}</strong><small>{item.original.people} {item.original.people === 1 ? "person" : "people"}</small></td>
        <td>{item.original.location.address}</td>
        <td className="admin-date-cell">{mode === "missions" ? (item.assigned_at ? formatAdminDateTime(item.assigned_at) : "—") : formatAdminDateTime(item.received_at)}</td>
        {mode === "queue" && <td><PriorityBadge level={item.priority_level} reviewed={item.status !== "under_review"} /></td>}
        <td><span className="admin-status" data-status={item.status}>{item.status === "under_review" ? "Pending" : labels[item.status]}</span></td>
        <td><Link to={`${back}/${item.reference}`}>{item.status === "under_review" ? "Review" : "View"} ›</Link></td>
      </tr>)}
      {!rows.length && <tr><td colSpan={mode === "queue" ? 6 : 5}>{mode === "missions" ? "No missions in this view." : "No requests in this view."}</td></tr>}
      </tbody>
    </table></div>}
    {id && row && facts && <div className="admin-review-layout">
      <div className="admin-review-column">
        <PriorityComparison reported={facts.reportedUrgency} level={row.priority_level} reason={row.priority_reason} reviewed={row.status !== "under_review"} />
        <div className="admin-review-scroll" role="region" aria-label="Case review content" tabIndex={0}>
      <Section title="Citizen report">
        <div className="admin-record-meta">
          <span className="admin-status" data-status={row.status}>{labels[row.status]}</span>
          <time dateTime={row.received_at}>{formatAdminDateTime(row.received_at)} MYT</time>
          <span className="admin-record-reference">{row.reference}</span>
        </div>
      </Section>
      <AssessmentPanel reference={row.reference} report={facts} revision={revision} showPriority={false} initialEvidenceMode="saved"
        priority={{ level: row.priority_level, reason: row.priority_reason, reviewed: row.status !== "under_review" }}
        attachments={row.citizen_sos_photos.length > 0 && <div className="ai-case-photos"><h3>Photos</h3>
        <ReportPhotos photos={row.citizen_sos_photos.map(photo => ({
          name: photo.name,
          async loadUrl(signal) {
            const { data, error: issue } = await supabase.from("citizen_sos_photos").select("mime,base64").eq("reference", row.reference).eq("ordinal", photo.ordinal).abortSignal(signal).single();
            if (issue || !data || !["image/png", "image/jpeg"].includes(data.mime)) throw new Error("Photo unavailable.");
            return `data:${data.mime};base64,${data.base64}`;
          },
        }))} />
      </div>} />
        </div>
      </div>
      <aside className="admin-review-decision" aria-label="Case decision">
      <Section title="Review decision">
        {row.status === "under_review" ? <>
          {decisionError && <p role="alert">{decisionError}</p>}
          <PrioritySelection level={row.priority_level} value={priority === row.priority_level ? "" : priority} reason={priorityReason} disabled={busy}
            onChange={value => { setPriority(value); setPriorityReason(""); setDecisionError(""); }} onReason={setPriorityReason} />
          <DecisionNote value={note} onChange={setNote} disabled={busy} />
          <div className="rf-toolbar"><button disabled={busy} onClick={() => void review(row.reference, "rejected")}>Reject</button><button className="admin-primary" disabled={busy} onClick={() => void review(row.reference, "approved")}>Approve request</button></div>
        </> : <>
          <span className="admin-status" data-status={row.status}>{labels[row.status]}</span>
          {row.review_note && <p className="admin-report-text">{row.review_note}</p>}
        </>}
      </Section>
      </aside>
    </div>}
    </div>
  </section>;
}

// UI component for Live Sos.
import { DashboardOverview } from "./DashboardOverview";
import { SosReviewQueue } from "./SosReviewQueue";
import { MissionReviewList } from "./MissionReviewList";
import { MissionProgress } from "./MissionProgress";
import { MissionLiveMap } from "./MissionLiveMap";
import { MissionContact } from "./MissionContact";
import { useMissionVolunteerNames } from "./useMissionVolunteerNames";
import { operationCasePins } from "./operationCasePins";
import { districtPolygonsFor, useWarningDistricts } from "../features/weather/useWarningDistricts";
import { formatAdminDateTime, formatAdminTime } from "./adminDateTime";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAppNotifications } from "../../../user-web/src/features/shared-notifications/AppNotifications";
import {
  Activity,
  ArrowLeft,
  LocateFixed,
  MapPin,
  Radio,
  Search,
  X,
} from "lucide-react";
import { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { supabase } from "../../../user-web/src/lib/supabase";
import { Section } from "../../../user-web/src/components/ui";
import { ReportPhotos } from "../../../user-web/src/pages/citizen/ReportPhotos";
import type { SosInput } from "../../../user-web/src/pages/citizen/sosModel";
import {
  DecisionNote,
  citizenNoteSuggestion,
} from "../features/ai/DecisionNote";
import "./LiveSosReview.css";
import { AssessmentPanel } from "../features/ai/AssessmentPanel";
import {
  rescueLocationIsStale,
  useLiveRescueLocations,
  type LiveRescueLocation,
} from "./liveRescueLocations";
import {
  pickupMarker,
  RouteEstimate,
} from "../../../user-web/src/features/live-location/RescueRouteEstimate";
import { useRescueRoute } from "../../../user-web/src/features/live-location/useRescueRoute";

import {
  PriorityBadge,
  PriorityComparison,
  PrioritySelection,
  type AssignedPriority,
  type Priority,
} from "../features/ai/PriorityReview";

type Row = {
  priority_level?: Priority | null;
  priority_reason?: string | null;
  reference: string;
  received_at: string;
  status: keyof typeof labels;
  assigned_at: string | null;
  review_note: string | null;
  original: Omit<SosInput, "photos">;
  citizen_sos_photos: { ordinal: number; name: string }[];
};
const labels = {
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  assigned: "Assigned",
  en_route: "En route",
  assistance_in_progress: "Assistance in progress",
  completed: "Completed",
};

type Mode = "queue" | "operations" | "missions" | "dashboard";
type Filter =
  | "All"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Ongoing"
  | "Completed";
const missionStatuses = [
  "assigned",
  "en_route",
  "assistance_in_progress",
  "completed",
];
const ongoingStatuses = missionStatuses.filter(
  (status) => status !== "completed",
);
const dispatchStatuses = ["approved", ...ongoingStatuses];
// Handles dispatch Status for this feature.
const dispatchStatus = (status: Row["status"]) =>
  status === "approved" ? "Awaiting Volunteer" : labels[status];
const titles = {
  queue: "SOS Approval Queue",
  missions: "Mission Monitoring",
  dashboard: "Operations overview",
};
const center = { lat: 3.12, lng: 101.55 };
const liveOpsTopic = "admin:live-ops";
const liveOpsRefreshMs = 15_000;

// Handles Live Sos for this feature.
export function LiveSos({ mode }: { mode: Mode }) {
  const { id } = useParams();
  return (
    <ReviewWorkspace
      key={mode + ":" + (mode === "operations" ? "" : (id ?? ""))}
      mode={mode}
      id={mode === "operations" ? undefined : id}
      selected={mode === "operations" ? id : undefined}
    />
  );
}

// Handles Review Workspace for this feature.

function ReviewWorkspace({
  id,
  selected,
  mode,
}: {
  id?: string;
  selected?: string;
  mode: Mode;
}) {
  const navigate = useNavigate();
  const notifications = useAppNotifications();
  const unreadSos = notifications.status === "ready" ? notifications.records.filter((item) => item.kind === "admin_review" && !item.read && item.reference && Date.parse(item.expiresAt) > Date.now()) : [];
  const unreadReferences = new Set(unreadSos.flatMap((item) => item.reference ? [item.reference] : []));
  const [search, setSearch] = useState("");
  const [follow, setFollow] = useState<{
    reference: string;
    participant: LiveRescueLocation["participant"];
  }>();
  const [filter, setFilter] = useState<Filter>(
    mode === "missions" ? "Ongoing" : "All",
  );
  const [rows, setRows] = useState<Row[]>();
  const volunteerNames = useMissionVolunteerNames(mode === "missions" ? (rows ?? []).map((row) => row.reference) : []);
  useEffect(() => {
    if (mode !== "queue" || !id || !rows?.some((row) => row.reference === id)) return;
    const ids = notifications.records.filter((item) => item.kind === "admin_review" && !item.read && item.reference === id).map((item) => item.id);
    if (ids.length) void notifications.markRead(ids);
  }, [mode, id, rows, notifications.records, notifications.markRead]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState<AssignedPriority | "">("");
  const [priorityReason, setPriorityReason] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [broadcastRevision, setBroadcastRevision] = useState(0);
  const [liveConnected, setLiveConnected] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string>();
  const locationFeed = useLiveRescueLocations(mode === "operations");
  const warningState = useWarningDistricts(mode === "operations");
  const warningDistricts = useMemo(() => districtPolygonsFor(warningState.districts), [warningState.districts]);
  const routeCase =
    mode === "operations"
      ? rows?.find(
          (item) =>
            item.reference === selected &&
            ongoingStatuses.includes(item.status),
        )
      : undefined;
  const route = useRescueRoute(routeCase?.reference);
  const refreshLocations = locationFeed.refresh;
  useEffect(() => {
    let disposed = false;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let pending: number | undefined;
    // Handles refresh From Broadcast for this feature.
    function refreshFromBroadcast() {
      if (
        disposed ||
        document.visibilityState === "hidden" ||
        pending !== undefined
      )
        return;
      pending = window.setTimeout(() => {
        pending = undefined;
        setBroadcastRevision((value) => value + 1);
      }, 200);
    }
    void supabase.realtime
      .setAuth()
      .then(() => {
        if (disposed) return;
        channel = supabase.channel(liveOpsTopic, { config: { private: true } });
        if (mode === "operations")
          channel.on(
            "broadcast",
            { event: "locations-changed" },
            refreshLocations,
          );
        channel
          .on("broadcast", { event: "cases-changed" }, refreshFromBroadcast)
          .subscribe((status) => {
            if (disposed) return;
            if (mode === "operations")
              setLiveConnected(status === "SUBSCRIBED");
            if (status === "SUBSCRIBED") {
              refreshFromBroadcast();
              refreshLocations();
            }
          });
      })
      .catch(() => {
        // Periodic authorized reads still work when Realtime is unavailable.
      });
    return () => {
      disposed = true;
      window.clearTimeout(pending);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [mode, refreshLocations]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number | undefined;
    let loading = false;
    // Handles load for this feature.
    async function load() {
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(12_000),
      ]);
      const permission = await supabase
        .rpc("can_review_citizen_sos")
        .abortSignal(signal);
      if (permission.error)
        throw new Error("SOS reviewer access could not be checked.");
      if (permission.data !== true)
        throw new Error("This account does not have SOS reviewer access.");
      const fields =
        "reference:sos_id,received_at,assigned_at,status:sos_status,review_note,original:original_report_data,citizen_sos_photos(ordinal:photo_sequence,name:file_name),priority_level,priority_reason";
      const table = supabase.from("citizen_sos_requests");
      const request =
        mode === "queue" || mode === "dashboard"
          ? table.select(
              "reference:sos_id,received_at,assigned_at,status:sos_status,review_note,original:original_report_data,citizen_sos_photos(ordinal:photo_sequence,name:file_name),priority_level,priority_reason,priority_order",
            )
          : table.select(fields);
      if (id) request.eq("sos_id", id);
      else {
        if (mode === "operations") request.in("sos_status", dispatchStatuses);
        if (mode === "missions") {
          request.in(
            "sos_status",
            filter === "Completed" ? ["completed"] : ongoingStatuses,
          );
        }
        if (mode === "queue") {
          if (filter === "Pending") request.eq("sos_status", "under_review");
          if (filter === "Approved")
            request.in("sos_status", ["approved", ...missionStatuses]);
          if (filter === "Rejected") request.eq("sos_status", "rejected");
        }
        request.order("received_at", { ascending: false }).order("sos_id");
        request.limit(100);
      }
      const result = await request.abortSignal(signal);
      if (result.error) throw new Error("Requests could not be loaded.");
      if (!controller.signal.aborted) {
        const loaded = result.data as Row[];
        const next =
          mode === "operations"
            ? loaded.filter((item) => dispatchStatuses.includes(item.status))
            : loaded;
        setRows((previous) =>
          JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
        );
        if (mode === "operations") setCheckedAt(new Date().toISOString());
      }
    }
    // Handles refresh Cases for this feature.
    function refreshCases() {
      if (
        loading ||
        controller.signal.aborted ||
        document.visibilityState === "hidden"
      )
        return;
      window.clearTimeout(timer);
      loading = true;
      void load()
        .then(() => {
          if (!controller.signal.aborted) setError("");
        })
        .catch((issue: unknown) => {
          if (!controller.signal.aborted) {
            setRows(undefined);
            setError(
              issue instanceof Error
                ? issue.message
                : "Requests could not be loaded.",
            );
          }
        })
        .finally(() => {
          loading = false;
          if (
            !controller.signal.aborted &&
            document.visibilityState !== "hidden"
          ) {
            timer = window.setTimeout(refreshCases, liveOpsRefreshMs);
          }
        });
    }
    // Handles on Visibility Change for this feature.
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") window.clearTimeout(timer);
      else refreshCases();
    }
    refreshCases();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", refreshCases);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", refreshCases);
    };
  }, [id, mode, revision, filter, broadcastRevision]);

  // Handles review for this feature.

  async function review(reference: string, decision: "approved" | "rejected") {
    if (busy) return;
    if (
      decision === "rejected" &&
      (!note.trim() || note.trim() === citizenNoteSuggestion)
    ) {
      setDecisionError("Enter a reason the Citizen can see.");
      return;
    }
    const override =
      priority && priority !== rows?.[0]?.priority_level ? priority : null;
    if (override && !priorityReason.trim()) {
      setDecisionError("Enter a reason for changing priority.");
      return;
    }
    setBusy(true);
    setDecisionError("");
    try {
      const { error: issue } = await supabase.rpc(
        "review_citizen_sos_with_priority",
        {
          p_reference: reference,
          p_decision: decision,
          p_note: note,
          p_priority: override,
          p_priority_reason: override ? priorityReason.trim() : null,
        },
      );
      if (issue)
        throw new Error(
          issue.code === "40001"
            ? "This request was already reviewed. Refresh to see the decision."
            : "The review could not be confirmed. Refresh before trying again.",
        );
      setRows(undefined);
      setRevision((value) => value + 1);
    } catch (issue) {
      setDecisionError(
        issue instanceof Error
          ? issue.message
          : "Review could not be confirmed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const row = rows?.[0];
  const facts = row?.original;
  // Handles refresh for this feature.
  const refresh = () => {
    setRows(undefined);
    setError("");
    setRevision((value) => value + 1);
  };
  const tabs: Filter[] =
    mode === "missions"
      ? ["Ongoing", "Completed"]
      : ["All", "Pending", "Approved", "Rejected"];
  if (mode === "operations") {
    const caseByReference = new Map(
      rows?.map((item) => [item.reference, item]),
    );
    const selectedCase = selected ? caseByReference.get(selected) : undefined;
    const assigned =
      !!selectedCase && ongoingStatuses.includes(selectedCase.status);
    const locations = rows
      ? (locationFeed.locations?.filter((fix) => {
          if (fix.participant === "citizen")
            return selectedCase?.reference === fix.reference;
          if (assigned) return selectedCase?.reference === fix.reference;
          // The authorized feed verifies active assignments. Keep volunteers whose
          // cases fall outside the capped list visible before a rescue is assigned.
          const mission = caseByReference.get(fix.reference);
          return !mission || ongoingStatuses.includes(mission.status);
        }) ?? [])
      : [];
    const selectedLocations = locations.filter(
      (fix) => fix.reference === selected,
    );
    // Handles stale for this feature.
    const stale = (fix: LiveRescueLocation) =>
      rescueLocationIsStale(fix, locationFeed.now);
    const freshVolunteer = selectedLocations.some(
      (fix) => fix.participant === "volunteer" && !stale(fix),
    );
    const activeRoute = freshVolunteer ? route?.route : undefined;
    const followed =
      follow?.reference === selected &&
      selectedLocations.find((fix) => fix.participant === follow?.participant);
    const followPoint = followed && {
      lat: followed.latitude,
      lng: followed.longitude,
    };
    const rescuePoint = selectedCase?.original.location.point;
    const casePins = selected ? [] : operationCasePins(rows ?? []);
    const markers = locations.map((fix) => ({
      id: `${fix.participant}:${fix.reference}`,
      kind: "volunteer" as const,
      sample: false,
      title: `${fix.participant === "volunteer" ? "Volunteer" : "Citizen"} location${stale(fix) ? " (stale)" : ""}`,
      position: { lat: fix.latitude, lng: fix.longitude },
      summary: "",
      meta: "",
      status: "",
      liveMarker: fix.participant,
      stale: stale(fix),
    }));
    const query = search.trim().toLowerCase();
    const shown = rows?.filter((item) =>
      [
        item.reference,
        item.original.emergency,
        item.original.location.address,
        dispatchStatus(item.status),
        item.priority_level,
      ].some((value) => value?.toLowerCase().includes(query)),
    );
    const metrics = [
      { label: "Approved rescues", value: rows?.length, icon: Activity },
      {
        label: "Awaiting Volunteer",
        value: rows?.filter((item) => item.status === "approved").length,
        icon: Radio,
      },
      {
        label: "Active missions",
        value: rows?.filter((item) => ongoingStatuses.includes(item.status))
          .length,
        icon: LocateFixed,
      },
    ];
    // Handles select for this feature.
    function select(reference: string) {
      setFollow(undefined);
      navigate(`/operations/${reference}`);
    }
    return (
      <section className="admin-live-ops" aria-label="Live Operations">
        <header className="admin-ops-heading">
          <div>
            <h1>Live Operations</h1>
            {checkedAt && !error && (
              <small>
                Cases checked{" "}
                <time dateTime={checkedAt}>
                  {formatAdminTime(checkedAt)} MYT
                </time>
              </small>
            )}
          </div>
          <div className="admin-ops-feed">
            <span
              className="admin-status"
              data-status={
                error ? "rejected" : liveConnected ? "ready" : "stale"
              }
            >
              <Radio size={15} aria-hidden="true" />
              {error
                ? "Case feed unavailable"
                : !rows
                  ? "Connecting"
                  : liveConnected
                    ? "Live updates"
                    : "Automatic refresh"}
            </span>
            <button
              type="button"
              onClick={() => {
                refresh();
                refreshLocations();
              }}
            >
              Refresh
            </button>
          </div>
        </header>
        <dl className="admin-ops-metrics" aria-label="Operations counts">
          {metrics.map(({ label, value, icon: Icon }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value ?? "—"}</dd>
              <Icon size={19} aria-hidden="true" />
            </div>
          ))}
        </dl>
        {rows?.length === 100 && (
          <small>Showing the 100 newest approved rescues.</small>
        )}
        <div className="admin-map-workspace">
          <aside
            className="admin-active-cases"
            aria-label="Approved rescue list"
          >
            <header>
              <h2>Approved rescues</h2>
            </header>
            <label className="admin-ops-search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search approved rescues"
                placeholder="Search rescues"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <div className="admin-ops-case-list">
              {error && <p role="alert">{error}</p>}
              {!rows && !error && <p role="status">Loading cases…</p>}
              {rows?.length === 0 && <p>No approved rescues in progress.</p>}
              {!!rows?.length && shown?.length === 0 && (
                <p>No cases match your search.</p>
              )}
              {shown?.map((item) => (
                <Link
                  className="admin-case-card"
                  data-priority={item.priority_level ?? "unassessed"}
                  aria-current={
                    selected === item.reference ? "true" : undefined
                  }
                  key={item.reference}
                  to={`/operations/${item.reference}`}
                  onClick={() => setFollow(undefined)}
                >
                  <strong>{item.original.emergency}</strong>
                  <small>{item.original.location.address}</small>
                  <div className="admin-case-meta">
                    <span>{dispatchStatus(item.status)}</span>
                    <small>
                      {item.original.people}{" "}
                      {item.original.people === 1 ? "person" : "people"}
                    </small>
                    <span className="admin-visually-hidden">
                      Priority: {item.priority_level ?? "unassessed"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
          <section className="admin-ops-map" aria-label="Operations map">
            <header className="admin-map-tools">
              <h2>Operations map</h2>
            </header>
            <div className="admin-basemap">
              <GoogleBasemap
                warningDistrictPolygons={warningDistricts}
                items={
                  !selected
                    ? [...casePins, ...markers]
                    : assigned
                    ? [...markers, ...pickupMarker(rescuePoint)]
                    : markers
                }
                center={followPoint || rescuePoint || center}
                route={activeRoute?.encoded}
                routeKey={routeCase?.reference}
                fitItems={(!selected && casePins.length > 0) || (assigned && !followed && !activeRoute)}
                zoom={followed || rescuePoint ? 15 : 9}
                mapLabel={selected ? "Shared GPS positions for the selected rescue" : "Submitted SOS locations for approved rescues"}
                zoomControl
                onSelect={(id) => {
                  const [participant, reference] = id.split(":");
                  if (
                    participant === "volunteer" ||
                    participant === "citizen"
                  ) {
                    navigate(`/operations/${reference}`);
                    setFollow({ reference, participant });
                  } else if (id !== "confirmed-pickup") select(id);
                }}
              />
            </div>
            <div className="admin-ops-legend" aria-label="Map legend">
              {warningState.status !== "ready" ? <span>MET warning information unavailable.</span> : warningDistricts.length > 0 ? <span>Blue: active MET rain warning districts (administrative boundaries, not precise warning extent). Boundaries: DOSM. Latest issued {warningState.latestIssue ? formatAdminDateTime(warningState.latestIssue) : "unknown"}; earliest expiry {warningState.earliestExpiry ? formatAdminDateTime(warningState.earliestExpiry) : "unknown"}; checked {warningState.fetchedAt ? formatAdminDateTime(warningState.fetchedAt) : "unknown"} MYT.</span> : <span>No active MET rain warnings in the latest check.</span>}
              <span>
                <i
                  className="admin-location-pin is-volunteer"
                  aria-hidden="true"
                >
                  V
                </i>{" "}
                Volunteer
              </span>
              <span>
                <i className="admin-location-pin is-citizen" aria-hidden="true">
                  C
                </i>{" "}
                Citizen
              </span>
              {((!selected && casePins.length > 0) || (assigned && rescuePoint)) && (
                <span>
                  {!selected ? <MapPin size={18} aria-hidden="true" /> : <i
                    className="admin-location-pin is-pickup"
                    aria-hidden="true"
                  >
                    P
                  </i>}{" "}
                  Submitted SOS location
                </span>
              )}
              <span>
                <i className="admin-location-pin is-stale" aria-hidden="true">
                  ·
                </i>{" "}
                Stale GPS
              </span>
            </div>
            {selected && (
              <aside className="admin-case-detail" aria-label="Case details">
                <section
                  className="admin-ops-telemetry admin-dispatch-summary"
                  aria-label="Rescue summary"
                >
                  <Link
                    to="/operations"
                    className="admin-heading-back"
                    onClick={() => setFollow(undefined)}
                  >
                    <X size={17} aria-hidden="true" /> Close case
                  </Link>
                  {selectedCase ? (
                    <>
                      <h2>{selectedCase.original.emergency}</h2>
                      <span
                        className="admin-status"
                        data-status={selectedCase.status}
                        aria-live="polite"
                      >
                        {dispatchStatus(selectedCase.status)}
                      </span>
                      {assigned && (
                        <section
                          className="admin-dispatch-route"
                          aria-label="Route overview"
                        >
                          <h3>Route to submitted SOS location</h3>
                          <RouteEstimate
                            result={
                              route?.route && !activeRoute
                                ? {
                                    ...route,
                                    state: "waiting_for_volunteer_gps",
                                    route: undefined,
                                  }
                                : route
                            }
                          />
                          <p>Live Volunteer GPS → submitted SOS location</p>
                        </section>
                      )}
                      <dl className="admin-dispatch-facts">
                        <div>
                          <dt>Submitted SOS location</dt>
                          <dd>{selectedCase.original.location.address}</dd>
                        </div>
                        <div>
                          <dt>People reported</dt>
                          <dd>{selectedCase.original.people}</dd>
                        </div>
                        <div>
                          <dt>Case reference</dt>
                          <dd>{selectedCase.reference}</dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p role="status">
                      {rows
                        ? "This case is outside the current dispatch list."
                        : error
                          ? "Case details are unavailable."
                          : "Checking case status…"}
                    </p>
                  )}
                </section>
                <section
                  className="admin-ops-telemetry"
                  aria-label="Live location status"
                >
                  <h2>Location status</h2>
                  {locationFeed.error ? (
                    <p role="status">Live GPS feed unavailable.</p>
                  ) : !selectedCase ? (
                    <p>Select an approved rescue to see its shared positions.</p>
                  ) : !locationFeed.locations ? (
                    <p role="status">Checking for shared locations…</p>
                  ) : (
                    (["volunteer", "citizen"] as const).map((participant) => {
                      const fix = selectedLocations.find(
                        (location) => location.participant === participant,
                      );
                      const label =
                        participant === "volunteer" ? "Volunteer" : "Citizen";
                      const following =
                        !!followed && followed.participant === participant;
                      return (
                        <div className="admin-ops-fix" key={participant}>
                          <strong>{label}</strong>
                          {fix ? (
                            <>
                              <span
                                className="admin-status"
                                data-status={stale(fix) ? "stale" : "ready"}
                              >
                                {stale(fix) ? "Stale GPS" : "Recent GPS"}
                              </span>
                              <small>
                                GPS fix at{" "}
                                <time dateTime={fix.observed_at}>
                                  {formatAdminTime(fix.observed_at)} MYT
                                </time>{" "}
                                · ±{Math.round(fix.accuracy)} m
                              </small>
                              <button
                                type="button"
                                aria-pressed={following}
                                onClick={() => {
                                  setFollow(
                                    following
                                      ? undefined
                                      : {
                                          reference: fix.reference,
                                          participant,
                                        },
                                  );
                                }}
                              >
                                {following
                                  ? `Stop following ${label}`
                                  : `Follow ${label}`}
                              </button>
                            </>
                          ) : (
                            <small>
                              {participant === "volunteer" &&
                              selectedCase.status === "approved"
                                ? "Awaiting assignment"
                                : "No recent location shared"}
                            </small>
                          )}
                        </div>
                      );
                    })
                  )}
                  {selectedLocations.length > 0 && (
                    <p>
                      GPS shows a device position. Check in with the Volunteer
                      to confirm their safety.
                    </p>
                  )}
                </section>
              </aside>
            )}
          </section>
        </div>
      </section>
    );
  }

  const back = mode === "missions" ? "/missions" : "/sos";
  return (
    <section className={`admin-page${id ? " admin-review-workspace" : ""}`}>
      <header
        className={`admin-page-heading${id ? " admin-review-heading" : ""}`}
      >
        {id && (
          <Link className="admin-heading-back" to={back}>
            <ArrowLeft size={24} aria-hidden="true" />
            Back
          </Link>
        )}
        <h1>{id && facts ? facts.emergency : titles[mode]}</h1>
        {!id && <button onClick={refresh}>Refresh</button>}
      </header>
      <div className={id ? "admin-content admin-record" : "admin-content"}>
        {!id && mode !== "dashboard" && (
          <div className="admin-filters" aria-label="Filter by status">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={filter === tab}
                onClick={() => {
                  if (filter !== tab) {
                    setError("");
                    setRows(undefined);
                    setFilter(tab);
                  }
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {!rows && !error && <p role="status">Loading requests…</p>}
        {mode === "dashboard" && rows && (
          <DashboardOverview rows={rows} revision={revision} />
        )}
        {id && rows?.length === 0 && <p>Request not found.</p>}
        {!id && mode !== "dashboard" && rows && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{mode === "missions" ? "Mission" : "Request"}</th>
                  {mode === "missions" && <th>Volunteer</th>}
                  <th>Location</th>
                  <th>
                    {mode === "missions" ? "Started (MYT)" : "Submitted (MYT)"}
                  </th>
                  {mode === "queue" && <th>Priority</th>}
                  <th>Status</th>
                  <th>
                    <span className="admin-visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.reference} className={`admin-clickable-row${mode === "queue" && item.status === "under_review" && unreadReferences.has(item.reference) ? " is-unread" : ""}`} onClick={(event) => { if (!(event.target as HTMLElement).closest("a,button")) navigate(`${back}/${item.reference}`); }}>
                    <td>
                      <strong>{item.original.emergency}</strong>
                      <small>
                        {item.original.people}{" "}
                        {item.original.people === 1 ? "person" : "people"}
                      </small>
                    </td>
                    {mode === "missions" && <td>{volunteerNames[item.reference] ?? "Name unavailable"}</td>}
                    <td>{item.original.location.address}</td>
                    <td className="admin-date-cell">
                      {mode === "missions"
                        ? item.assigned_at
                          ? formatAdminDateTime(item.assigned_at)
                          : "—"
                        : formatAdminDateTime(item.received_at)}
                    </td>
                    {mode === "queue" && (
                      <td>
                        <PriorityBadge
                          level={item.priority_level}
                          reviewed={item.status !== "under_review"}
                        />
                      </td>
                    )}
                    <td>
                      <span className="admin-status" data-status={item.status}>
                        {item.status === "under_review"
                          ? "Pending"
                          : labels[item.status]}
                      </span>
                    </td>
                    <td>
                      <Link to={`${back}/${item.reference}`}>
                        {item.status === "under_review" ? "Review" : "View"} ›
                      </Link>
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={6}>
                      {mode === "missions"
                        ? "No missions in this view."
                        : "No requests in this view."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {id && row && facts && (
          <div className={`admin-review-layout${mode === "queue" || mode === "missions" ? " admin-review-with-queue" : ""}`}>
            {mode === "queue" && <SosReviewQueue selected={id} unreadReferences={unreadReferences} revision={revision + broadcastRevision} />}
            {mode === "missions" && <MissionReviewList selected={id} status={row.status} revision={revision + broadcastRevision} />}
            <div className="admin-review-column">
              {mode === "missions" ? <MissionLiveMap reference={row.reference} point={row.original.location.confirmed ? row.original.location.point : undefined} /> : <>
              <PriorityComparison
                reported={facts.reportedUrgency}
                level={row.priority_level}
                reason={row.priority_reason}
                reviewed={row.status !== "under_review"}
              />
              <div
                className="admin-review-scroll"
                role="region"
                aria-label="Case review content"
                tabIndex={0}
              >
                <Section title="Citizen report">
                  <div className="admin-record-meta">
                    <span className="admin-status" data-status={row.status}>
                      {labels[row.status]}
                    </span>
                    <time dateTime={row.received_at}>
                      {formatAdminDateTime(row.received_at)} MYT
                    </time>
                    <span className="admin-record-reference">
                      {row.reference}
                    </span>
                  </div>
                </Section>
                <AssessmentPanel
                  reference={row.reference}
                  report={facts}
                  revision={revision}
                  showPriority={false}
                  initialEvidenceMode="saved"
                  priority={{
                    level: row.priority_level,
                    reason: row.priority_reason,
                    reviewed: row.status !== "under_review",
                  }}
                  attachments={
                    row.citizen_sos_photos.length > 0 && (
                      <div className="ai-case-photos">
                        <h3>Photos</h3>
                        <ReportPhotos
                          photos={row.citizen_sos_photos.map((photo) => ({
                            name: photo.name,
                            async loadUrl(signal) {
                              const { data, error: issue } = await supabase
                                .from("citizen_sos_photos")
                                .select("mime:mime_type,base64:image_base64")
                                .eq("sos_id", row.reference)
                                .eq("photo_sequence", photo.ordinal)
                                .abortSignal(signal)
                                .single();
                              if (
                                issue ||
                                !data ||
                                !["image/png", "image/jpeg"].includes(data.mime)
                              )
                                throw new Error("Photo unavailable.");
                              return `data:${data.mime};base64,${data.base64}`;
                            },
                          }))}
                        />
                      </div>
                    )
                  }
                />
              </div>
              </>}
            </div>
            {mode === "missions" ? <aside className="admin-mission-side"><MissionProgress status={row.status} /><MissionContact reference={row.reference} /></aside> : <aside className="admin-review-decision" aria-label="Case decision">
              <Section title="Review decision">
                {mode === "queue" && row.status === "under_review" ? (
                  <>
                    {decisionError && <p role="alert">{decisionError}</p>}
                    <PrioritySelection
                      level={row.priority_level}
                      value={priority === row.priority_level ? "" : priority}
                      reason={priorityReason}
                      disabled={busy}
                      onChange={(value) => {
                        setPriority(value);
                        setPriorityReason("");
                        setDecisionError("");
                      }}
                      onReason={setPriorityReason}
                    />
                    <DecisionNote
                      value={note}
                      onChange={setNote}
                      disabled={busy}
                    />
                    <div className="rf-toolbar">
                      <button
                        disabled={busy}
                        onClick={() => void review(row.reference, "rejected")}
                      >
                        Reject
                      </button>
                      <button
                        className="admin-primary"
                        disabled={busy}
                        onClick={() => void review(row.reference, "approved")}
                      >
                        Approve request
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="admin-status" data-status={row.status}>
                      {labels[row.status]}
                    </span>
                    {row.review_note && (
                      <p className="admin-report-text">{row.review_note}</p>
                    )}
                  </>
                )}
              </Section>
            </aside>}
          </div>
        )}
      </div>
    </section>
  );
}

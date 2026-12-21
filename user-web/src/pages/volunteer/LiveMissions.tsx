import { MissionShelter } from "../../features/pps/MissionShelter";
// UI component for Live Missions.
import {CasePriority} from "./CasePriority";
import { LocationLoading } from "../../components/LocationLoading";
import { ActionSpinner } from "../../components/ActionSpinner";
import { RescueCommunication } from "../../features/rescue-communication/RescueCommunication";
import { MissionResources } from "../../features/mission-resources/MissionResources";
import { ShareRescueLocation } from "../../features/live-location/ShareRescueLocation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import {
  Link,
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";
import { useSession } from "../../app/context";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import { validPoint, type RescueLocation } from "../citizen/sosModel";
import { StatusTimeline } from "../../components/StatusTimeline";
import { Dialog } from "../../components/ui";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { MissionDistance } from "./MissionDistance";
import { RescueRouteEstimate } from "../../features/live-location/RescueRouteEstimate";
import "./VolunteerHome.css";

const progress = {
  en_route: { label: "On the way", action: "Mark on the way" },
  assistance_in_progress: {
    label: "Assistance in progress",
    action: "Begin assistance",
  },
  completed: { label: "Completed", action: "Complete mission" },
} as const;
type Progress = keyof typeof progress;
const nextStage = {
  assigned: "en_route",
  en_route: "assistance_in_progress",
  assistance_in_progress: "completed",
  completed: null,
} as const;
const missionStages = [
  "assigned",
  "en_route",
  "assistance_in_progress",
  "completed",
];

export type Mission = {
  reference: string;
  receivedAt: string;
  status: "approved" | "assigned" | Progress;
  emergency: string;
  people: number;
  priority?: string | null;
  location?: RescueLocation;
  description?: string;
  waterLevel?: string;
  reportedUrgency?: string;
  extraHelp?: string[];
};

// Handles mission Status for this feature.

function missionStatus(mission: Mission) {
  if (mission.status === "approved") return "Available to accept";
  if (mission.status === "assigned") return "Assigned to you";
  return progress[mission.status].label;
}

// Handles Mission Details for this feature.

function MissionDetails({
  mission,
  busy,
  save,
  decline,
  sharing,
  liveRouting,
}: {
  mission: Mission;
  busy: boolean;
  save(stage?: Progress): void;
  decline(): void;
  sharing?: ReactNode;
  liveRouting: boolean;
}) {
  const { status, location } = mission;
  const point = location?.point;
  const coordinates =
    point && validPoint(point) ? `${point.lat},${point.lng}` : "";
  const next = status === "approved" ? null : nextStage[status];
  const hasPoint = validPoint(point);
  return (
    <>
      {status !== "approved" && status !== "completed" && (
        <RescueRouteEstimate
          reference={mission.reference}
          pickup={point}
          enabled={liveRouting}
          volunteer
        />
      )}
      {sharing}
      <section className="rf-rescue-facts" aria-label="Rescue details">
        <header>
          <h3>Rescue details</h3>
          <CasePriority value={mission.priority} />
          <span className="volunteer-mission-status" data-status={status}>
            {missionStatus(mission)}
          </span>
        </header>
        <dl className="volunteer-case-facts">
          <div>
            <dt>People reported</dt>
            <dd>{mission.people}</dd>
          </div>
          <div>
            <dt>Rescue location</dt>
            <dd>
              {location?.address || coordinates || "Location unavailable"}
            </dd>
          </div>
          {mission.waterLevel && (
            <div>
              <dt>Reported water level</dt>
              <dd>{mission.waterLevel}</dd>
            </div>
          )}
          {mission.reportedUrgency && (
            <div>
              <dt>Urgency selected</dt>
              <dd>{mission.reportedUrgency}</dd>
            </div>
          )}
          {!!mission.extraHelp?.length && (
            <div>
              <dt>Additional help</dt>
              <dd>{mission.extraHelp.join(", ")}</dd>
            </div>
          )}
          {mission.description && (
            <div>
              <dt>Citizen message</dt>
              <dd>{mission.description}</dd>
            </div>
          )}
        </dl>
      </section>
      {status !== "approved" && status !== "completed" && <MissionShelter key={mission.reference} point={point} />}
      {status === "approved" && hasPoint && (
        <div className="volunteer-case-location-map">
          <GoogleBasemap
            items={[
              {
                id: mission.reference,
                kind: "case",
                title: mission.emergency,
                position: point!,
                summary: location?.address || "Rescue location",
                meta: "Citizen confirmed location",
                status: "Available",
                sample: false,
                caseStatus: "approved",
              },
            ]}
            onSelect={() => {}}
            center={point}
            zoom={15}
            mapLabel="Citizen confirmed rescue location"
          />
        </div>
      )}
      {status === "approved" ? (
        <>
          {!hasPoint && (
            <p className="volunteer-case-note" role="status">
              A map pin is unavailable for this case. Check the written location
              before accepting.
            </p>
          )}
          {hasPoint && <MissionDistance key={coordinates} pickup={point!} />}
          <div className="volunteer-case-actions">
            <button type="button" disabled={busy} onClick={decline}>
              Decline
            </button>
            <button
              type="button"
              className="volunteer-case-primary"
              disabled={busy}
              onClick={() => save()}
              aria-busy={busy}
            >
              {busy && <ActionSpinner />}
              {busy ? "Accepting…" : "Accept mission"}
            </button>
          </div>
        </>
      ) : (
        <>
          <section
            className="volunteer-case-progress"
            aria-label="Mission status"
          >
            <StatusTimeline
              events={[
                "Accepted",
                "On the way",
                "Assistance in progress",
                "Completed",
              ].map((label, index) => ({
                label,
                confirmed: index <= missionStages.indexOf(status),
              }))}
              formatTime={(value) => value}
            />
            {next && (
              <button
                type="button"
                className="volunteer-case-update"
                disabled={busy}
                onClick={() => save(next)}
                aria-busy={busy}
              >
                {busy && <ActionSpinner />}
                {busy ? "Updating…" : progress[next].action}
              </button>
            )}
          </section>
        </>
      )}
      {status !== "approved" && (
        <MissionResources
          reference={mission.reference}
          completed={status === "completed"}
          safetyContext={mission}
        />
      )}
      {status !== "approved" && (
        <RescueCommunication
          reference={mission.reference}
          completed={status === "completed"}
        />
      )}
      <small className="volunteer-mission-reference">
        Reference {mission.reference}
      </small>
    </>
  );
}

// Compatibility entry points preserve the caller's return-to context while
// moving every detail into the one Missions workspace.
// Handles Legacy Mission Redirect for this feature.
export function LegacyMissionRedirect({
  activity = false,
}: {
  activity?: boolean;
}) {
  const { id } = useParams();
  const location = useLocation();
  const query = new URLSearchParams();
  if (activity) query.set("tab", "active");
  if (id) query.set("case", id);
  return (
    <Navigate
      to={`/volunteer/missions${query.size ? `?${query}` : ""}`}
      replace
      state={location.state}
    />
  );
}

// Handles Live Missions for this feature.
export function LiveMissions({
  activity = false,
  embedded = false,
}: {
  activity?: boolean;
  embedded?: boolean;
}) {
  const { session } = useSession();
  return (
    <MissionWorkspace
      key={session?.uid || "guest"}
      uid={session?.uid}
      activity={activity}
      embedded={embedded}
    />
  );
}

const liveMissionSource = {
  uid: () => auth.currentUser?.uid,
  read: (reference: string | null, signal: AbortSignal) =>
    supabase
      .rpc("volunteer_sos_missions", { p_reference: reference })
      .abortSignal(signal),
  save: (reference: string, stage?: Progress) =>
    stage
      ? supabase.rpc("update_sos_mission_progress", {
          p_reference: reference,
          p_status: stage,
        })
      : supabase.rpc("accept_sos_mission", { p_reference: reference }),
};
export type MissionSource = {
  uid(): string | undefined;
  read(
    reference: string | null,
    signal: AbortSignal,
  ): PromiseLike<{ data: unknown; error: { code: string } | null }>;
  save(
    reference: string,
    stage?: Progress,
  ): PromiseLike<{ error: { code: string } | null }>;
};
// Handles Mission Workspace for this feature.
export function MissionWorkspace({
  uid,
  activity,
  embedded,
  source = liveMissionSource,
}: {
  uid?: string;
  activity: boolean;
  embedded: boolean;
  source?: MissionSource;
}) {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get("tab");
  const tab = embedded
    ? "available"
    : requestedTab === "active" || requestedTab === "completed"
      ? requestedTab
      : activity
        ? "active"
        : "available";
  const [embeddedSelection, setEmbeddedSelection] = useState<string>();
  const selected = embedded
    ? embeddedSelection
    : params.get("case") || undefined;
  // Handles choose Tab for this feature.
  function chooseTab(value: string) {
    const query = new URLSearchParams(params);
    query.set("tab", value);
    query.delete("case");
    setParams(query, { state: location.state });
    setError("");
  }
  // Handles select Case for this feature.
  function selectCase(reference?: string, nextTab?: string) {
    if (embedded) {
      setEmbeddedSelection(reference);
      return;
    }
    const query = new URLSearchParams(params);
    if (reference) query.set("case", reference);
    else query.delete("case");
    if (nextTab) query.set("tab", nextTab);
    setParams(query, { replace: true, state: location.state });
  }
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);
  const [missions, setMissions] = useState<Mission[]>();
  const [error, setError] = useState("");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState<string>();
  const [revision, setRevision] = useState(0);
  const [declined, setDeclined] = useState<string[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    // Handles load for this feature.
    async function load() {
      if (!uid || source.uid() !== uid)
        throw new Error("Sign in as a Volunteer to view missions.");
      const result = await source.read(null, controller.signal);
      if (controller.signal.aborted || source.uid() !== uid) return;
      if (result.error?.code === "42501") {
        setApprovalRequired(true);
        setMissions([]);
        return;
      }
      if (result.error || !Array.isArray(result.data))
        throw new Error("Missions could not be loaded. Refresh to try again.");
      setApprovalRequired(false);
      setMissions(result.data as Mission[]);
    }
    void load().catch((issue: unknown) => {
      if (!controller.signal.aborted) {
        setMissions([]);
        setError(
          issue instanceof Error
            ? issue.message
            : "Missions could not be loaded.",
        );
      }
    });
    return () => controller.abort();
  }, [uid, revision, source]);

  // A detail link can refer to an owned mission outside the newest 100 rows.
  // Never use the capped list as proof that the selected mission is unavailable.
  const [detail, setDetail] = useState<{
    reference: string;
    revision: number;
    mission?: Mission;
    error?: string;
  }>();
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    // Handles load Selected for this feature.
    async function loadSelected() {
      if (!uid || source.uid() !== uid)
        throw new Error("Sign in as a Volunteer to view this mission.");
      const result = await source.read(selected!, controller.signal);
      if (controller.signal.aborted || source.uid() !== uid) return;
      if (result.error?.code === "42501") {
        setDetail({
          reference: selected!,
          revision,
          error: "An approved Volunteer application is required.",
        });
        return;
      }
      if (result.error || !Array.isArray(result.data))
        throw new Error(
          "This mission could not be loaded. Refresh to try again.",
        );
      const rows = result.data as Mission[];
      // Fail closed if the targeted response is malformed or refers to another case.
      setDetail({
        reference: selected!,
        revision,
        mission:
          rows.length === 1 && rows[0].reference === selected
            ? rows[0]
            : undefined,
      });
    }
    void loadSelected().catch((issue: unknown) => {
      if (!controller.signal.aborted && source.uid() === uid) {
        setDetail({
          reference: selected,
          revision,
          error:
            issue instanceof Error
              ? issue.message
              : "This mission could not be loaded.",
        });
      }
    });
    return () => controller.abort();
  }, [uid, selected, revision, source]);

  // Handles save Mission for this feature.

  async function saveMission(reference: string, stage?: Progress) {
    const controller = lifetime.current;
    if (
      !uid ||
      source.uid() !== uid ||
      busy ||
      !controller ||
      controller.signal.aborted
    )
      return;
    // Handles current for this feature.
    const current = () => !controller.signal.aborted && source.uid() === uid;
    setBusy(true);
    setError("");
    try {
      const { error: issue } = await source.save(reference, stage);
      if (!current()) return;
      if (issue) {
        if (!stage && issue.code === "PT409") {
          setTaken(reference);
          return;
        }
        if (issue.code === "42501")
          throw new Error(
            stage
              ? "Only the assigned, approved Volunteer can update this mission."
              : "An approved Volunteer application is required.",
          );
        if (issue.code === "PT409")
          throw new Error(
            stage
              ? "The mission status has changed. Check the current status before trying again."
              : "This mission is no longer available.",
          );
        throw new Error(
          "The mission update could not be confirmed. Check the current status before trying again.",
        );
      }
      selectCase(reference, stage === "completed" ? "completed" : "active");
    } catch (issue) {
      if (current())
        setError(
          issue instanceof Error
            ? issue.message
            : "The mission update could not be confirmed.",
        );
    } finally {
      if (current()) {
        setBusy(false);
        setMissions(undefined);
        setRevision((value) => value + 1);
      }
    }
  }

  const shown = missions?.filter((mission) => {
    if (declined.includes(mission.reference)) return false;
    return tab === "available"
      ? mission.status === "approved"
      : tab === "completed"
        ? mission.status === "completed"
        : mission.status !== "approved" && mission.status !== "completed";
  });
  const currentDetail =
    detail && detail.reference === selected && detail.revision === revision
      ? detail
      : undefined;
  const selectedMission = approvalRequired ? undefined : currentDetail?.mission;
  // Keep consent active during a same-case progress refresh.
  const sharingMission =
    !approvalRequired &&
    !embedded &&
    uid &&
    detail?.reference === selected &&
    detail?.mission &&
    ["assigned", "en_route", "assistance_in_progress"].includes(
      detail.mission.status,
    )
      ? detail.mission
      : undefined;
  // Handles dismiss for this feature.
  function dismiss() {
    selectCase(undefined);
    setError("");
    setTaken(undefined);
  }
  // Handles decline for this feature.
  function decline(reference: string) {
    setDeclined((previous) => [...previous, reference]);
    dismiss();
  }
  // Handles content for this feature.
  const content = (
    <div className="volunteer-missions">
      <div className="volunteer-mission-toolbar">
        {!embedded && (
          <div
            className="track-filters"
            role="group"
            aria-label="Mission filters"
          >
            {(
              [
                ["available", "Waiting"],
                ["active", "Ongoing"],
                ["completed", "Completed"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={tab === value}
                onClick={() => chooseTab(value)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="rf-button"
          disabled={busy}
          onClick={() => {
            setError("");
            setMissions(undefined);
            setRevision((value) => value + 1);
          }}
        >
          Refresh missions
        </button>
      </div>
      {error && !selected && <p role="alert">{error}</p>}
      {!shown && <LocationLoading>Loading missions…</LocationLoading>}
      {approvalRequired && (
        <p>
          An approved Volunteer application is required.{" "}
          <Link to="/volunteer/application-status">
            Check application status
          </Link>
        </p>
      )}
      {shown?.map((mission) => (
        <article
          className="volunteer-mission-card mission-summary"
          key={mission.reference}
        >
          <span className="mission-summary-icon" aria-hidden="true">
            <QuickAccessIcon
              name={mission.status === "approved" ? "sos" : "checklist"}
            />
          </span>
          <div className="mission-summary-copy">
            <header>
              <h2>{mission.emergency}</h2>
              <span
                className="volunteer-mission-status"
                data-status={mission.status}
              >
                {missionStatus(mission)}
              </span>
            </header>
            <p>
              {mission.people} {mission.people === 1 ? "person" : "people"}{" "}
              reported
            </p>
            <button
              type="button"
              className="volunteer-case-open"
              onClick={() => selectCase(mission.reference)}
            >
              Open mission
              <span className="notification-sr"> for {mission.emergency}</span>
            </button>
          </div>
        </article>
      ))}
      {selected && (
        <Dialog
          title={selectedMission?.emergency ?? "Mission details"}
          onClose={dismiss}
          fullScreen
        >
          <div className="volunteer-case-sheet">
            {taken === selected ? (
              <div className="volunteer-mission-card">
                <p role="alert">This mission is no longer available.</p>
                <button
                  type="button"
                  className="volunteer-case-primary"
                  onClick={() => {
                    setTaken(undefined);
                    setError("");
                    selectCase(undefined, "available");
                  }}
                >
                  Back to available cases
                </button>
              </div>
            ) : (
              <>
                {error && <p role="alert">{error}</p>}
                {currentDetail?.error && (
                  <p role="alert">{currentDetail.error}</p>
                )}
                {selectedMission ? (
                  <MissionDetails
                    mission={selectedMission}
                    busy={busy}
                    save={(stage) => void saveMission(selected, stage)}
                    decline={() => decline(selected)}
                    liveRouting={source === liveMissionSource}
                    sharing={
                      sharingMission &&
                      uid && (
                        <ShareRescueLocation
                          key={sharingMission.reference}
                          reference={sharingMission.reference}
                          participant="volunteer"
                          uid={uid}
                        />
                      )
                    }
                  />
                ) : !currentDetail && !approvalRequired ? (
                  <LocationLoading>Loading mission…</LocationLoading>
                ) : (
                  <p>This mission is no longer available.</p>
                )}
              </>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
  if (embedded) return content;
  return (
    <MobilePage title="Missions" large back="/volunteer/home" backLabel="Home">
      {content}
    </MobilePage>
  );
}

// UI component for Operations Dashboard.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { PriorityBadge, type Priority } from "../features/ai/PriorityReview";
import { formatAdminDateTime } from "./adminDateTime";
import { StationGauge } from "../../../user-web/src/components/maps/StationGauge";
import { loadSelangorWaterLevels } from "../../../user-web/src/components/maps/selangorWaterLevels";
import type { CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";
import "./OperationsDashboard.css";

export type DashboardCase = {
  reference: string;
  received_at: string;
  assigned_at: string | null;
  status: string;
  priority_level?: Priority | null;
  original: {
    emergency: string;
    people: number | "";
    location: { address: string };
  };
};
const order = { high: 0, unassessed: 1, medium: 2, low: 3 };
// Handles Operations Dashboard for this feature.
export function OperationsDashboard({
  rows,
  revision,
  sampleStations,
  demo = false,
}: {
  rows: DashboardCase[];
  revision: number;
  sampleStations?: CitizenMapRecord[];
  demo?: boolean;
}) {
  const [stations, setStations] = useState<CitizenMapRecord[] | null>();
  useEffect(() => {
    if (sampleStations) return;
    const controller = new AbortController();
    loadSelangorWaterLevels(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted)
          setStations(result.riverUnavailable ? null : result.records);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStations(null);
      });
    return () => controller.abort();
  }, [revision, sampleStations]);
  const pending = rows
    .filter((r) => r.status === "under_review")
    .sort(
      (a, b) =>
        order[a.priority_level ?? "unassessed"] -
          order[b.priority_level ?? "unassessed"] ||
        a.received_at.localeCompare(b.received_at),
    );
  const available = sampleStations ?? stations;
  const fresh = available?.filter(
    (r) =>
      r.waterLevel &&
      r.waterLevel.condition !== "unknown" &&
      Date.now() - Date.parse(r.waterLevel.observedAt ?? "") < 1800000,
  );
  const elevated = fresh
    ?.filter((r) => ["warning", "danger"].includes(r.waterLevel!.condition))
    .sort(
      (a, b) =>
        Number(b.waterLevel!.condition === "danger") -
        Number(a.waterLevel!.condition === "danger"),
    );
  const events = rows
    .flatMap((r) => [
      {
        at: r.received_at,
        action: "SOS received",
        reference: r.reference,
        title: r.original.emergency,
      },
      ...(r.assigned_at
        ? [
            {
              at: r.assigned_at,
              action: "Volunteer assigned",
              reference: r.reference,
              title: r.original.emergency,
            },
          ]
        : []),
    ])
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 8);
  const metrics = [
    ["Awaiting review", pending.length],
    [
      "High-priority SOS",
      pending.filter((r) => r.priority_level === "high").length,
    ],
    [
      "Ongoing missions",
      rows.filter((r) =>
        ["assigned", "en_route", "assistance_in_progress"].includes(r.status),
      ).length,
    ],
    ["Stations at warning or danger", fresh?.length ? elevated!.length : "—"],
  ];
  return (
    <div className="ops-board">
      <p className="ops-caption">
        {demo
          ? "Simulated cases and stations"
          : `Counts cover the latest ${rows.length} SOS requests.`}
      </p>
      <div className="ops-metrics">
        {metrics.map(([name, value], i) => (
          <div key={name}>
            {!demo && i < 3 ? (
              <Link to={i === 2 ? "/missions" : "/sos"}>
                <span>{name}</span>
                <strong>{value}</strong>
              </Link>
            ) : (
              <>
                <span>{name}</span>
                <strong>{value}</strong>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="ops-columns">
        <section>
          <header>
            <h2>Rescue queue</h2>
            {!demo && <Link to="/sos">View queue ›</Link>}
          </header>
          {pending.slice(0, 6).map((r) => (
            <div key={r.reference} className="ops-case">
              <div>
                {demo ? (
                  <strong>{r.original.emergency}</strong>
                ) : (
                  <Link to={"/sos/" + r.reference}>{r.original.emergency}</Link>
                )}
                <small>
                  {r.original.location.address} ·{" "}
                  {r.original.people || "Unknown"} people
                </small>
              </div>
              <PriorityBadge level={r.priority_level} />
            </div>
          ))}
          {!pending.length && <p>No pending requests in this view.</p>}
        </section>
        <section>
          <header>
            <h2>Stations needing attention</h2>
          </header>
          {elevated?.slice(0, 5).map((r) => {
            const w = r.waterLevel!;
            return (
              <div
                className="ops-station"
                key={r.id}
                data-condition={w.condition}
              >
                <div>
                  <strong>{r.title}</strong>
                  <span>{w.condition}</span>
                </div>
                <b>{w.levelM?.toFixed(2)} m</b>
                <StationGauge reading={w} />
                <small>
                  Warning {w.thresholds?.warningM.toFixed(2)} m · Danger{" "}
                  {w.thresholds?.dangerM.toFixed(2)} m
                </small>
                <small>JPS · {formatAdminDateTime(w.observedAt!)}</small>
              </div>
            );
          })}
          {!elevated?.length && (
            <p>
              {available === undefined
                ? "Loading station readings…"
                : available === null
                  ? "Station readings unavailable."
                  : fresh?.length
                    ? "No recent classified readings at Warning or Danger."
                    : "No recent classified JPS readings."}
            </p>
          )}
        </section>
      </div>
      <section>
        <header>
          <h2>Event log</h2>
          <small>Latest rescue activity · MYT</small>
        </header>
        {events.map((e) => (
          <div className="ops-event" key={e.reference + e.action}>
            <time dateTime={e.at}>{formatAdminDateTime(e.at)}</time>
            <div>
              <strong>{e.action}</strong>
              <span> · {e.title}</span>
            </div>
          </div>
        ))}
        {!events.length && <p>No recorded activity in this view.</p>}
      </section>
      {!demo && (
        <Link className="ops-completed" to="/missions">
          Completed missions ·{" "}
          <strong>{rows.filter((r) => r.status === "completed").length}</strong>
        </Link>
      )}
    </div>
  );
}

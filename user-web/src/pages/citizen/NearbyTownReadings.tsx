// UI component for Nearby Town Readings.
import { useEffect, useId, useState } from "react";
import { ChevronRight, CloudRain, TriangleAlert, Waves } from "lucide-react";
import { Link, useLocation } from "react-router";
import type { CitizenMapRecord } from "../../components/maps/citizenMapData";
import { mapDestination, navigationOrigin } from "../../app/navigation";
import type { HomeArea } from "./homeAreas";
import {
  manualWeatherEvent,
  manualWeatherSnapshot,
  refreshManualWeather,
} from "./manualWeatherRefresh";
import {
  lastKnownTownReadings,
  nearbyTownReadings,
  preferredTownObservation,
  type NearbyTownReading,
} from "./nearbyStationReadings";
import { UpdatedAt } from "../../components/data/UpdatedAt";
import { notificationTime } from "./notificationData";
import { loadOfficialWarningCache } from "./officialWeatherWarnings";
import { nearbyWeatherWarnings } from "./nearbyWeatherWarnings";
import "./NearbyTownReadings.css";
import { selectLocalAreaReadings } from "./localAreaReadings";
import { monitoringUpdatedEvent } from "../../components/data/monitoringRefresh";

// Handles retain Observations for this feature.

function retainObservations(
  records: CitizenMapRecord[],
  previous: CitizenMapRecord[] = [],
) {
  const saved = new Map(previous.map((record) => [record.id, record]));
  // Handles valid for this feature.
  const valid = (record: CitizenMapRecord) =>
    record.waterLevel?.levelM != null || record.rainfall?.oneHourMm != null;
  return records.map((record) =>
    valid(record)
      ? record
      : saved.get(record.id) && valid(saved.get(record.id)!)
        ? saved.get(record.id)!
        : record,
  );
}
type Result = {
  area: HomeArea;
  records: CitizenMapRecord[];
  warnings: unknown;
  riverUnavailable: boolean;
  rainfallUnavailable: boolean;
  checkedAt: number;
};
export type TownObservations = {
  area: HomeArea;
  rainfall?: NearbyTownReading;
  river?: NearbyTownReading;
  now: number;
};
type TownReadingsProps = { area: HomeArea };
// Handles Nearby Town Readings for this feature.
export function NearbyTownReadings(props: TownReadingsProps) {
  return <TownReadings key={props.area} {...props} />;
}
// Handles use Town Data for this feature.
function useTownData(area: HomeArea, enabled: boolean, withWarnings: boolean) {
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    // Handles reload for this feature.
    const reload = () => setAttempt((value) => value + 1);
    window.addEventListener(monitoringUpdatedEvent, reload);
    return () => window.removeEventListener(monitoringUpdatedEvent, reload);
  }, []);
  const [manual, setManual] = useState(manualWeatherSnapshot);
  const [busy, setBusy] = useState(false);
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    // Handles update for this feature.
    const update = () => {
      setManual(manualWeatherSnapshot());
      setClock(Date.now());
    };
    window.addEventListener(manualWeatherEvent, update);
    return () => window.removeEventListener(manualWeatherEvent, update);
  }, []);
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let loading = false;
    // Handles load for this feature.
    async function load() {
      if (loading || controller.signal.aborted) return;
      loading = true;
      setBusy(true);
      try {
        const [water, rain, warnings] = await Promise.allSettled([
          import("../../components/maps/selangorWaterLevels").then((module) =>
            module.loadSelangorWaterLevels(controller.signal),
          ),
          import("../../components/maps/jpsRainfall").then((module) =>
            module.loadJpsRainfall(controller.signal),
          ),
          withWarnings
            ? loadOfficialWarningCache(controller.signal)
            : Promise.resolve(null),
        ]);
        if (!controller.signal.aborted) {
          setResult((saved) => {
            const previous = saved?.area === area ? saved : undefined;
            const rivers =
              water.status === "fulfilled" && !water.value.riverUnavailable
                ? water.value.records
                : (previous?.records.filter(
                    (record) => record.kind === "station",
                  ) ?? []);
            const rainfall =
              rain.status === "fulfilled" && !rain.value.rainfallUnavailable
                ? rain.value.records
                : (previous?.records.filter(
                    (record) => record.kind === "rainfall",
                  ) ?? []);
            return {
              area,
              records: retainObservations(
                [...rivers, ...rainfall],
                previous?.records,
              ),
              warnings:
                warnings.status === "fulfilled"
                  ? (warnings.value ?? previous?.warnings)
                  : previous?.warnings,
              riverUnavailable:
                water.status !== "fulfilled" || !!water.value.riverUnavailable,
              rainfallUnavailable:
                rain.status !== "fulfilled" || !!rain.value.rainfallUnavailable,
              checkedAt: Date.now(),
            };
          });
          setClock(Date.now());
        }
      } finally {
        loading = false;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void load();
    // Handles resume for this feature.
    const resume = () => {
      setClock(Date.now());
      if (!document.hidden) void load();
    };
    const interval = window.setInterval(resume, 60000);
    document.addEventListener("visibilitychange", resume);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [area, attempt, enabled, withWarnings]);
  const current = result?.area === area ? result : undefined;
  useEffect(() => {
    if (!current) return;
    const now = Date.now();
    const boundaries = current.records.flatMap((record) => {
      const observedAt =
        record.waterLevel?.observedAt ?? record.rainfall?.observedAt;
      const expiry = observedAt ? Date.parse(observedAt) + 30 * 60000 : NaN;
      return Number.isFinite(expiry) && expiry > now ? [expiry] : [];
    });
    const weather = nearbyWeatherWarnings(
      manual.payload ?? current.warnings,
      area,
      now,
    );
    boundaries.push(
      ...weather.entries
        .map((item) => Date.parse(item.validTo))
        .filter((value) => value > now),
    );
    if (weather.fetchedAt && Date.parse(weather.fetchedAt) + 30 * 60000 > now)
      boundaries.push(Date.parse(weather.fetchedAt) + 30 * 60000);
    if (!boundaries.length) return;
    const timer = window.setTimeout(
      () => setClock(Date.now()),
      Math.max(1, Math.min(...boundaries) - now),
    );
    return () => window.clearTimeout(timer);
  }, [current, clock, area, manual.payload]);
  return { current, clock, manual, busy, setAttempt };
}

// Handles use Town Observations for this feature.
export function useTownObservations(
  area: HomeArea,
  enabled: boolean,
): TownObservations | undefined {
  const { current, clock } = useTownData(area, enabled, false);
  if (!enabled || !current) return undefined;
  const local = selectLocalAreaReadings(current.records, area, clock, true);
  if (local.reviewed) return { area, now: clock, rainfall: local.rainfall, river: local.river };
  const readings = lastKnownTownReadings(current.records, area, clock);
  // Handles nearest for this feature.
  function nearest(kind: "rainfall" | "station") {
    return preferredTownObservation(readings, kind, area, clock);
  }
  return {
    area,
    now: clock,
    rainfall: nearest("rainfall"),
    river: nearest("station"),
  };
}

// Handles Town Readings for this feature.

function TownReadings({ area }: TownReadingsProps) {
  const { current, clock, manual, busy, setAttempt } = useTownData(
    area,
    true,
    true,
  );
  const [expandedFor, setExpandedFor] = useState<HomeArea>();
  const [previousOpen, setPreviousOpen] = useState(false);
  const [previousAll, setPreviousAll] = useState(false);
  const listId = useId(),
    previousId = useId();
  const location = useLocation();
  const volunteer = location.pathname.startsWith("/volunteer/");
  const cachedWeather = nearbyWeatherWarnings(current?.warnings, area, clock);
  const manualWeather = nearbyWeatherWarnings(manual.payload, area, clock);
  const warningPayload =
    manualWeather.fetchedAt &&
    (!cachedWeather.fetchedAt ||
      Date.parse(manualWeather.fetchedAt) >=
        Date.parse(cachedWeather.fetchedAt))
      ? manual.payload
      : current?.warnings;
  const nearby = nearbyTownReadings(current?.records ?? [], area, clock);
  const weather = nearbyWeatherWarnings(warningPayload, area, clock);
  const previous = lastKnownTownReadings(
    current?.records ?? [],
    area,
    clock,
  ).filter((item) => clock - Date.parse(item.observedAt) >= 30 * 60000);
  const combined = [
    ...weather.entries.map((item) => ({ kind: "weather" as const, item })),
    ...nearby.entries.map((item) => ({ kind: "station" as const, item })),
  ].sort((a, b) =>
    a.kind !== b.kind
      ? a.kind === "weather"
        ? -1
        : 1
      : a.item.distanceKm - b.item.distanceKm,
  );
  const expanded = expandedFor === area;
  const entries = expanded ? combined : combined.slice(0, 3);
  // Handles station Row for this feature.
  function stationRow(item: NearbyTownReading) {
    return (
      <Link
        state={navigationOrigin(location)}
        className="home-nearby-row"
        key={item.record.id}
        to={`${volunteer ? "/volunteer" : ""}${mapDestination(area, item.record.kind, item.record.id)}`}
      >
        <span className="home-row-icon">
          {item.record.kind === "station" ? (
            <Waves size={21} aria-hidden="true" />
          ) : (
            <CloudRain size={21} aria-hidden="true" />
          )}
        </span>
        <span className="home-row-copy">
          <strong>{item.label}</strong>
          <span>{item.record.title}</span>
          <small>
            {item.value} · {item.distanceKm.toFixed(1)} km
          </small>
          <UpdatedAt value={item.observedAt} />
        </span>
        <ChevronRight size={17} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <div className="nearby-updates" aria-label="Nearby updates">
      <button
        type="button"
        className="nearby-refresh"
        disabled={busy || manual.busy}
        onClick={() => {
          setAttempt((value) => value + 1);
          void refreshManualWeather();
        }}
      >
        {busy || manual.busy ? "Refreshing…" : "Refresh latest"}
      </button>
      {manual.error && <p role="status">{manual.error}</p>}
      <p className="home-observation-note">
        Within 30 km of {area} town centre · Official weather warnings and
        station observations. Warning distances use the nearest covered town
        centre, not a warning boundary.
      </p>
      <div className="home-nearby-group" id={listId}>
        {!current ? (
          <p className="home-empty-row" role="status">
            Checking nearby station readings…
          </p>
        ) : (
          <>
            {(current.riverUnavailable || current.rainfallUnavailable) && (
              <p className="home-empty-row" role="status">
                {current.riverUnavailable && current.rainfallUnavailable
                  ? "Water-level and rainfall data are unavailable."
                  : current.riverUnavailable
                    ? "Water-level data is unavailable."
                    : "Rainfall data is unavailable."}
              </p>
            )}
            {weather.status !== "ready" && (
              <p className="home-empty-row" role="status">
                {weather.status === "stale"
                  ? "Official weather warning check is out of date; old warnings are excluded."
                  : "Official weather warning check is unavailable."}
              </p>
            )}
            {entries.map((entry) =>
              entry.kind === "weather" ? (
                <Link
                  state={navigationOrigin(location)}
                  className="home-nearby-row"
                  key={entry.item.id}
                  to={`${volunteer ? "/volunteer" : ""}/alerts?area=${encodeURIComponent(entry.item.nearestTown)}`}
                >
                  <span className="home-row-icon">
                    <TriangleAlert size={21} aria-hidden="true" />
                  </span>
                  <span className="home-row-copy">
                    <strong>
                      Official weather warning · {entry.item.district}
                    </strong>
                    <span>{entry.item.title}</span>
                    <small>
                      Nearest covered town: {entry.item.nearestTown} ·{" "}
                      {entry.item.distanceKm.toFixed(1)} km
                    </small>
                    <small>
                      MET Malaysia · Valid until{" "}
                      {notificationTime(entry.item.validTo)}
                    </small>
                  </span>
                  <ChevronRight size={17} aria-hidden="true" />
                </Link>
              ) : (
                stationRow(entry.item)
              ),
            )}
            {!combined.length &&
              !(current.riverUnavailable && current.rainfallUnavailable) && (
                <p className="home-empty-row" role="status">
                  {nearby.freshReadings
                    ? "No elevated water levels or measured rain in the fresh nearby readings."
                    : "No fresh station readings available within 30 km."}
                </p>
              )}
            {!combined.length && weather.status === "ready" && (
              <p className="home-empty-row">
                No matching official weather warnings in the latest nearby
                check.
              </p>
            )}
          </>
        )}
      </div>
      {combined.length > 3 && (
        <button
          type="button"
          className="nearby-view-all"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpandedFor(expanded ? undefined : area)}
        >
          {expanded ? "Show priority three" : `View all (${combined.length})`}
        </button>
      )}
      {!!previous.length && (
        <section
          className="nearby-previous"
          aria-label="Previous station readings"
        >
          <button
            type="button"
            className="nearby-previous-toggle"
            aria-expanded={previousOpen}
            aria-controls={previousId}
            onClick={() => setPreviousOpen((value) => !value)}
          >
            Previous readings ({previous.length})
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <div id={previousId} hidden={!previousOpen}>
            {previousOpen && (
              <>
                <p className="home-observation-note">
                  Dated observations only; these do not confirm current
                  conditions.
                </p>
                <div className="home-nearby-group">
                  {(previousAll ? previous : previous.slice(0, 3)).map(
                    stationRow,
                  )}
                </div>
                {previous.length > 3 && (
                  <button
                    type="button"
                    className="nearby-view-all"
                    aria-expanded={previousAll}
                    onClick={() => setPreviousAll((value) => !value)}
                  >
                    {previousAll
                      ? "Show three previous readings"
                      : `View all previous readings (${previous.length})`}
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}
      {current && <UpdatedAt value={current.checkedAt} />}
    </div>
  );
}

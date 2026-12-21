// UI component for Admin Alerts.
import { useEffect, useState } from "react";
import "./AdminSupport.css";
import { UpdatedAt } from "../../../user-web/src/components/data/UpdatedAt";
import {
  selangorDistricts,
  warningAreas,
} from "../../../supabase/functions/weather-refresh/petaling-warnings";
import {
  loadOfficialWarningCache,
  selectOfficialWeatherWarnings,
  officialWarningFreshMs,
} from "../../../user-web/src/pages/citizen/officialWeatherWarnings";
import {
  homeAreas,
  type HomeArea,
} from "../../../user-web/src/pages/citizen/homeAreas";
import { loadLocationForecast } from "../../../user-web/src/pages/citizen/openMeteoForecast";
import { formatAdminDateTime } from "./adminDateTime";
import { AppNotificationFeed } from "../../../user-web/src/features/shared-notifications/AppNotificationViews";
import { CitizenPushSettings } from "../../../user-web/src/pages/common/CitizenPushSettings";
import { useOutletContext } from "react-router";

// Handles towns for this feature.

const towns = (Object.keys(homeAreas) as HomeArea[]).sort((a, b) =>
  a.localeCompare(b),
);
const warningDistricts = [...selangorDistricts, "Kuala Lumpur"];
// Handles warning District for this feature.
const warningDistrict = (area: HomeArea) =>
  area === "Kuala Lumpur" ? "Kuala Lumpur" : homeAreas[area].district;
const representatives = warningDistricts.flatMap((district) =>
  towns.filter((area) => warningDistrict(area) === district).slice(0, 1),
);

// Handles Admin Alerts for this feature.
export function AdminAlerts() {
  const uid = useOutletContext<string | undefined>();
  const [snapshot, setSnapshot] = useState<unknown>();
  const [clock, setClock] = useState(Date.now);
  const [revision, setRevision] = useState(0);
  const [district, setDistrict] = useState("");
  const [town, setTown] = useState<HomeArea>("Subang Jaya");

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    // Handles refresh for this feature.
    async function refresh() {
      if (
        loading ||
        controller.signal.aborted ||
        document.visibilityState === "hidden"
      )
        return;
      loading = true;
      try {
        const value = await loadOfficialWarningCache(controller.signal);
        if (!controller.signal.aborted) {
          setSnapshot(value);
          setClock(Date.now());
        }
      } catch {
        if (!controller.signal.aborted) {
          setSnapshot(null);
          setClock(Date.now());
        }
      } finally {
        loading = false;
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      setClock(Date.now());
      void refresh();
    };
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 60_000);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [revision]);

  const areas = district
    ? representatives.filter((area) => warningDistrict(area) === district)
    : representatives;
  const feeds = areas.map((area) =>
    selectOfficialWeatherWarnings(snapshot, area, clock),
  );
  const stale = feeds.some((feed) => feed.status === "stale");
  const unavailable =
    !feeds.length || feeds.some((feed) => feed.status === "unavailable");
  const checkedAt = feeds.find((feed) => feed.fetchedAt)?.fetchedAt;
  const visible =
    stale || unavailable
      ? []
      : [
          ...new Map(
            feeds
              .flatMap((feed) => feed.entries)
              .map((entry) => [entry.id, entry]),
          ).values(),
        ];
  const matchingTowns = district
    ? towns.filter((area) => warningDistrict(area) === district)
    : towns;

  // Expiry and cache freshness must change even if a subsequent read never resolves.
  useEffect(() => {
    const now = Date.now();
    const entries = representatives.flatMap(
      (area) => selectOfficialWeatherWarnings(snapshot, area, now).entries,
    );
    const fetchedAt = representatives
      .map(
        (area) => selectOfficialWeatherWarnings(snapshot, area, now).fetchedAt,
      )
      .find(Boolean);
    const boundaries = [
      now + 60_000,
      ...(fetchedAt ? [Date.parse(fetchedAt) + officialWarningFreshMs] : []),
      ...entries.flatMap((entry) => [
        Date.parse(entry.validFrom),
        Date.parse(entry.validTo),
      ]),
    ].filter((value) => value > now);
    const timer = window.setTimeout(
      () => setClock(Date.now()),
      Math.max(1, Math.min(...boundaries) - now),
    );
    return () => window.clearTimeout(timer);
  }, [snapshot, clock]);

  // Handles select District for this feature.

  function selectDistrict(value: string) {
    setDistrict(value);
    if (value && warningDistrict(town) !== value) {
      const firstTown = towns.find((area) => warningDistrict(area) === value);
      if (firstTown) setTown(firstTown);
    }
  }

  return (
    <section className="admin-page admin-support-page admin-alerts-page">
      <header className="admin-page-heading">
        <h1>Weather &amp; Alerts</h1>
        <button
          onClick={() => {
            setSnapshot(undefined);
            setRevision((value) => value + 1);
          }}
        >
          Refresh
        </button>
      </header>
      <div className="admin-content admin-weather">
        <div className="admin-weather-filters">
          <label className="admin-field">
            Warning district
            <select
              value={district}
              onChange={(event) => selectDistrict(event.target.value)}
            >
              <option value="">All Selangor districts and Kuala Lumpur</option>
              {warningDistricts.map((area) => (
                <option key={area} value={area}>
                  {area === "Kuala Lumpur"
                    ? "Kuala Lumpur (Federal Territory)"
                    : area}
                </option>
              ))}
            </select>
          </label>
          <label className="admin-field">
            Forecast town
            <select
              value={town}
              onChange={(event) => setTown(event.target.value as HomeArea)}
            >
              {matchingTowns.map((area) => (
                <option key={area}>{area}</option>
              ))}
            </select>
          </label>
        </div>
        <section
          className="admin-weather-panel"
          aria-labelledby="admin-warnings"
        >
          <h2 id="admin-warnings">Official weather warnings</h2>
          <UpdatedAt value={checkedAt} />
          {stale && (
            <p className="admin-weather-stale" role="status">
              The last successful warning check is stale.
            </p>
          )}
          {snapshot === undefined ? (
            <p role="status">Loading warnings…</p>
          ) : unavailable ? (
            <p role="status">Warning feed unavailable.</p>
          ) : !visible.length ? (
            <p role="status">
              {stale
                ? "Warning information is stale. Check MET Malaysia for current information."
                : "No active warnings in the latest check."}
            </p>
          ) : (
            <ul className="admin-warning-list">
              {visible.map((warning) => (
                <li key={warning.id}>
                  <h3>{warning.title}</h3>
                  <p className="admin-weather-source">
                    {warningAreas(warning.detail).join(", ")}
                  </p>
                  <details>
                    <summary>Original bulletin</summary>
                    <p>{warning.detail}</p>
                  </details>
                  <p className="admin-weather-source">
                    Issued {formatAdminDateTime(warning.issuedAt)} MYT · Valid{" "}
                    {formatAdminDateTime(warning.validFrom)} to{" "}
                    {formatAdminDateTime(warning.validTo)} MYT
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <TownForecast key={town + ":" + revision} town={town} />
        <section className="admin-weather-panel">
          <h2>River and flood observations</h2>
          <p>
            <a
              href="https://publicinfobanjir.water.gov.my/"
              target="_blank"
              rel="noreferrer"
            >
              Open JPS Public InfoBanjir ↗
            </a>
          </p>
          <p className="admin-weather-source">
            Check JPS directly for current river levels and flood warnings.
          </p>
        </section>
        <section
          className="admin-weather-panel admin-notification-settings"
          aria-label="Browser notifications"
        >
          <h2>Browser notifications</h2>
          <CitizenPushSettings uid={uid} role="admin" />
        </section>
        <AppNotificationFeed role="admin" includeMonitoring />
      </div>
    </section>
  );
}

// Handles Town Forecast for this feature.

function TownForecast({ town }: { town: HomeArea }) {
  const [forecast, setForecast] = useState<Awaited<
    ReturnType<typeof loadLocationForecast>
  > | null>();
  useEffect(() => {
    const controller = new AbortController();
    void loadLocationForecast(town, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setForecast(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setForecast(null);
      });
    return () => controller.abort();
  }, [town]);

  return (
    <section className="admin-weather-panel" aria-labelledby="admin-forecast">
      <h2 id="admin-forecast">Hourly forecast · {town}</h2>
      <UpdatedAt value={forecast?.fetchedAt} forecastCredit />
      {forecast ? (
        <>
          {forecast.stale && (
            <p className="admin-weather-stale" role="status">
              Showing the last available forecast. It may be stale.
            </p>
          )}
          <div
            className="admin-forecast-hours"
            tabIndex={0}
            role="region"
            aria-label="Scrollable hourly forecast"
          >
            <ul>
              {forecast.hours.map((hour) => (
                <li key={hour.at}>
                  <time dateTime={hour.at}>{formatAdminDateTime(hour.at)}</time>
                  <strong>{Math.round(hour.temperature)}°C</strong>
                  <span>{hour.probability}% chance of rain</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <p role="status">
          {forecast === undefined
            ? "Loading forecast…"
            : "Forecast unavailable for this town."}
        </p>
      )}
    </section>
  );
}

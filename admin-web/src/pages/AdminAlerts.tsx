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

const towns = (Object.keys(homeAreas) as HomeArea[]).sort((a, b) =>
  a.localeCompare(b),
);
const warningDistricts = [...selangorDistricts, "Kuala Lumpur"];
const warningDistrict = (area: HomeArea) =>
  area === "Kuala Lumpur" ? "Kuala Lumpur" : homeAreas[area].district;
const districtForecasts = warningDistricts.flatMap((district) => {
  const town = towns.find((area) => warningDistrict(area) === district);
  return town ? [{ district, town }] : [];
});

export function AdminAlerts() {
  const [snapshot, setSnapshot] = useState<unknown>();
  const [clock, setClock] = useState(Date.now);
  const [revision, setRevision] = useState(0);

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

  const feeds = districtForecasts.map(({ town }) =>
    selectOfficialWeatherWarnings(snapshot, town, clock),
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
        ].sort(
          (left, right) =>
            Date.parse(right.issuedAt) - Date.parse(left.issuedAt),
        );
  // Expiry and cache freshness must change even if a subsequent read never resolves.
  useEffect(() => {
    const now = Date.now();
    const entries = districtForecasts.flatMap(
      ({ town }) => selectOfficialWeatherWarnings(snapshot, town, now).entries,
    );
    const fetchedAt = districtForecasts
      .map(
        ({ town }) => selectOfficialWeatherWarnings(snapshot, town, now).fetchedAt,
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

  return (
    <section className="admin-page admin-support-page admin-alerts-page">
      <header className="admin-page-heading">
        <h1>Data Source</h1>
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
        <section
          className="admin-weather-panel admin-warning-panel"
          aria-labelledby="admin-warnings"
        >
          <header className="admin-weather-panel-heading">
            <h2 id="admin-warnings">Official weather warnings</h2>
            <a
              href="https://www.met.gov.my/"
              target="_blank"
              rel="noreferrer"
            >
              MET Malaysia source ↗
            </a>
          </header>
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
                <li
                  key={warning.id}
                  data-warning-kind={
                    /continuous rain/i.test(warning.title)
                      ? "rain"
                      : "thunderstorm"
                  }
                >
                  <h3>{warning.title}</h3>
                  <div className="admin-warning-area-block">
                    <strong>Affected districts</strong>
                    <ul aria-label="Affected districts">
                      {warningAreas(warning.detail).map((area) => (
                        <li key={area}>{area}</li>
                      ))}
                    </ul>
                  </div>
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
        <section className="admin-weather-panel admin-forecast-panel">
          <header className="admin-weather-panel-heading">
            <div>
              <h2>Hourly forecast by district</h2>
              <p>
                Each district uses one listed town as a forecast point; weather
                can vary elsewhere in the district.
              </p>
            </div>
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
            >
              Open-Meteo source ↗
            </a>
          </header>
          <div className="admin-district-forecasts">
            {districtForecasts.map(({ district, town }) => (
              <DistrictForecast
                key={district}
                district={district}
                town={town}
                revision={revision}
              />
            ))}
          </div>
        </section>
        <section className="admin-weather-panel admin-source-panel">
          <h2>River and flood data</h2>
          <p>
            <a
              href="https://publicinfobanjir.water.gov.my/"
              target="_blank"
              rel="noreferrer"
            >
              JPS Public InfoBanjir source ↗
            </a>
          </p>
          <p className="admin-weather-source">
            Check JPS for current river levels and flood information.
          </p>
        </section>
      </div>
    </section>
  );
}

function DistrictForecast({
  district,
  town,
  revision,
}: {
  district: string;
  town: HomeArea;
  revision: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <details
      className="admin-forecast-district"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <span>{district}</span>
        <small>Forecast point: {town}</small>
      </summary>
      {open && <TownForecast key={`${town}:${revision}`} town={town} />}
    </details>
  );
}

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
    <div className="admin-forecast-content">
      <h3>Hourly forecast · {town}</h3>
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
    </div>
  );
}

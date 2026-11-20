import { useEffect, useState } from "react";
import { selangorDistricts, type SelangorWarning } from "../../../supabase/functions/weather-refresh/petaling-warnings";
import { supabase } from "../../../user-web/src/lib/supabase";
import { homeAreas, type HomeArea } from "../../../user-web/src/pages/citizen/homeAreas";
import { loadLocationForecast } from "../../../user-web/src/pages/citizen/openMeteoForecast";
import { formatAdminDateTime } from "./adminDateTime";

type WarningSnapshot = {
  warnings: SelangorWarning[];
  checkedAt: string;
  coverage: "Selangor" | "Petaling";
};
const towns = (Object.keys(homeAreas) as HomeArea[]).sort((a, b) => a.localeCompare(b));
const staleAfter = 30 * 60_000;

async function loadWarnings(signal: AbortSignal): Promise<WarningSnapshot | null> {
  const query = () => supabase.from("weather_forecasts");
  const result = await query().select("selangor_warnings,warnings_fetched_at")
    .eq("district_id", "Ds057").abortSignal(signal).maybeSingle();
  if (Array.isArray(result.data?.selangor_warnings) && result.data.warnings_fetched_at) {
    return { warnings: result.data.selangor_warnings, checkedAt: result.data.warnings_fetched_at, coverage: "Selangor" };
  }
  if (result.error && result.error.code !== "42703") return null;
  const legacy = await query().select("warnings,warnings_fetched_at")
    .eq("district_id", "Ds057").abortSignal(signal).maybeSingle();
  if (legacy.error || !Array.isArray(legacy.data?.warnings) || !legacy.data.warnings_fetched_at) return null;
  const warnings = legacy.data.warnings as Omit<SelangorWarning, "districts">[];
  return { warnings: warnings.map(warning => ({ ...warning, districts: ["Petaling"] })),
    checkedAt: legacy.data.warnings_fetched_at, coverage: "Petaling" };
}

export function AdminAlerts() {
  const [snapshot, setSnapshot] = useState<WarningSnapshot | null>();
  const [revision, setRevision] = useState(0);
  const [district, setDistrict] = useState("");
  const [town, setTown] = useState<HomeArea>("Subang Jaya");

  useEffect(() => {
    const controller = new AbortController();
    void loadWarnings(controller.signal).then(value => {
      if (!controller.signal.aborted) setSnapshot(value);
    }).catch(() => {
      if (!controller.signal.aborted) setSnapshot(null);
    });
    return () => controller.abort();
  }, [revision]);

  const now = Date.now();
  const stale = !!snapshot && now - Date.parse(snapshot.checkedAt) >= staleAfter;
  const covered = !!snapshot && (snapshot.coverage === "Selangor" || district === "Petaling");
  const active = snapshot?.warnings.filter(warning =>
    Date.parse(warning.issuedAt) <= now && Date.parse(warning.validFrom) <= now && now < Date.parse(warning.validTo)) ?? [];
  const visible = active.filter(warning => !district || warning.districts.length === 0 ||
    warning.districts.some(area => area === district));
  const matchingTowns = district ? towns.filter(area => homeAreas[area].district === district) : towns;

  function selectDistrict(value: string) {
    setDistrict(value);
    if (value && homeAreas[town].district !== value) {
      const firstTown = towns.find(area => homeAreas[area].district === value);
      if (firstTown) setTown(firstTown);
    }
  }

  return <section className="admin-page">
    <header className="admin-page-heading">
      <h1>Weather &amp; Alerts</h1>
      <button onClick={() => { setSnapshot(undefined); setRevision(value => value + 1); }}>Refresh</button>
    </header>
    <div className="admin-content admin-weather">
      <div className="admin-weather-filters">
        <label className="admin-field">Warning district
          <select value={district} onChange={event => selectDistrict(event.target.value)}>
            <option value="">All Selangor districts</option>
            {selangorDistricts.map(area => <option key={area}>{area}</option>)}
          </select>
        </label>
        <label className="admin-field">Forecast town
          <select value={town} onChange={event => setTown(event.target.value as HomeArea)}>
            {matchingTowns.map(area => <option key={area}>{area}</option>)}
          </select>
        </label>
      </div>
      <section className="admin-weather-panel" aria-labelledby="admin-warnings">
        <h2 id="admin-warnings">Official weather warnings</h2>
        <p className="admin-weather-source"><a href="https://developer.data.gov.my/realtime-api/weather">MET Malaysia via data.gov.my</a>
          {snapshot && <> · Checked {formatAdminDateTime(snapshot.checkedAt)} MYT</>}
        </p>
        {snapshot?.coverage === "Petaling" && <p>Cached coverage is limited to Petaling.</p>}
        {stale && <p className="admin-weather-stale" role="status">The last successful warning check is stale.</p>}
        {snapshot === undefined ? <p role="status">Loading warnings…</p> : !snapshot ? <p role="status">Warning feed unavailable.</p> :
          !visible.length ? <p role="status">{!covered ? "Warning coverage is unavailable for this selection." :
            stale ? "The stale cache has no active warnings. Check MET Malaysia for current information." :
              "No active warnings in the latest check."}</p> :
          <ul className="admin-warning-list">
            {visible.map(warning => <li key={JSON.stringify([warning.title, warning.detail, warning.issuedAt, warning.validFrom, warning.validTo])}>
              <h3>{warning.title}</h3>
              <p className="admin-weather-source">{warning.districts.join(", ") || "Selangor · Districts unspecified"}</p>
              <p>{warning.detail}</p>
              <p className="admin-weather-source">Issued {formatAdminDateTime(warning.issuedAt)} MYT · Valid {formatAdminDateTime(warning.validFrom)} to {formatAdminDateTime(warning.validTo)} MYT</p>
            </li>)}
          </ul>}
      </section>
      <TownForecast key={town + ":" + revision} town={town} />
      <section className="admin-weather-panel">
        <h2>River and flood observations</h2>
        <p><a href="https://publicinfobanjir.water.gov.my/" target="_blank" rel="noreferrer">Open JPS Public InfoBanjir ↗</a></p>
        <p className="admin-weather-source">Check JPS directly for current river levels and flood warnings.</p>
      </section>
    </div>
  </section>;
}

function TownForecast({ town }: { town: HomeArea }) {
  const [forecast, setForecast] = useState<Awaited<ReturnType<typeof loadLocationForecast>> | null>();
  useEffect(() => {
    const controller = new AbortController();
    void loadLocationForecast(town, controller.signal).then(data => {
      if (!controller.signal.aborted) setForecast(data);
    }).catch(() => {
      if (!controller.signal.aborted) setForecast(null);
    });
    return () => controller.abort();
  }, [town]);

  return <section className="admin-weather-panel" aria-labelledby="admin-forecast">
    <h2 id="admin-forecast">Hourly forecast · {town}</h2>
    <p className="admin-weather-source"><a href="https://open-meteo.com/">Open-Meteo</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
      {forecast && <> · Fetched {formatAdminDateTime(new Date(forecast.fetchedAt).toISOString())} MYT</>}
    </p>
    {forecast ? <>
      {forecast.stale && <p className="admin-weather-stale" role="status">Showing the last available forecast. It may be stale.</p>}
      <div className="admin-forecast-hours" tabIndex={0} role="region" aria-label="Scrollable hourly forecast">
        <ul>
          {forecast.hours.map(hour => <li key={hour.at}>
            <time dateTime={hour.at}>{formatAdminDateTime(hour.at)}</time>
            <strong>{Math.round(hour.temperature)}°C</strong>
            <span>{hour.probability}% chance of rain</span>
          </li>)}
        </ul>
      </div>
    </> : <p role="status">{forecast === undefined ? "Loading forecast…" : "Forecast unavailable for this town."}</p>}
  </section>;
}

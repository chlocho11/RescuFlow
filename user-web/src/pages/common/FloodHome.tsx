import { ArrowUpRight, ChevronRight, ClipboardList, CloudRain, House, Info, Bookmark, Map, MapPin, Megaphone, ShieldCheck, TriangleAlert, Waves } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { isHomeArea, mapDestination, navigationOrigin } from "../../app/navigation";
import { readFavouriteTowns } from "./favouriteTowns";
import { useSession } from "../../app/context";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { homeAreas, homeDataSource } from "../citizen/homeData";
import { useSelectedForecastArea } from "../citizen/selectedForecastArea";
import { useHomeRequest } from "../citizen/useHomeRequest";
import type { HomeDataSource, HomeSnapshot } from "../citizen/homeData";
import { LocationForecast } from "../citizen/LocationForecast";
import { OfficialWeatherWarnings } from '../citizen/OfficialWarningAlerts';
import { useOfficialWeatherWarnings } from '../citizen/useOfficialWeatherWarnings';
import { NearbyTownReadings, type TownObservations } from '../citizen/NearbyTownReadings';
import { weatherWarningConditions } from '../citizen/weatherWarningSummary';
import { UpdatedAt } from '../../components/data/UpdatedAt';

const noMarkers: [] = [];
const timeFormat = new Intl.DateTimeFormat("en-MY", {
  day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur",
});
function SourceTime({ value }: { value: string | null }) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? <>Time unavailable</> : <time dateTime={value}>{timeFormat.format(date)} MYT</time>;
}
type LoadState = { key: string; status: "ready"; data: HomeSnapshot } | { key: string; status: "error" };

export function FloodHome({ dataSource = homeDataSource, variant = "citizen", controls, primaryShortcut, beforeForecast, showLocationForecast = false }: { dataSource?: HomeDataSource; variant?: "citizen" | "volunteer"; controls?: ReactNode; primaryShortcut?: ReactNode; beforeForecast?: ReactNode; showLocationForecast?: boolean }) {
  const location = useLocation();
  const volunteer = variant === "volunteer";
  function awarenessPath(path: string) { return volunteer && /^\/(map|alerts|alarm|preparedness)(?:\/|\?|$)/.test(path) ? `/volunteer${path}` : path; }
  const { session } = useSession();
  const area = useSelectedForecastArea();
  const [observations, setObservations] = useState<TownObservations>();
  const observed = observations?.area === area ? observations : undefined;
  const uid = volunteer || session?.role === "volunteer" ? null : session?.uid || null;
  const ownedRequestEnabled = !volunteer && dataSource === homeDataSource && !!import.meta.env.VITE_SUPABASE_URL?.trim();
  const ownedRequest = useHomeRequest(ownedRequestEnabled ? uid ?? undefined : undefined);
  const key = JSON.stringify([area, uid]);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<LoadState | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void dataSource.load({ area, uid, signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setLoaded({ key, status: "ready", data });
    }).catch(() => {
      if (!controller.signal.aborted) setLoaded({ key, status: "error" });
    });
    return () => controller.abort();
  }, [area, uid, key, attempt, dataSource]);
  // Never show the previous area's or previous account's data while loading.
  const result = loaded?.key === key ? loaded : null;
  const awareness = result?.status === "ready" ? result.data.awareness : null;
  const advisory = awareness && awareness.status !== "unavailable" ? awareness.advisory : null;
  const rainfall = awareness && awareness.status !== "unavailable" ? awareness.rainfall : null;
  const request = ownedRequestEnabled ? ownedRequest : uid && result?.status === "ready" ? result.data.request : null;
  const requestLoading = ownedRequestEnabled ? request === null : !result;
  const content = result?.status === "ready" ? result.data.content : undefined;
  const warnings = content?.weatherWarnings;
  const liveWarnings = dataSource === homeDataSource && showLocationForecast;
  const favouriteTowns = readFavouriteTowns(uid ?? undefined);
  const [warningSelection, setWarningSelection] = useState("");
  const warningArea = favouriteTowns.find(town => town === warningSelection) ?? area;
  const official = useOfficialWeatherWarnings(liveWarnings ? warningArea : undefined);

  return <div className="home-page">
    <h1 className="home-page-title">Home</h1>
    {controls}
    {showLocationForecast && <section className="home-observed-panel" aria-label="Measured flood conditions">
      <header><MapPin size={16} aria-hidden="true" /><strong>{area}</strong></header>
      {(["river", "rainfall"] as const).map(kind => {
        const item = observed?.[kind];
        const Icon = kind === "rainfall" ? CloudRain : Waves;
        const stale = item && observed && observed.now - Date.parse(item.observedAt) >= 30 * 60000;
        return <Link className="home-measured-reading" key={kind} state={navigationOrigin(location)} to={awarenessPath(mapDestination(area, kind === "rainfall" ? "rainfall" : "station", item?.record.id))}>
          <div><h2><Icon size={18} aria-hidden="true" />{kind === "rainfall" ? "Measured rainfall" : "River level"}</h2>
            <strong className="home-hero-number">{item?.value.replace(/ (at station datum|in the last hour)$/, "") ?? "—"}</strong>
            <small>{item ? stale ? "Stale reading" : "Recent reading" : observed ? "Unavailable" : "Checking…"}</small>
            {item && <span className="citizen-map-sr">{item.value} · {item.record.title} · JPS · {item.observedAt}</span>}
          </div>
        </Link>;
      })}
    </section>}
    {beforeForecast}

    {liveWarnings ? <>
      {uid && <label className="home-warning-location">Warnings for<select value={favouriteTowns.includes(warningArea) && warningSelection === warningArea ? warningArea : ""} onChange={event => setWarningSelection(event.target.value)}>
        <option value="">Current location · {area}</option>
        <optgroup label="Favourite locations">{favouriteTowns.map(town => <option key={town} value={town}>{town}</option>)}</optgroup>
      </select></label>}
      <OfficialWeatherWarnings area={warningArea} feed={official.feed} onRetry={official.retry} />
    </> : warnings ? warnings.status === "ready" && warnings.entries.length > 0 ?
      <section className="home-advisory has-warning" aria-labelledby="home-advisory-title">
      <span className="home-advisory-icon"><TriangleAlert size={21} aria-hidden="true" /></span>
      <div>
        <h2 id="home-advisory-title">Weather warnings for {homeAreas[area].district}</h2>
          {warnings.entries.map((warning, index) => <div key={index}>
            <h3>{warning.title}</h3>
            <p>{weatherWarningConditions(warning.detail)}</p>
            <p>Issued <SourceTime value={warning.issuedAt} /> · Valid until <SourceTime value={warning.validTo} /></p>
          </div>)}
          <UpdatedAt value={warnings.fetchedAt} />
      </div>
    </section> : warnings.status !== "ready" &&
      <p className="home-observation-note">{warnings.status === "stale" ? "Weather warning feed is out of date." : "Weather warnings are unavailable for this location."}</p>
    : (!showLocationForecast || advisory || result?.status === "error") &&
    <section className={`home-advisory${advisory ? " has-warning" : ""}`} aria-labelledby="home-advisory-title" aria-busy={!result}>
      <span className="home-advisory-icon">{advisory ? <TriangleAlert size={21} /> : <Info size={21} />}</span>
      <div>
        <h2 id="home-advisory-title">{!result ? "Checking alerts…" : result.status === "error" ? "Alerts could not load" : advisory ? advisory.title : awareness?.status === "unavailable" ? "Current conditions are unavailable" : "No advisory in the latest update"}</h2>
        <p>{advisory ? advisory.detail : "Check official guidance and local conditions."}</p>
        {advisory ? <>
          <UpdatedAt value={advisory.observedAt} />
          <Link className="home-alert-button" to={awarenessPath(`/alerts/${encodeURIComponent(advisory.alertId)}`)} state={navigationOrigin(location)}>View alert <ChevronRight size={15} /></Link>
        </> : result?.status === "error" ? <button type="button" onClick={() => { setLoaded(null); setAttempt(value => value + 1); }}>Try again</button> : null}
      </div>
    </section>}

    {!showLocationForecast && <>
    <Link state={navigationOrigin(location)} className="home-river-observation" to={awarenessPath(mapDestination(area, "station", content?.river?.to?.startsWith("/alerts/") ? content.river.to.split("/").pop() : undefined))}>
      <Waves size={22} />
      <span><strong>River level</strong><small>{content?.river?.detail || "No current observation"}</small></span>
      <span className="home-river-reading">{content?.river && <><strong>{content.river.value}</strong><small>{content.river.timeLabel}</small></>}</span>
      <ChevronRight size={16} />
    </Link>
    {content?.river && <p className="home-observation-note">River level is measured from the station datum, not flood depth.</p>}

    </>}
    {(!volunteer || primaryShortcut) && <section className="home-quick-panel" aria-labelledby="home-quick-title">
      <h2 id="home-quick-title">Quick access</h2>
    <nav className="home-shortcuts" aria-label="Quick actions">
      {primaryShortcut || (request?.status === "ready" ? <Link state={navigationOrigin(location)} className="home-shortcut" to="/track"><span className="home-shortcut-icon"><ClipboardList size={23} /></span><strong>Track active SOS</strong></Link> : <Link state={navigationOrigin(location)} className="home-shortcut home-shortcut-rescue" to="/sos"><span className="home-shortcut-icon"><TriangleAlert size={23} /></span><strong>Request rescue</strong><ChevronRight size={16} /></Link>)}
      <Link state={navigationOrigin(location)} className="home-shortcut home-shortcut-alarm" to={awarenessPath("/alarm")}><span className="home-shortcut-icon"><Megaphone size={23} /></span><span className="home-shortcut-copy"><strong>Emergency alarm</strong><small>Sound on this device</small></span><ChevronRight size={16} /></Link>
      <Link state={navigationOrigin(location)} className="home-shortcut" to={awarenessPath(mapDestination(area, "shelter"))}><span className="home-shortcut-icon"><House size={23} /></span><span className="home-shortcut-copy"><strong>Shelters</strong>{" "}<small>{content?.shelters?.length ? `${content.shelters.length} locations` : "View map"}</small></span><ChevronRight size={16} /></Link>
      <Link className="home-shortcut" to={awarenessPath("/preparedness")} state={navigationOrigin(location)}><span className="home-shortcut-icon"><ShieldCheck size={23} /></span><span className="home-shortcut-copy"><strong>Preparedness guide</strong>{" "}<small>Before, during and after a flood</small></span><ChevronRight size={16} /></Link>
      {!volunteer && <Link className="home-shortcut" to={session ? "/settings#town-preferences" : "/access?returnTo=%2Fsettings%23town-preferences"} state={navigationOrigin(location)}><span className="home-shortcut-icon"><Bookmark size={23} aria-hidden="true" /></span><strong>Favourite places</strong></Link>}
      <Link className="home-shortcut" to={awarenessPath(mapDestination(area))} state={navigationOrigin(location)}><span className="home-shortcut-icon"><Map size={23} aria-hidden="true" /></span><strong>Map</strong></Link>
      {!volunteer && !session && <Link className="home-shortcut" to="/track" state={navigationOrigin(location)}><span className="home-shortcut-icon"><ClipboardList size={23} aria-hidden="true" /></span><span className="home-shortcut-copy"><strong>Already reported?</strong><small>Sign in to track your SOS</small></span><ChevronRight size={16} aria-hidden="true" /></Link>}
    </nav>
    </section>}
    {showLocationForecast ? <LocationForecast key={area} area={area} /> : <section className="home-rainfall-panel" aria-labelledby="home-rainfall-title" aria-busy={!result}>
      <h2 id="home-rainfall-title">Rainfall data &amp; forecast</h2>
      <div className="home-current-rain">
        <CloudRain size={36} aria-hidden="true" />
        <div>
          {rainfall?.alertId ? <Link state={navigationOrigin(location)} className="home-current-reading" to={awarenessPath(mapDestination(area, "rainfall", rainfall.alertId))}><strong>{rainfall.label}</strong><ChevronRight size={18} /></Link> : <strong>{rainfall ? rainfall.label : !result ? "Loading…" : "Rainfall unavailable"}</strong>}
          {rainfall && <span>{rainfall.detail}</span>}
        </div>
      </div>
      {content?.forecast ? <div className="home-forecast-strip" aria-label="Short forecast">
        {content.forecast.entries.map(entry => <div key={entry.time}>
          <span>{entry.time}</span><CloudRain size={25} aria-hidden="true" /><strong>{entry.condition}</strong>
        </div>)}
      </div> : <p className="home-forecast-empty">{!result ? "Loading forecast…" : "Forecast unavailable"}</p>}
      <div className="home-weather-source">
        {(rainfall || content?.forecast) && <UpdatedAt value={rainfall?.observedAt ?? rainfall?.fetchedAt ?? content?.forecast?.fetchedAt} />}
        {!rainfall && content?.forecast && <small>Forecast context</small>}
        {/sample|example/i.test(rainfall?.source ?? content?.forecast?.source ?? '') && <small>Example data · Not live</small>}
        {!rainfall && <small>{!result ? "Checking local observations" : "No current rainfall measurements"}</small>}
      </div>
    </section>}

    <>




    {!volunteer && <section className="home-map-section" aria-labelledby="home-map-title">
      <div className="home-section-heading"><h2 id="home-map-title">Flood map</h2><Link state={navigationOrigin(location)} to={awarenessPath(mapDestination(area))}>Open map <ArrowUpRight size={15} /></Link></div>
      <div className="home-map-preview" aria-label={`Map preview of ${area}`}>
        <GoogleBasemap items={noMarkers} onSelect={() => {}} zoom={12} center={homeAreas[area]} />
      </div>
      <div className="home-map-caption"><MapPin size={14} /><span>{area}, {area === "Kuala Lumpur" ? "Federal Territory of Kuala Lumpur" : "Selangor"}</span><span>Basemap</span></div>
    </section>}

    <section className="home-nearby" aria-labelledby="home-nearby-title">
      <div className="home-section-heading"><h2 id="home-nearby-title">{liveWarnings || volunteer ? 'Nearby updates' : 'Nearby warnings'}</h2><Link state={navigationOrigin(location)} to={awarenessPath(`/alerts?area=${encodeURIComponent(area)}`)}>All alerts <ChevronRight size={15} /></Link></div>
      {liveWarnings || volunteer ? <NearbyTownReadings area={area} onObservations={setObservations} /> : <div className="home-nearby-group">
        {content?.nearbyWarnings?.length ? content.nearbyWarnings.map(item => <Link className="home-nearby-row" to={awarenessPath(item.to === "/map" ? mapDestination(isHomeArea(item.title) ? item.title : area) : item.to)} state={navigationOrigin(location)} key={item.title}>
          <span className="home-row-icon">{item.to.startsWith("/alerts/") ? <TriangleAlert size={21} /> : <MapPin size={21} />}</span>
          <span className="home-row-copy"><strong>{item.title}</strong><small>{item.detail}</small></span><ChevronRight size={17} />
        </Link>) : <p className="home-empty-row">Nearby warning information unavailable</p>}
      </div>}
    </section>

    {!volunteer && <section className="home-requests" aria-labelledby="home-requests-title">
      <div className="home-section-heading"><h2 id="home-requests-title">Your rescue request</h2><Link state={navigationOrigin(location)} to="/track">Track <ChevronRight size={15} /></Link></div>
      {request?.status === "ready" ? <Link state={navigationOrigin(location)} className="home-request-row" to="/track">
        <span className="home-row-icon"><ClipboardList size={23} /></span><span className="home-row-copy"><strong>{request.reference}</strong><span className="home-request-status">{request.label}</span><small>Submitted <SourceTime value={request.submittedAt} /></small></span><ChevronRight size={18} />
      </Link> : <div className="home-request-row">
        <span className="home-row-icon"><ClipboardList size={23} /></span><div className="home-row-copy">
          <strong>{!uid ? "Your request updates" : request?.status === "empty" ? "No active rescue request" : "Your request updates"}</strong>
          <p>{!uid ? "Sign in to view your request." : requestLoading ? "Loading…" : !ownedRequestEnabled && result?.status === "error" ? "Your request could not load. Try again above." : request?.status === "empty" ? "Your next submitted request will appear here." : "Request information unavailable."}</p>
          {!uid && <Link state={navigationOrigin(location)} to="/access">Sign in <ChevronRight size={14} /></Link>}
        </div>
      </div>}
    </section>}
    </>

  </div>;
}

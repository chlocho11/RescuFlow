import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp, CloudRain, Crosshair, House, Layers, Minus, Pause, Play, Plus, TriangleAlert, Waves, X } from "lucide-react";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { Link, useLocation, useSearchParams } from "react-router";
import { mapDestination } from "../../app/navigation";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";
import type { HomeArea } from '../../pages/citizen/homeAreas';
import { forecastAreaRevision, saveForecastArea, selectedForecastArea, subscribeForecastArea, useSelectedForecastArea } from '../../pages/citizen/selectedForecastArea';
import { locateForecastTown, type LocatedForecastTown } from '../../pages/citizen/locateForecastTown';
import { FloodHubForecasts } from "./FloodHubForecasts";

import { GoogleBasemap } from "./GoogleBasemap";
import { JkmShelterCard } from "./JkmShelterCard";

import { citizenMapSource } from "./citizenMapData";

import type { CitizenMapKind, CitizenMapRecord, CitizenMapSnapshot, CitizenMapSource } from "./citizenMapData";
import { UpdatedAt } from '../data/UpdatedAt';
import { radarZoom } from "./rainViewer";
import { useRainRadar } from "./useRainRadar";
import { ForecastPlayback } from './ForecastPlayback';
import type { RainForecastController, RainForecastState } from './rainForecast';

const malaysiaForecastCenter = { lat: 4.157116, lng: 109.5 };

const radarTimeFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
});
const radarClockFormat = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur", hour: "numeric", minute: "2-digit", hour12: true,
});

function radarDuration(seconds: number) {
  const minutes = Math.max(0, Math.floor(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}


const layerOptions = [

  { kind: "warning", label: "Flood warnings", buttonLabel: "Warnings", icon: TriangleAlert },

  { kind: "station", label: "Water level", buttonLabel: "Water level", icon: Waves },

  { kind: "rainfall", label: "Rainfall", buttonLabel: "Rainfall", icon: CloudRain },

  { kind: "shelter", label: "Shelters / PPS", buttonLabel: "Shelters", icon: House },

  { kind: "forecast", label: "Forecast", buttonLabel: "Forecast", icon: CloudRain },

] as const;

const groupLabels: Record<CitizenMapKind, string> = { warning: "Flood warnings", station: "Water level", rainfall: "Rainfall", shelter: "Shelters / PPS", forecast: "Forecast", case: "Approved cases" };

type Sheet = { type: "list" } | { type: "details"; id: string; fromList: boolean };

function listSummary(record: CitizenMapRecord) {

  if (record.kind === "case") return `${record.summary} · ${record.meta}`;

  const reading = record.fields?.find(field => ["Level", "Rainfall", "Opening"].includes(field.label))?.value;

  return `${reading || record.summary}${record.sample ? ' · Example data · Not live' : ''}`;

}



export function CitizenMap({ dataSource = citizenMapSource }: { dataSource?: CitizenMapSource }) {
  const [params, setParams] = useSearchParams();
  const savedArea = useSelectedForecastArea();
  const [revision, setRevision] = useState(forecastAreaRevision);
  const [deviceLocation, setDeviceLocation] = useState<LocatedForecastTown>();
  const applyingDeviceLocation = useRef(false);
  const path = useLocation().pathname;
  const jpsPilot = import.meta.env.DEV && path === "/map" && params.get("jps") === "klang";
  const area = params.has('area') ? resolveHomeArea(params.get('area')) : savedArea;
  useEffect(() => subscribeForecastArea(() => {
    setRevision(forecastAreaRevision());
    if (applyingDeviceLocation.current) return;
    setDeviceLocation(undefined);
    const next = new URLSearchParams(params);
    next.set('area', selectedForecastArea(null)); next.delete('record'); next.delete('jps');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }), [params, setParams]);
  function selectDeviceLocation(value: LocatedForecastTown) {
    applyingDeviceLocation.current = true;
    setDeviceLocation(value);
    const next = new URLSearchParams(params);
    next.set('area', value.area); next.delete('record'); next.delete('jps');
    setParams(next, { replace: true });
    saveForecastArea(value.area);
    applyingDeviceLocation.current = false;
  }
  return <CitizenMapWorkspace key={JSON.stringify([params.toString(), revision, savedArea])} dataSource={dataSource} params={params} area={area} jpsPilot={jpsPilot}
    initialLocation={deviceLocation?.area === area ? deviceLocation : undefined} onLocationSelected={selectDeviceLocation} />;
}
function CitizenMapWorkspace({ dataSource, params, area, jpsPilot, initialLocation, onLocationSelected }: { dataSource: CitizenMapSource; params: URLSearchParams; area: HomeArea; jpsPilot: boolean; initialLocation?: LocatedForecastTown; onLocationSelected(value: LocatedForecastTown): void }) {
  const path = useLocation().pathname;
  const routePrefix = path.startsWith("/volunteer/") ? "/volunteer" : "";
  const includeLocalRiver = path === "/map" || path === "/volunteer/map";

  const requestedCategory = params.get("category");
  const initialCategory: CitizenMapKind = layerOptions.some(option => option.kind === requestedCategory) ? requestedCategory as CitizenMapKind : jpsPilot ? "station" : "warning";
  const requestedRecord = params.get("record");

  const [data, setData] = useState<CitizenMapSnapshot | null>(null);
  const [displayTime, setDisplayTime] = useState(Date.now);

  const [error, setError] = useState(false);

  const [retry, setRetry] = useState(0);

  const [mode, setMode] = useState<"Flood" | "Cases">("Flood");

  const [layers, setLayers] = useState<Set<CitizenMapKind>>(() => new Set(["warning", "station", "rainfall", "shelter"]));

  const [priority, setPriority] = useState("All");

  const [filtersOpen, setFiltersOpen] = useState(false);

  const [sheet, setSheet] = useState<Sheet>(() => requestedRecord ? { type: "details", id: requestedRecord, fromList: true } : { type: "list" });

  const [expanded, setExpanded] = useState(!!requestedRecord || !!requestedCategory);

  const [category, setCategory] = useState<CitizenMapKind>(initialCategory);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [rainDistrict, setRainDistrict] = useState("all");
  const [shelterArea, setShelterArea] = useState("all");

  const lifetime = useRef({ mounted: true, locationVersion: 0 });
  const locationAbort = useRef<AbortController | null>(null);

  const sheetRef = useRef<HTMLDivElement>(null);

  const listScroll = useRef(0);

  const toggleRef = useRef<HTMLButtonElement>(null);

  const [zoom, setZoom] = useState(jpsPilot || (includeLocalRiver && import.meta.env.DEV &&
    !!import.meta.env.VITE_LOCAL_JPS_PUBLISHABLE_KEY?.trim() && area === "Klang") ? 10 : 12);

  const [center, setCenter] = useState<google.maps.LatLngLiteral>(() => initialLocation?.point ?? homeAreas[jpsPilot ? "Klang" : area]);
  const [radarEnabled, setRadarEnabled] = useState(false);
  const [forecastEnabled, setForecastEnabled] = useState(initialCategory === 'forecast');
  const [forecastZoom, setForecastZoom] = useState(4);
  const [forecastState, setForecastState] = useState<RainForecastState | null>(null);
  const forecastController = useRef<RainForecastController | null>(null);
  const forecastToggleRef = useRef<HTMLButtonElement>(null);
  const forecastActive = mode === 'Flood' && forecastEnabled;
  const [radarCenter, setRadarCenter] = useState<google.maps.LatLngLiteral | null>(null);
  const radarAvailable = !routePrefix && mode === "Flood";
  const radarActive = radarAvailable && radarEnabled && !forecastActive;
  const radar = useRainRadar(radarActive, radarCenter ?? center);

  const [locating, setLocating] = useState(false);

  const [locationMessage, setLocationMessage] = useState(() => initialLocation ? `Selected town: ${initialLocation.area} · Location accuracy ±${Math.round(initialLocation.accuracy)} m · Recorded ${new Date(initialLocation.observedAt).toLocaleTimeString('en-MY', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' })} MYT` : '');

  useEffect(() => {

    const state = lifetime.current;

    state.mounted = true;

    return () => { state.mounted = false; state.locationVersion++; locationAbort.current?.abort(); };

  }, []);

  useEffect(() => {

    const controller = new AbortController();

    void dataSource.load({ signal: controller.signal, includeLocalRiver }).then(snapshot => {

      if (!controller.signal.aborted) {
        setData(snapshot); setError(false);
        const requestedStation = snapshot.records.find(record => record.id === requestedRecord && (record.waterLevel || record.rainfall || record.shelter));
        if (requestedStation) pickRecord(requestedStation);
      }

    }).catch(() => { if (!controller.signal.aborted) setError(true); });

    return () => controller.abort();

  }, [dataSource, retry, includeLocalRiver, requestedRecord]);

  // Age only the visual condition; this does not retrieve JPS or schedule ingestion.
  useEffect(() => {
    const timer = window.setInterval(() => setDisplayTime(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const records = useMemo(() => (data?.records ?? []).filter(record => record.kind !== 'forecast').map(record => {
    const reading = record.waterLevel;
    if (!reading || reading.condition === "unknown" || (reading.observedAt && displayTime - Date.parse(reading.observedAt) < 30 * 60_000)) return record;
    return { ...record, waterLevel: { ...reading, condition: "unknown" as const } };
  }), [data, displayTime]);

  const items = useMemo(() => records.filter(item => mode === "Cases"

    ? item.kind === "case" && (priority === "All" || item.status === priority)

    : item.kind !== "case" && layers.has(item.kind) && (!item.rainfall || rainDistrict === "all" || `${item.rainfall.state}:${item.rainfall.district}` === rainDistrict) &&
      (!item.shelter || shelterArea === "all" || item.shelter.state === shelterArea)), [records, mode, layers, priority, rainDistrict, shelterArea]);

  const selected = sheet.type === "details" ? records.find(item => item.id === sheet.id) : undefined;

  const rainDistricts = [...new Map(records.filter(item => item.rainfall).map(item => {
    const rain = item.rainfall!;
    return [`${rain.state}:${rain.district}`, `${rain.state === "SEL" ? "Selangor" : "KL listing"} · ${rain.district}`];
  })).entries()].sort((a, b) => a[1].localeCompare(b[1]));
  const listItems = records.filter(item => item.kind === category && (category !== "case" || priority === "All" || item.status === priority) &&
    (!item.rainfall || rainDistrict === "all" || `${item.rainfall.state}:${item.rainfall.district}` === rainDistrict) &&
    (!item.shelter || shelterArea === "all" || item.shelter.state === shelterArea));
  if (category === "rainfall" || category === "shelter") {
    const distance = (record: CitizenMapRecord) => (record.position.lat - center.lat) ** 2 +
      ((record.position.lng - center.lng) * Math.cos(center.lat * Math.PI / 180)) ** 2;
    listItems.sort((a, b) => distance(a) - distance(b) || a.title.localeCompare(b.title));
  }

  function openSheet(next: Sheet) {

    setSheet(next); setExpanded(true); setFiltersOpen(false);

  }

  useLayoutEffect(() => {

    if (sheet.type === "list" && sheetRef.current) sheetRef.current.scrollTop = listScroll.current;

  }, [sheet]);

  useEffect(() => {

    const escape = (event: KeyboardEvent) => {

      if (event.key === "Escape") {

        if (filtersOpen) setFiltersOpen(false);

        else { setExpanded(false); toggleRef.current?.focus({ preventScroll: true }); }

      }

    };

    document.addEventListener("keydown", escape);

    return () => document.removeEventListener("keydown", escape);

  }, [filtersOpen]);

  function toggleLayer(kind: CitizenMapKind) {
    if (kind === 'forecast') {
      setRadarEnabled(false);
      setForecastEnabled(value => !value);
      setForecastZoom(4);
      setForecastState(null);
      if (category === 'forecast') setCategory('warning');
      return;
    }
    setForecastEnabled(false);
    if (forecastActive) {
      setLayers(previous => new Set([...previous, kind]));
      setCategory(kind);
      openSheet({ type: 'list' });
      return;
    }

    setLayers(previous => {

      const next = new Set(previous);

      if (next.has(kind)) next.delete(kind); else next.add(kind);

      return next;

    });

  }

  function locate() {
    setLocating(true); setLocationMessage("");
    const version = ++lifetime.current.locationVersion;
    const selectionRevision = forecastAreaRevision();
    locationAbort.current?.abort();
    const controller = new AbortController(); locationAbort.current = controller;
    const current = () => !controller.signal.aborted && lifetime.current.mounted && version === lifetime.current.locationVersion && selectionRevision === forecastAreaRevision();
    void locateForecastTown(controller.signal).then(value => {
      if (current()) onLocationSelected(value);
    }).catch(issue => {
      if (current()) setLocationMessage(issue instanceof Error ? issue.message : 'Location is unavailable. Choose a town manually.');
    }).finally(() => { if (current()) setLocating(false); });
  }

  function pickRecord(record: CitizenMapRecord) {

    listScroll.current = sheetRef.current?.scrollTop || 0;
    if (record.waterLevel || record.rainfall || record.shelter) {
      setActiveStationId(record.id);
      setCenter(record.position);
      setZoom(15);
      setCategory(record.kind);
      setLayers(previous => new Set([...previous, record.kind]));
      setSheet({ type: "list" });
      setExpanded(false);
      setFiltersOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
      return;
    }

    openSheet({ type: "details", id: record.id, fromList: true });

  }

  return <div className={`citizen-map${expanded && !radarActive && !forecastActive ? " has-expanded-sheet" : ""}${mode === "Cases" && sheet.type === "list" ? " has-case-cards" : ""}${radarActive ? " has-radar" : ""}${forecastActive ? " has-forecast" : ""}`}>

    <h1 className="citizen-map-sr">Flood map</h1>

    <div className="citizen-map-basemap"><GoogleBasemap items={forecastActive ? [] : items} activeStationId={radarActive || forecastActive ? null : activeStationId} onSelect={id => { if (radarActive || forecastActive) return; const record = data?.records.find(item => item.id === id); if (record?.waterLevel || record?.rainfall || record?.shelter) { pickRecord(record); return; } if (record) setCategory(record.kind); openSheet({ type: "details", id, fromList: false }); }} zoom={forecastActive ? forecastZoom : radarActive ? radarZoom : zoom} center={forecastActive ? malaysiaForecastCenter : center} publicMarkers radarMode={radarActive} radarFrame={radarActive ? radar.frame : undefined} forecastMode={forecastActive} mapLabel={forecastActive ? "Google map of Malaysia rain forecast" : "Google map of Selangor"} onForecastState={setForecastState} forecastControllerRef={forecastController} onForecastZoom={forecastActive ? setForecastZoom : undefined} onViewportCenter={radarActive ? setRadarCenter : undefined} /></div>

    {!routePrefix && <div className="citizen-map-modes" role="group" aria-label="Map mode">

      {(["Flood", "Cases"] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setForecastEnabled(false); setRadarEnabled(false); setCategory(value === "Cases" ? "case" : "warning"); setSheet({ type: "list" }); setExpanded(value === "Cases"); listScroll.current = 0; }}>{value}</button>)}

    </div>}



    {mode === "Flood" ? <div className="citizen-map-flood-layers" role="group" aria-label="Flood map layers">
      {radarAvailable && <button className="citizen-map-tool citizen-map-layer-button" type="button"
        aria-label="Rain radar" aria-pressed={radarActive} onClick={() => {
          setRadarCenter(null);
          setForecastEnabled(false);
          setRadarEnabled(value => !value);
        }}><CloudRain size={20} aria-hidden="true" /><span>Radar</span></button>}
      {layerOptions.map(({ kind, label, buttonLabel, icon: Icon }) => <button key={kind} type="button" ref={kind === 'forecast' ? forecastToggleRef : undefined}
        className="citizen-map-tool citizen-map-layer-button" aria-label={label} aria-pressed={kind === 'forecast' ? forecastActive : !forecastActive && layers.has(kind)}
        onClick={() => toggleLayer(kind)}>
        <Icon size={20} aria-hidden="true" /><span>{buttonLabel}</span>
      </button>)}
      {!forecastActive && data?.records.some(record => record.sample && layers.has(record.kind)) &&
        <small>Sample layers</small>}
    </div> : <aside className="citizen-map-filters">

      <button className="citizen-map-tool citizen-map-layer-toggle" type="button" aria-label="Layers" aria-expanded={filtersOpen} aria-controls="citizen-map-layer-panel" onClick={() => setFiltersOpen(value => !value)}><Layers size={21} />{filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>

      {filtersOpen && <div className="citizen-map-layer-panel" id="citizen-map-layer-panel">

        <h2>Case priority</h2>

        {["All", "High", "Medium", "Low", "Unassessed"].map(value => <label key={value}><input type="radio" name="case-priority" checked={priority === value} onChange={() => { setPriority(value); }} /><span>{value}</span></label>)}

        {data?.records.some(record => record.sample) && <small>Example data · Not live</small>}

      </div>}

    </aside>}



    <div className="citizen-map-controls" aria-label="Map controls">

      <div className="citizen-map-zoom"><button className="citizen-map-tool" type="button" aria-label="Zoom in" disabled={radarActive || (forecastActive && forecastZoom >= 10)} onClick={() => forecastActive ? setForecastZoom(value => Math.min(10, value + 1)) : setZoom(value => Math.min(20, value + 1))}><Plus /></button><button className="citizen-map-tool" type="button" aria-label="Zoom out" disabled={radarActive || (forecastActive && forecastZoom <= 4)} onClick={() => forecastActive ? setForecastZoom(value => Math.max(4, value - 1)) : setZoom(value => Math.max(3, value - 1))}><Minus /></button></div>

      <button className="citizen-map-tool" type="button" aria-label="Use my location" disabled={locating || forecastActive} onClick={locate}><Crosshair /></button>

    </div>

    {forecastActive && <ForecastPlayback state={forecastState}
      onHour={index => forecastController.current?.setHour(index)}
      onPlaying={playing => forecastController.current?.setPlaying(playing)}
      onRetry={() => forecastController.current?.retry()}
      onClose={() => { setForecastEnabled(false); if (category === 'forecast') setCategory('warning'); setExpanded(false); forecastToggleRef.current?.focus(); }} />}

    {radarActive && <section className="citizen-map-radar" aria-label="Radar playback">
      {radar.status && <p role="status">{radar.status}</p>}
      {radar.frame && Array.isArray(radar.frames) && <>
        <div className="citizen-map-radar-stamp">
          <span>{radarDuration(Date.now() / 1000 - radar.frame.time)} ago</span>
          <time dateTime={new Date(radar.frame.time * 1000).toISOString()} title={radarTimeFormat.format(radar.frame.time * 1000)}>
            {radarClockFormat.format(radar.frame.time * 1000)} MYT
          </time>
        </div>
        <div className="citizen-map-radar-playback">
          <button type="button" disabled={radar.frames.length < 2} onClick={radar.togglePlayback}
            aria-label={radar.playing ? "Pause radar" : "Play radar"}>
            {radar.playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
          <div className="citizen-map-radar-timeline">
            <div className="citizen-map-radar-endpoints" aria-hidden="true">
              <span>{radar.frames.length > 1 ? `−${radarDuration(radar.frames[radar.frames.length - 1].time - radar.frames[0].time)}` : "One frame"}</span>
              <span>Latest</span>
            </div>
            <input type="range" min={0} max={radar.frames.length - 1} value={radar.index}
              disabled={radar.frames.length < 2} aria-label="Radar frame" aria-valuetext={`${radarTimeFormat.format(radar.frame.time * 1000)} MYT`}
              style={{ "--radar-progress": `${100 * radar.index / Math.max(1, radar.frames.length - 1)}%` } as CSSProperties}
              onChange={event => radar.seek(Number(event.target.value))} />
          </div>
        </div>
      </>}
      <a href="https://www.rainviewer.com/" target="_blank" rel="noreferrer">Weather data by RainViewer</a>
    </section>}

    {!forecastActive && (error || data?.status === "unavailable" || locationMessage || locating || data?.snapshotLabel) && <div className="citizen-map-notice" role="status">

      <span>{locating ? "Finding your location…" : locationMessage || (error ? "Map information could not load." : data?.snapshotLabel || "Flood information unavailable.")}</span>

      {error && <button type="button" onClick={() => { setError(false); setRetry(value => value + 1); }}>Retry</button>}

      {locationMessage && <button type="button" aria-label="Dismiss location message" onClick={() => setLocationMessage("")}><X size={16} /></button>}

    </div>}



    {!radarActive && !forecastActive && <section className={`citizen-map-sheet${expanded ? " is-expanded" : ""}`} aria-label="Map information">

      <button ref={toggleRef} className="citizen-map-sheet-toggle" type="button" aria-label={expanded ? "Collapse map information" : "Expand map information"} aria-expanded={expanded} aria-controls="citizen-map-sheet-content" onClick={() => setExpanded(value => !value)}>

        <span className="citizen-map-grabber" aria-hidden="true" />{expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}

      </button>

      {mode === "Flood" && <div className="citizen-map-categories" role="group" aria-label="Information categories">

        {(mode === "Flood" ? layerOptions : [{ kind: "case" as const, label: "Approved cases" }]).map(({ kind, label }) => <button key={kind} type="button" aria-pressed={category === kind} onClick={() => { if (kind === 'forecast') { setForecastState(null); setForecastEnabled(true); setRadarEnabled(false); return; } setCategory(kind); listScroll.current = 0; openSheet({ type: "list" }); }}>{label}</button>)}

      </div>}

      <div ref={sheetRef} className="citizen-map-sheet-content" id="citizen-map-sheet-content" aria-hidden={!expanded} inert={!expanded}>

      <div className={`citizen-map-sheet-header${mode === "Cases" && sheet.type === "list" ? " citizen-map-sr" : ""}`}>

        {sheet.type === "details" && <button type="button" className="citizen-map-back" aria-label="Back to list" onClick={() => openSheet({ type: "list" })}><ArrowLeft size={20} /></button>}

        <h2>{groupLabels[category]}</h2>
        {category === "shelter" && sheet.type === "list" && <label className="citizen-shelter-area">
          <span className="citizen-map-sr">Shelter area</span><select value={shelterArea} onChange={event => setShelterArea(event.target.value)}>
            <option value="all">All areas</option><option value="SEL">Selangor</option><option value="WLH">Kuala Lumpur</option>
          </select>
        </label>}

      </div>

      {sheet.type === "list" ? <>
        {category === "rainfall" && rainDistricts.length > 0 && <div className="citizen-rain-filter">
          <label>Rainfall district<select value={rainDistrict} onChange={event => setRainDistrict(event.target.value)}>
            <option value="all">All districts</option>
            {rainDistricts.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select></label>
          <small>JPS-reported last-hour totals · Nearest to selected location first</small>
        </div>}
        {path === "/map" && category === "warning" && expanded &&
          <FloodHubForecasts area={resolveHomeArea(params.get("area"))} />}
        {category === "warning" && data?.officialWarningCheck
          ? <div><p>{data.officialWarningCheck.description}</p><a href={data.officialWarningCheck.url} target="_blank" rel="noreferrer">Open official JPS Flood Alert</a></div>
          : category === "station" && data?.riverUnavailable
            ? <p>Water level readings are unavailable. Station locations are shown below.</p>
            : category === "rainfall" && data?.rainfallUnavailable
              ? <p>Rainfall readings are unavailable. Station locations are shown below.</p>
              : category === "shelter" && data?.sheltersUnavailable
                ? <p>Shelter information could not be verified. <a href="https://infobencanajkmv2.jkm.gov.my/landing/index.php" target="_blank" rel="noreferrer">Check JKM</a></p>
                : !listItems.length && <p>{error ? "Map information could not load." : data ? category === "shelter" ? "No active shelters reported in this area." : "No information available in this category." : "Loading map information…"}</p>}
        {mode === "Cases" ? <div className="citizen-map-case-carousel" role="region" aria-label="Browse approved cases" tabIndex={0}>
          {listItems.map(record => <article className="citizen-map-case-card" key={record.id}>
            <div className="citizen-map-case-labels"><strong className={`citizen-map-urgency is-${record.status.toLowerCase()}`}><span aria-hidden="true" />{record.status === "Unassessed" ? "Urgency unassessed" : `${record.status} urgency`}</strong><span className="citizen-map-case-status">{record.fields?.find(field => field.label === "Status")?.value || "Status unavailable"}</span></div>
            <h3>{record.title}</h3>
            <p>{record.summary}</p>
            <small>Approximate area{record.sample ? " · Sample case" : ""}</small>
            <button type="button" aria-label={`View case in ${record.title}`} onClick={() => pickRecord(record)}>View <ChevronRight size={15} /></button>
          </article>)}
        </div> : <div className="citizen-map-list-group">
          {listItems.map(record => record.shelter
            ? <JkmShelterCard key={record.id} record={record} onViewMap={() => pickRecord(record)} />
            : record.waterLevel
            ? <button className="citizen-map-list-row citizen-water-row" key={record.id} type="button" onClick={() => pickRecord(record)}>
                <Waves className={`citizen-water-icon is-${record.waterLevel.condition}`} size={25} aria-hidden="true" />
                <span><strong>{record.title}</strong><small>{record.waterLevel.district}</small><UpdatedAt value={record.waterLevel.observedAt} /></span>
                <b className="citizen-water-number">{record.waterLevel.levelM === null ? "Unavailable" : `${record.waterLevel.levelM.toFixed(2)} m`}</b>
              </button>
            : record.rainfall ? <button className="citizen-map-list-row citizen-water-row citizen-rain-row" key={record.id} type="button" onClick={() => pickRecord(record)}>
                <CloudRain className="citizen-rain-icon" size={25} aria-hidden="true" />
                <span><strong>{record.title}</strong><small>{record.rainfall.district}</small><UpdatedAt value={record.rainfall.observedAt} /></span>
                <b className="citizen-water-number"><small>Last hour:</small>{" "}{record.rainfall.oneHourMm === null ? "Unavailable" : `${record.rainfall.oneHourMm.toFixed(1)} mm`}</b>
              </button>
            : <button className="citizen-map-list-row" key={record.id} type="button" onClick={() => pickRecord(record)}><span><strong>{record.title}</strong><small>{listSummary(record)}</small></span><ChevronRight size={18} /></button>)}
        </div>}
      </> : selected ? <div className="citizen-map-details">

        <h3>{selected.title}</h3>

        <p>{selected.summary}</p>

        {selected.fields && <dl>{selected.fields.filter(field => field.label !== 'Source').map(field => <div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>}

        {selected.kind === 'case' ? <small className="citizen-map-provenance">{selected.meta}</small>
          : <UpdatedAt value={selected.waterLevel?.observedAt ?? selected.rainfall?.observedAt ?? selected.shelter?.sourceUpdatedAt} />}
        {selected.sample && <small>Example data · Not live</small>}
        {selected.status === 'Stale' && <small role="status">Reading is not current. Check the update time.</small>}

        {selected.kind === "shelter" ? <a className="citizen-map-action" href={`https://www.google.com/maps/dir/?api=1&destination=${selected.position.lat},${selected.position.lng}`} target="_blank" rel="noreferrer">Open Google Maps</a> : selected.detailPath ? <Link className={`citizen-map-action${selected.kind === "warning" ? " is-warning" : ""}`} to={`${routePrefix}${selected.detailPath}`} state={{ returnTo: routePrefix + mapDestination(resolveHomeArea(params.get("area")), selected.kind, selected.id), returnLabel: "Map" }}>{selected.kind === "warning" ? "View alert" : "View details"}</Link> : null}

      </div> : <p>This item is no longer available.</p>}

      </div>

    </section>}

  </div>;

}


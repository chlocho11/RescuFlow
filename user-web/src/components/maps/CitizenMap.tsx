import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp, CloudRain, Crosshair, House, Layers, Minus, Plus, TriangleAlert, Waves, X } from "lucide-react";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Link, useLocation, useSearchParams } from "react-router";
import { mapDestination } from "../../app/navigation";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";

import { GoogleBasemap } from "./GoogleBasemap";

import { citizenMapSource } from "./citizenMapData";

import type { CitizenMapKind, CitizenMapRecord, CitizenMapSnapshot, CitizenMapSource } from "./citizenMapData";



const layerOptions = [

  { kind: "warning", label: "Flood warnings", icon: TriangleAlert },

  { kind: "station", label: "Water level", icon: Waves },

  { kind: "rainfall", label: "Rainfall", icon: CloudRain },

  { kind: "shelter", label: "Shelters / PPS", icon: House },

  { kind: "forecast", label: "Forecast", icon: CloudRain },

] as const;

const groupLabels: Record<CitizenMapKind, string> = { warning: "Flood warnings", station: "Water level", rainfall: "Rainfall", shelter: "Shelters / PPS", forecast: "Forecast", case: "Approved cases" };

type Sheet = { type: "list" } | { type: "details"; id: string; fromList: boolean };

function listSummary(record: CitizenMapRecord) {

  if (record.kind === "case") return `${record.summary} · ${record.meta}`;

  const reading = record.fields?.find(field => ["Level", "Rainfall", "Opening"].includes(field.label))?.value;

  return reading ? `${reading} · ${record.meta}` : record.meta;

}



export function CitizenMap({ dataSource = citizenMapSource }: { dataSource?: CitizenMapSource }) {
  const [params] = useSearchParams();
  return <CitizenMapWorkspace key={params.toString()} dataSource={dataSource} params={params} />;
}
function CitizenMapWorkspace({ dataSource, params }: { dataSource: CitizenMapSource; params: URLSearchParams }) {
  const routePrefix = useLocation().pathname.startsWith("/volunteer/") ? "/volunteer" : "";

  const requestedCategory = params.get("category");
  const initialCategory: CitizenMapKind = layerOptions.some(option => option.kind === requestedCategory) ? requestedCategory as CitizenMapKind : "warning";
  const requestedRecord = params.get("record");

  const [data, setData] = useState<CitizenMapSnapshot | null>(null);

  const [error, setError] = useState(false);

  const [retry, setRetry] = useState(0);

  const [mode, setMode] = useState<"Flood" | "Cases">("Flood");

  const [layers, setLayers] = useState<Set<CitizenMapKind>>(() => new Set(["warning", "station", "rainfall", "shelter"]));

  const [priority, setPriority] = useState("All");

  const [filtersOpen, setFiltersOpen] = useState(false);

  const [sheet, setSheet] = useState<Sheet>(() => requestedRecord ? { type: "details", id: requestedRecord, fromList: true } : { type: "list" });

  const [expanded, setExpanded] = useState(!!requestedRecord || !!requestedCategory);

  const [category, setCategory] = useState<CitizenMapKind>(initialCategory);

  const lifetime = useRef({ mounted: true, locationVersion: 0 });

  const sheetRef = useRef<HTMLDivElement>(null);

  const listScroll = useRef(0);

  const toggleRef = useRef<HTMLButtonElement>(null);

  const [zoom, setZoom] = useState(12);

  const [center, setCenter] = useState<google.maps.LatLngLiteral>(() => homeAreas[resolveHomeArea(params.get("area"))]);

  const [locating, setLocating] = useState(false);

  const [locationMessage, setLocationMessage] = useState("");

  useEffect(() => {

    const state = lifetime.current;

    state.mounted = true;

    return () => { state.mounted = false; state.locationVersion++; };

  }, []);

  useEffect(() => {

    const controller = new AbortController();

    void dataSource.load({ signal: controller.signal }).then(snapshot => {

      if (!controller.signal.aborted) { setData(snapshot); setError(false); }

    }).catch(() => { if (!controller.signal.aborted) setError(true); });

    return () => controller.abort();

  }, [dataSource, retry]);

  const items = useMemo(() => (data?.records || []).filter(item => mode === "Cases"

    ? item.kind === "case" && (priority === "All" || item.status === priority)

    : item.kind !== "case" && layers.has(item.kind)), [data, mode, layers, priority]);

  const selected = sheet.type === "details" ? data?.records.find(item => item.id === sheet.id) : undefined;

  const listItems = (data?.records || []).filter(item => item.kind === category && (category !== "case" || priority === "All" || item.status === priority));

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

    setLayers(previous => {

      const next = new Set(previous);

      if (next.has(kind)) next.delete(kind); else next.add(kind);

      return next;

    });

  }

  function locate() {

    if (!navigator.geolocation) { setLocationMessage("Location is unavailable in this browser."); return; }

    setLocating(true); setLocationMessage("");

    const version = ++lifetime.current.locationVersion;

    navigator.geolocation.getCurrentPosition(position => {

      if (!lifetime.current.mounted || version !== lifetime.current.locationVersion) return;

      setLocating(false);

      setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });

      setLocationMessage(`Location accuracy ±${Math.round(position.coords.accuracy)} m · Recorded ${new Date(position.timestamp).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit" })}`);

    }, issue => {

      if (!lifetime.current.mounted || version !== lifetime.current.locationVersion) return;

      setLocating(false); setLocationMessage(issue.code === 1 ? "Location permission denied. You can still browse the map." : "Location timed out or is unavailable. Try again.");

    }, { timeout: 10000, maximumAge: 0 });

  }

  function pickRecord(record: CitizenMapRecord) {

    listScroll.current = sheetRef.current?.scrollTop || 0;

    openSheet({ type: "details", id: record.id, fromList: true });

  }

  return <div className={`citizen-map${expanded ? " has-expanded-sheet" : ""}${mode === "Cases" && sheet.type === "list" ? " has-case-cards" : ""}`}>

    <h1 className="citizen-map-sr">Flood map</h1>

    <div className="citizen-map-basemap"><GoogleBasemap items={items} onSelect={id => { const record = data?.records.find(item => item.id === id); if (record) setCategory(record.kind); openSheet({ type: "details", id, fromList: false }); }} zoom={zoom} center={center} publicMarkers /></div>

    <div className="citizen-map-modes" role="group" aria-label="Map mode">

      {(["Flood", "Cases"] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setCategory(value === "Cases" ? "case" : "warning"); setSheet({ type: "list" }); setExpanded(value === "Cases"); listScroll.current = 0; }}>{value}</button>)}

    </div>



    <aside className="citizen-map-filters">

      <button className="citizen-map-tool citizen-map-layer-toggle" type="button" aria-label="Layers" aria-expanded={filtersOpen} aria-controls="citizen-map-layer-panel" onClick={() => setFiltersOpen(value => !value)}><Layers size={21} />{filtersOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</button>

      {filtersOpen && <div className="citizen-map-layer-panel" id="citizen-map-layer-panel">

        <h2>{mode === "Flood" ? "Layers" : "Case priority"}</h2>

        {mode === "Flood" ? layerOptions.map(({ kind, label, icon: Icon }) => <label key={kind}><input type="checkbox" checked={layers.has(kind)} onChange={() => toggleLayer(kind)} /><Icon size={19} aria-hidden="true" /><span>{label}</span></label>) :

          ["All", "High", "Medium", "Low", "Unassessed"].map(value => <label key={value}><input type="radio" name="case-priority" checked={priority === value} onChange={() => { setPriority(value); }} /><span>{value}</span></label>)}

        <div className="citizen-map-layer-actions">

          {mode === "Flood" && <button type="button" onClick={() => { setLayers(new Set()); }}>Clear</button>}

        </div>

        {data?.records.some(record => record.sample) && <small>Source examples · Not live</small>}

      </div>}

    </aside>



    <div className="citizen-map-controls" aria-label="Map controls">

      <div className="citizen-map-zoom"><button className="citizen-map-tool" type="button" aria-label="Zoom in" onClick={() => setZoom(value => Math.min(20, value + 1))}><Plus /></button><button className="citizen-map-tool" type="button" aria-label="Zoom out" onClick={() => setZoom(value => Math.max(3, value - 1))}><Minus /></button></div>

      <button className="citizen-map-tool" type="button" aria-label="Use my location" disabled={locating} onClick={locate}><Crosshair /></button>

    </div>

    {(error || data?.status === "unavailable" || locationMessage || locating) && <div className="citizen-map-notice" role="status">

      <span>{locating ? "Finding your location…" : locationMessage || (error ? "Map information could not load." : "Flood information unavailable.")}</span>

      {error && <button type="button" onClick={() => { setError(false); setRetry(value => value + 1); }}>Retry</button>}

      {locationMessage && <button type="button" aria-label="Dismiss location message" onClick={() => setLocationMessage("")}><X size={16} /></button>}

    </div>}



    <section className={`citizen-map-sheet${expanded ? " is-expanded" : ""}`} aria-label="Map information">

      <button ref={toggleRef} className="citizen-map-sheet-toggle" type="button" aria-label={expanded ? "Collapse map information" : "Expand map information"} aria-expanded={expanded} aria-controls="citizen-map-sheet-content" onClick={() => setExpanded(value => !value)}>

        <span className="citizen-map-grabber" aria-hidden="true" />{expanded ? <ChevronDown size={18} /> : <ChevronUp size={18} />}

      </button>

      {mode === "Flood" && <div className="citizen-map-categories" role="group" aria-label="Information categories">

        {(mode === "Flood" ? layerOptions : [{ kind: "case" as const, label: "Approved cases" }]).map(({ kind, label }) => <button key={kind} type="button" aria-pressed={category === kind} onClick={() => { setCategory(kind); listScroll.current = 0; openSheet({ type: "list" }); }}>{label}</button>)}

      </div>}

      <div ref={sheetRef} className="citizen-map-sheet-content" id="citizen-map-sheet-content" aria-hidden={!expanded} inert={!expanded}>

      <div className={`citizen-map-sheet-header${mode === "Cases" && sheet.type === "list" ? " citizen-map-sr" : ""}`}>

        {sheet.type === "details" && <button type="button" className="citizen-map-back" aria-label="Back to list" onClick={() => openSheet({ type: "list" })}><ArrowLeft size={20} /></button>}

        <h2>{groupLabels[category]}</h2>

      </div>

      {sheet.type === "list" ? <>
        {!listItems.length && <p>{error ? "Map information could not load." : data ? "No information available in this category." : "Loading map information…"}</p>}
        {mode === "Cases" ? <div className="citizen-map-case-carousel" role="region" aria-label="Browse approved cases" tabIndex={0}>
          {listItems.map(record => <article className="citizen-map-case-card" key={record.id}>
            <div className="citizen-map-case-labels"><strong className={`citizen-map-urgency is-${record.status.toLowerCase()}`}><span aria-hidden="true" />{record.status === "Unassessed" ? "Urgency unassessed" : `${record.status} urgency`}</strong><span className="citizen-map-case-status">{record.fields?.find(field => field.label === "Status")?.value || "Status unavailable"}</span></div>
            <h3>{record.title}</h3>
            <p>{record.summary}</p>
            <small>Approximate area{record.sample ? " · Sample case" : ""}</small>
            <button type="button" aria-label={`View case in ${record.title}`} onClick={() => pickRecord(record)}>View <ChevronRight size={15} /></button>
          </article>)}
        </div> : <div className="citizen-map-list-group">
          {listItems.map(record => <button className="citizen-map-list-row" key={record.id} type="button" onClick={() => pickRecord(record)}><span><strong>{record.title}</strong><small>{listSummary(record)}</small></span><ChevronRight size={18} /></button>)}
        </div>}
      </> : selected ? <div className="citizen-map-details">

        <h3>{selected.title}</h3>

        <p>{selected.summary}</p>

        {selected.fields && <dl>{selected.fields.map(field => <div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl>}

        <small className="citizen-map-provenance">{selected.meta}</small>

        {selected.kind === "shelter" ? <a className="citizen-map-action" href={`https://www.google.com/maps/dir/?api=1&destination=${selected.position.lat},${selected.position.lng}`} target="_blank" rel="noreferrer">Open Google Maps</a> : selected.detailPath ? <Link className={`citizen-map-action${selected.kind === "warning" ? " is-warning" : ""}`} to={`${routePrefix}${selected.detailPath}`} state={{ returnTo: routePrefix + mapDestination(resolveHomeArea(params.get("area")), selected.kind, selected.id), returnLabel: "Map" }}>{selected.kind === "warning" ? "View alert" : "View details"}</Link> : null}

      </div> : <p>This item is no longer available.</p>}

      </div>

    </section>

  </div>;

}


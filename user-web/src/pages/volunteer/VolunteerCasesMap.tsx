// UI component for Volunteer Cases Map.
import {MapPin,Users,ChevronRight} from "lucide-react";
import {CasePriority} from "./CasePriority";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useSession } from "../../app/context";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import {townDistanceKm} from "../citizen/nearbyStationReadings";
import { Dialog } from "../../components/ui";
import { homeAreas, resolveHomeArea } from "../citizen/homeAreas";
import {
  caseMapItems,
  caseStatuses,
  loadCaseMap,
  type CaseMapRecord,
} from "./volunteerCaseMapData";
import "./VolunteerCasesMap.css";
// Handles Volunteer Cases Map for this feature.
export function VolunteerCasesMap({ area }: { area: string | null }) {
  const { session } = useSession();
  return (
    <CaseWorkspace
      key={session?.uid || "guest"}
      uid={session?.uid}
      area={area}
    />
  );
}
// Handles Case Workspace for this feature.
function CaseWorkspace({ uid, area }: { uid?: string; area: string | null }) {
  const [records, setRecords] = useState<CaseMapRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [count, setCount] = useState(200);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );
  const [priorityFilter,setPriorityFilter]=useState<string>();
  const [origin,setOrigin]=useState<{lat:number;lng:number}>();
  const [locating,setLocating]=useState(false);
  const [locationIssue,setLocationIssue]=useState("");
  const [selected, setSelected] = useState<string>();
  const navigate = useNavigate();
  function showCase(reference:string) {
    const row=records.find(item=>item.reference===reference);
    if(row && (row.status==="approved" || row.isOwnAssignment)) {
      navigate(`/volunteer/missions?${new URLSearchParams({tab:row.status==="approved"?"available":"active",case:reference})}`);
    } else setSelected(reference);
  }
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let disposed = false;
    let running = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Handles refresh for this feature.
    async function refresh() {
      if (disposed || running || document.visibilityState === "hidden") return;
      running = true;
      setBusy(true);
      controller = new AbortController();
      const request = controller;
      const timeout = setTimeout(() => request.abort(), 15000);
      try {
        const combined: CaseMapRecord[] = [];
        let total = 0;
        for (let offset = 0; offset < count; offset += 200) {
          const page = await loadCaseMap(uid, request.signal, offset);
          if (offset > 0 && page.total !== total)
            throw new Error("Cases changed during pagination.");
          total = page.total;
          combined.push(...page.records);
          if (
            offset + page.records.length >= total ||
            page.records.length < 200
          )
            break;
        }
        if (disposed || request.signal.aborted) throw new Error("unavailable");
        const ids = new Set(combined.map((row) => row.reference));
        if (ids.size !== combined.length || combined.length > total)
          throw new Error("Cases changed during pagination.");
        setRecords(combined);
        setTotal(total);
        setState("ready");
      } catch {
        if (!disposed) {
          setRecords([]);
          setTotal(0);
          setState("unavailable");
        }
      } finally {
        clearTimeout(timeout);
        running = false;
        if (!disposed) {
          setBusy(false);
          timer = setTimeout(() => void refresh(), 5000);
        }
      }
    }
    // Handles visibility for this feature.
    function visibility() {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void refresh();
      } else {
        clearTimeout(timer);
        controller?.abort();
      }
    }
    void refresh();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      clearTimeout(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [uid, count, revision]);
  const visible=useMemo(()=>records.filter(row=>!priorityFilter||row.priority===priorityFilter),[records,priorityFilter]);
  const items = useMemo(() => caseMapItems(visible), [visible]);
  const selectedArea=resolveHomeArea(area);
  function useMyLocation(){
    if(!navigator.geolocation){setLocationIssue("Location unavailable");return;}
    setLocating(true);setLocationIssue("");
    navigator.geolocation.getCurrentPosition(({coords,timestamp})=>{
      setLocating(false);
      if(!Number.isFinite(timestamp)||Date.now()-timestamp>30000||timestamp>Date.now()+5000||!Number.isFinite(coords.accuracy)||coords.accuracy<0||coords.accuracy>1000||!Number.isFinite(coords.latitude)||!Number.isFinite(coords.longitude)||Math.abs(coords.latitude)>90||Math.abs(coords.longitude)>180){setLocationIssue("Try location again");return;}
      setOrigin({lat:coords.latitude,lng:coords.longitude});
    },()=>{setLocating(false);setLocationIssue("Location unavailable");},{maximumAge:0,timeout:10000,enableHighAccuracy:true});
  }
  function cardLocation(row:CaseMapRecord){
    if(!row.position)return "Location unavailable";
    const nearest=Object.entries(homeAreas).sort((a,b)=>townDistanceKm(a[1],row.position!)-townDistanceKm(b[1],row.position!))[0];
    return `Near ${nearest[0]}`;
  }
  function cardDistance(row:CaseMapRecord){
    if(!row.position)return "";
    const km=townDistanceKm(origin??homeAreas[selectedArea],row.position);
    return Number.isFinite(km)?`~${km.toFixed(1)} km`:"";
  }
  const chosen = records.find((row) => row.reference === selected);
  return (
    <div className="volunteer-cases-view">
      <div className="volunteer-cases-basemap" aria-label="Case locations">
        <GoogleBasemap
          items={items}
          fitItems
          publicMarkers
          onSelect={showCase}
          zoom={12}
          center={homeAreas[resolveHomeArea(area)]}
          mapLabel="Volunteer case locations"
        />
      </div>
      <section
        className="volunteer-map-cases"
        aria-labelledby="volunteer-cases-title"
      >
        <h1 id="volunteer-cases-title">Rescue cases</h1>
        <p>
          Other case locations show approximate areas. Your missions show their
          assigned locations.
        </p>
        <div className="case-map-legend" aria-label="Case map legend">
          <button type="button" aria-pressed={!priorityFilter} onClick={()=>setPriorityFilter(undefined)}>All</button>
          {["high","medium","low"].map(level=><button type="button" key={level} aria-pressed={priorityFilter===level} onClick={()=>setPriorityFilter(priorityFilter===level?undefined:level)}><CasePriority value={level}/></button>)}
        </div>
        {state === "loading" && <p role="status">Loading cases…</p>}
        {state === "unavailable" && (
          <div role="alert">
            Cases are unavailable.{" "}
            <button
              type="button"
              onClick={() => setRevision((value) => value + 1)}
            >
              Retry cases
            </button>
          </div>
        )}
        {state === "ready" && (
          <>
            <p role="status">
              Showing {visible.length} of {total} cases
              {busy ? " · Refreshing…" : ""}
            </p>
            {!visible.length && <p>No matching cases.</p>}
            <div className="case-map-distance-origin"><small>Straight-line estimates {origin?"from your location":`from ${selectedArea}`}</small><button type="button" disabled={locating} onClick={useMyLocation}>{locating?"Locating…":"Use my location"}</button></div>
            {locationIssue&&<small role="status">{locationIssue}</small>}
            <ul className="case-map-list">
              {visible.map(row=>{
                const own=row.isOwnAssignment;
                const available=row.status==="approved";
                const content=<>
                  <span className="case-card-top"><span className="case-card-badges"><CasePriority value={row.priority}/><span className="case-map-status" data-status={row.status}>{caseStatuses[row.status]}{own?" · Your mission":""}</span></span><span className="case-card-distance"><MapPin size={17} aria-hidden="true"/>{cardDistance(row)||"—"}</span></span>
                  <span role="heading" aria-level={2} className="case-card-title">{row.emergency}</span>
                  <span className="case-card-meta"><span><Users size={18} aria-hidden="true"/>{row.people??"Unknown"} people</span><span><MapPin size={18} aria-hidden="true"/>{cardLocation(row)}</span></span>
                  <span className="case-card-action">{own?"Open mission":available?"View details & accept":"View details"}<ChevronRight size={18} aria-hidden="true"/></span>
                </>;
                return <li key={row.reference} className="case-summary-card">{available||own?<Link className="case-summary-link" aria-label={`Open mission: ${row.emergency}`} to={`/volunteer/missions?${new URLSearchParams({tab:available?"available":"active",case:row.reference})}`}>{content}</Link>:<button className="case-summary-link" type="button" aria-label={`View case ${row.reference}`} onClick={()=>showCase(row.reference)}>{content}</button>}</li>;
              })}
            </ul>
            {records.length < total && count < 100200 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setCount((value) => value + 200)}
              >
                Load more cases
              </button>
            )}
            {records.length < total && count >= 100200 && (
              <p>Additional cases are outside the supported map page range.</p>
            )}
          </>
        )}
      </section>
      {selected && (
        <Dialog title="Case summary" onClose={()=>setSelected(undefined)}>
          <div className="volunteer-case-preview">
            {chosen ? <>
              <CasePriority value={chosen.priority} />
              <h2>{chosen.emergency}</h2>
              <span className="case-map-status" data-status={chosen.status}>{caseStatuses[chosen.status]}</span>
              <p>{chosen.people ?? "Unknown"} people reported</p>
              <p>{cardLocation(chosen)} {cardDistance(chosen)}</p>
            </> : <p role="status">This case is no longer available.</p>}
          </div>
        </Dialog>
      )}
    </div>
  );
}

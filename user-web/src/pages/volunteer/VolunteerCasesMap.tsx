// UI component for Volunteer Cases Map.
import {CasePriority} from "./CasePriority";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useSession } from "../../app/context";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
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
  const items = useMemo(() => caseMapItems(records), [records]);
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
          <CasePriority value="high" /><CasePriority value="medium" /><CasePriority value="low" />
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
              Showing {records.length} of {total} cases
              {busy ? " · Refreshing…" : ""}
            </p>
            {!records.length && <p>No available or ongoing cases.</p>}
            <ul className="case-map-list">
              {records
                .map((row) => (
                  <li key={row.reference}>
                    <CasePriority value={row.priority} />
                    <span className="case-map-status" data-status={row.status}>
                      {caseStatuses[row.status]}
                      {row.isOwnAssignment ? " · Your mission" : ""}
                    </span>
                    <h2>{row.emergency}</h2>
                    <p>
                      {row.people ?? "Unknown"} people reported ·{" "}
                      {row.position
                        ? row.approximate
                          ? "Approximate area"
                          : "Assigned location"
                        : "Location unavailable"}
                    </p>
                    <small>Reference {row.reference}</small>
                    {row.status === "approved" || row.isOwnAssignment ? (
                      <Link
                        to={`/volunteer/missions?${new URLSearchParams({ tab: row.status === "approved" ? "available" : "active", case: row.reference })}`}
                      >
                        Open mission
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => showCase(row.reference)}
                      >
                        View case {row.reference}
                      </button>
                    )}
                  </li>
                ))}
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
              <p>{chosen.position ? "Approximate area" : "Location unavailable"}</p>
            </> : <p role="status">This case is no longer available.</p>}
          </div>
        </Dialog>
      )}
    </div>
  );
}

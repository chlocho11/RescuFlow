// UI component for Volunteer Cases Map.
import { ActionSpinner } from "../../components/ActionSpinner";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useSession } from "../../app/context";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { Dialog } from "../../components/ui";
import { homeAreas, resolveHomeArea } from "../citizen/homeAreas";
import {
  acceptMapMission,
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
  const pending = useRef(false);
  const mounted = useRef(true);
  const [claim, setClaim] = useState<
    "idle" | "saving" | "unavailable" | "error"
  >("idle");
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // Handles show Case for this feature.
  function showCase(reference: string) {
    setSelected(reference);
    setClaim("idle");
  }
  // Handles close Preview for this feature.
  function closePreview() {
    if (!pending.current) {
      setSelected(undefined);
      setClaim("idle");
    }
  }
  // Handles accept for this feature.
  async function accept(reference: string) {
    if (!uid || pending.current) return;
    pending.current = true;
    setClaim("saving");
    try {
      const result = await acceptMapMission(uid, reference);
      if (!mounted.current) return;
      if (result === "unavailable") setClaim("unavailable");
      else
        navigate(
          `/volunteer/missions?${new URLSearchParams({ tab: "active", case: reference })}`,
        );
    } catch {
      if (mounted.current) setClaim("error");
    } finally {
      pending.current = false;
    }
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
          {Object.entries(caseStatuses).map(([status, label]) => (
            <span className="case-map-status" key={status} data-status={status}>
              {label}
            </span>
          ))}
          <span className="case-map-status case-map-own">Your mission</span>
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
                .filter((row) => !row.position)
                .map((row) => (
                  <li key={row.reference}>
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
        <Dialog title="Case summary" onClose={closePreview}>
          {claim === "unavailable" || (!chosen && claim !== "saving") ? (
            <div className="volunteer-case-preview">
              <p role="status">This case is no longer available.</p>
              <button
                type="button"
                onClick={() => {
                  closePreview();
                  setRevision((value) => value + 1);
                }}
              >
                Return to available cases
              </button>
            </div>
          ) : (
            <div
              className="volunteer-case-preview"
              aria-busy={claim === "saving"}
            >
              {chosen && (
                <>
                  <h2>{chosen.emergency}</h2>
                  <span className="case-map-status" data-status={chosen.status}>
                    {caseStatuses[chosen.status]}
                    {chosen.isOwnAssignment ? " · Your mission" : ""}
                  </span>
                  <p>
                    {chosen.people ?? "Unknown"} people reported ·{" "}
                    {chosen.position
                      ? chosen.approximate
                        ? "Approximate area"
                        : "Assigned location"
                      : "Location unavailable"}
                  </p>
                  <small>Priority unavailable</small>
                </>
              )}
              {claim === "error" && (
                <p role="alert">
                  Acceptance could not be confirmed. Check this case and try
                  again.
                </p>
              )}
              {(chosen?.status === "approved" || claim === "saving") && (
                <button
                  type="button"
                  disabled={claim === "saving"}
                  onClick={() => void accept(selected)}
                  aria-busy={claim === "saving"}
                >
                  {claim === "saving" && <ActionSpinner />}
                  {claim === "saving" ? "Accepting mission…" : "Accept mission"}
                </button>
              )}
              {chosen?.isOwnAssignment && (
                <Link
                  to={`/volunteer/missions?${new URLSearchParams({ tab: "active", case: chosen.reference })}`}
                >
                  Open mission
                </Link>
              )}
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}

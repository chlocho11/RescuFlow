// UI component for Saved Data Comparison.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { ReviewReport } from "./MessageReview";
import {
  compareSavedData,
  savedComparisonSource,
  type SavedComparisonData,
  type SavedComparisonSource,
} from "./savedEvidenceComparison";
import "./SavedDataComparison.css";

type State = {
  report: ReviewReport;
  source: SavedComparisonSource;
  attempt: number;
  status: "loading" | "ready" | "failed";
  data?: SavedComparisonData;
};
// Handles Saved Data Comparison for this feature.
export function SavedDataComparison({
  report,
  source = savedComparisonSource,
  sourceOptions,
}: {
  report: ReviewReport;
  source?: SavedComparisonSource;
  sourceOptions?: ReactNode;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>();
  useEffect(() => {
    const controller = new AbortController();
    const base = { report, source, attempt };
    setState({ ...base, status: "loading" });
    Promise.resolve()
      .then(() => source(controller.signal))
      .then(
        (data) => {
          if (!controller.signal.aborted)
            setState({ ...base, status: "ready", data });
        },
        () => {
          if (!controller.signal.aborted)
            setState({ ...base, status: "failed" });
        },
      );
    return () => controller.abort();
  }, [report, source, attempt]);
  const current =
    state?.report === report &&
    state.source === source &&
    state.attempt === attempt
      ? state
      : undefined;
  const result = current?.data
    ? compareSavedData(report, current.data)
    : undefined;
  const available = result?.available ?? 0;
  const percent = available * 25;
  const loading = !current || current.status === "loading";
  const failed = current?.status === "failed";
  const partial =
    current?.data &&
    (!current.data.rainfall ||
      current.data.rainfall.status === "unavailable" ||
      current.data.rainfall.rainfallUnavailable ||
      !current.data.water ||
      current.data.water.status === "unavailable" ||
      current.data.water.riverUnavailable ||
      result?.checks[1].available === false);
  const label = `${available} of 4 inputs available for comparison`;
  return (
    <section
      className="ai-evidence-review ai-saved-comparison"
      aria-label="Monitoring evidence"
      aria-busy={loading}
    >
      <div className="ai-evidence-coverage">
        <header>
          <h2>Evidence coverage</h2>
          <strong>{percent}%</strong>
        </header>
        <div
          className="ai-evidence-track"
          role="progressbar"
          aria-label="Evidence coverage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={label}
        >
          {!loading && (
            <span
              key={`${attempt}-${report.location?.point?.lat}-${report.location?.point?.lng}`}
              className="ai-evidence-fill"
              style={{ "--evidence-coverage": available / 4 } as CSSProperties}
            />
          )}
        </div>
        <p aria-live="polite">{label}</p>
        {loading && <p role="status">Loading monitoring data…</p>}
        {failed && <p role="status">Monitoring data could not load.</p>}
      </div>
      {!loading && (
        <details className="ai-evidence-details">
          <summary>Show details</summary>
          <ul className="ai-evidence-findings">
            {(
              result?.checks ??
              [
                { kind: "location", title: "Location" },
                { kind: "warning", title: "Official warning" },
                { kind: "rainfall", title: "Rainfall" },
                { kind: "water_level", title: "Water level" },
              ].map((check) => ({
                ...check,
                available: false,
                detail: "Monitoring data unavailable.",
                sources: [],
              }))
            ).map((check) => (
              <li key={check.kind}>
                <header>
                  <strong>{check.title}</strong>
                  <span>{check.available ? "Available" : "Unavailable"}</span>
                </header>
                <p>{check.detail}</p>
              </li>
            ))}
          </ul>
          <p className="ai-muted">
            Nearby observations provide context; they do not measure water at
            the victim or prove a report.
          </p>
          <details className="ai-saved-sources">
            <summary>Sources</summary>
            {sourceOptions}
            <p>
              Coverage measures availability of the selected monitoring inputs,
              not report accuracy.
            </p>
            <p>
              Saved observations may be old or describe a different time from
              the SOS. Saved warning entries are not confirmation of an active
              warning. Gauge metres describe station datum, not household flood
              depth. This comparison does not change the saved assessment or
              approve reports.
            </p>
            <ul>
              {result?.checks.flatMap((check) =>
                check.sources.map((sourceText, index) => (
                  <li key={`${check.kind}-${index}`}>
                    <strong>{check.title}: </strong>
                    {sourceText}
                  </li>
                )),
              )}
            </ul>
            {!result?.checks.some((check) => check.sources.length) && (
              <p>No valid source metadata available.</p>
            )}
          </details>
        </details>
      )}
      {(failed || partial) && (
        <button
          type="button"
          className="ai-saved-retry"
          onClick={() => setAttempt((value) => value + 1)}
        >
          Retry monitoring data
        </button>
      )}
    </section>
  );
}

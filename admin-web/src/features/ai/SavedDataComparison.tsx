// UI component for Saved Data Comparison.
import { useEffect, useState, type ReactNode } from "react";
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
  simpleReview = false,
}: {
  report: ReviewReport;
  source?: SavedComparisonSource;
  sourceOptions?: ReactNode;
  simpleReview?: boolean;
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
  const checks =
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
    }));

  if (simpleReview) {
    return (
      <section
        className="ai-saved-comparison ai-saved-comparison-review"
        aria-label="Monitoring context"
        aria-busy={loading}
      >
        <h2>Monitoring context</h2>
        {sourceOptions}
        {loading && <p role="status">Loading monitoring data…</p>}
        {failed && <p role="status">Monitoring data could not load.</p>}
        {!loading && (
          <>
            <ul className="ai-evidence-findings">
              {checks.map((check) => (
                <li
                  key={check.kind}
                  data-available={check.available ? "true" : "false"}
                >
                  <header>
                    <strong>{check.title}</strong>
                    <span>
                      {check.available ? "Context available" : "Unavailable"}
                    </span>
                  </header>
                  <p>{check.detail}</p>
                  {!!check.sources.length && (
                    <details>
                      <summary>Source and time</summary>
                      <ul className="ai-evidence-sources">
                        {check.sources.map((sourceText, index) => (
                          <li key={`${check.kind}-${index}`}>{sourceText}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              ))}
            </ul>
            <p className="ai-saved-context-note">
              Monitoring provides context; it does not prove the report or
              measure water inside the home.
            </p>
          </>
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

  return (
    <section
      className="ai-evidence-review ai-saved-comparison"
      aria-label="Monitoring evidence"
      aria-busy={loading}
    >
      <div className="ai-evidence-coverage">
        <header><h2>Monitoring context</h2></header>
        {loading && <p role="status">Loading monitoring data…</p>}
        {failed && <p role="status">Monitoring data could not load.</p>}
      </div>
      {!loading && (
        <div className="ai-evidence-details">
          <ul className="ai-evidence-findings">
            {checks.map((check) => (
              <li key={check.kind}>
                <header>
                  <strong>{check.title}</strong>
                  <span>{check.available ? "Available" : "Unavailable"}</span>
                </header>
                <p>{check.detail}</p>
                {check.sources.map((sourceText, index) => (
                  <small key={`${check.kind}-${index}`}>{sourceText}</small>
                ))}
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
              These inputs provide context, not a measure of report accuracy.
            </p>
            <p>
              Saved observations may be old or describe a different time from
              the SOS. Saved warning entries are not confirmation of an active
              warning. Gauge metres describe station datum, not household flood
              depth. This comparison does not change the saved assessment or
              approve reports.
            </p>
            {!result?.checks.some((check) => check.sources.length) && (
              <p>No valid source metadata available.</p>
            )}
          </details>
        </div>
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

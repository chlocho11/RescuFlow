// UI component for Assessment Panel.
import { AssessmentFallback } from "./AssessmentFallback";
import { SavedDataComparison } from "./SavedDataComparison";
import { EvidenceReview } from "./EvidenceReview";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { loadAssessment, reviewResources } from "./assessmentData";
import type { Assessment } from "./assessmentData";
import {
  CaseDetails,
  MessageReview,
  OriginalReportDetails,
  type ReviewReport,
} from "./MessageReview";
import {
  PriorityComparison,
  PrioritySummary,
  type ReviewPriority,
} from "./PriorityReview";
import "./AssessmentPanel.css";

type PanelProps = {
  reference: string;
  report?: ReviewReport;
  priority?: ReviewPriority;
  attachments?: ReactNode;
  revision?: number;
  source?: typeof loadAssessment;
  initialEvidenceMode?: "saved" | "live";
  showPriority?: boolean;
  reviewLayout?: boolean;
};
// Handles Assessment Panel for this feature.
export function AssessmentPanel({
  reference,
  report,
  priority,
  attachments,
  revision = 0,
  source = loadAssessment,
  initialEvidenceMode = "saved",
  showPriority = true,
  reviewLayout = false,
}: PanelProps) {
  return (
    <AssessmentContent
      key={`${reference}:${revision}`}
      reference={reference}
      report={report}
      priority={priority}
      attachments={attachments}
      source={source}
      initialEvidenceMode={initialEvidenceMode}
      showPriority={showPriority}
      reviewLayout={reviewLayout}
    />
  );
}
// Handles Lines for this feature.
function Lines({ items }: { items: string[] }) {
  return items.length ? (
    <ul>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  ) : (
    <p className="ai-muted">None provided.</p>
  );
}
// Handles Sources for this feature.
function Sources({
  ids,
  excerpts = [],
}: {
  ids: string[];
  excerpts?: string[];
}) {
  return (
    <div className="ai-sources">
      {excerpts.map((quote, i) => (
        <blockquote key={i}>{quote}</blockquote>
      ))}
      {ids.length > 0 && <small>Evidence: {ids.join(", ")}</small>}
    </div>
  );
}
// Handles Assessment Content for this feature.
function AssessmentContent({
  reference,
  report,
  priority,
  attachments,
  source,
  initialEvidenceMode = "saved",
  showPriority = true,
  reviewLayout = false,
}: Omit<PanelProps, "source"> & { source: typeof loadAssessment }) {
  const [evidenceMode, setEvidenceMode] = useState(initialEvidenceMode);
  const [data, setData] = useState<Assessment>();
  const [loadError, setLoadError] = useState(false);
  const [refresh, setRefresh] = useState(0),
    [busy, setBusy] = useState(false),
    [reviewError, setReviewError] = useState(""),
    [note, setNote] = useState("");
  const noteId = useId();
  useEffect(() => {
    let disposed = false,
      pending = false,
      inFlight = false;
    let pollTimer: number | undefined, timeoutTimer: number | undefined;
    let request: AbortController | undefined;
    // Handles active for this feature.
    const active = () =>
      document.visibilityState !== "hidden" && navigator.onLine !== false;
    // Handles clear Poll for this feature.
    const clearPoll = () => {
      window.clearTimeout(pollTimer);
      pollTimer = undefined;
    };
    // Handles unavailable for this feature.
    function unavailable() {
      pending = false;
      setLoadError(true);
      setData({ state: "unavailable" });
    }
    // Handles read for this feature.
    async function read() {
      if (disposed || inFlight) return;
      clearPoll();
      inFlight = true;
      const controller = new AbortController();
      request = controller;
      timeoutTimer = window.setTimeout(() => {
        controller.abort();
        if (!disposed) {
          inFlight = false;
          unavailable();
        }
      }, 12_000);
      try {
        const result = await source(reference, controller.signal);
        if (disposed || controller.signal.aborted) return;
        setLoadError(false);
        setData(result);
        pending = result.state === "queued" || result.state === "processing";
      } catch {
        if (!disposed && !controller.signal.aborted) unavailable();
      } finally {
        // A timed-out request may resolve after a manual refresh has started.
        if (request === controller) {
          window.clearTimeout(timeoutTimer);
          inFlight = false;
          if (!disposed && pending && active())
            pollTimer = window.setTimeout(() => void read(), 15_000);
        }
      }
    }
    // Handles recover for this feature.
    function recover() {
      if (!active()) {
        clearPoll();
        return;
      }
      if (pending) void read();
    }
    document.addEventListener("visibilitychange", recover);
    window.addEventListener("online", recover);
    window.addEventListener("offline", recover);
    void read();
    return () => {
      disposed = true;
      clearPoll();
      window.clearTimeout(timeoutTimer);
      request?.abort();
      document.removeEventListener("visibilitychange", recover);
      window.removeEventListener("online", recover);
      window.removeEventListener("offline", recover);
    };
  }, [reference, refresh, source]);
  const reviewLifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    reviewLifetime.current = controller;
    return () => controller.abort();
  }, []);
  // Handles review for this feature.
  async function review() {
    if (!data || data.state !== "succeeded" || data.evidence_stale || busy)
      return;
    const reviewController = reviewLifetime.current;
    if (!reviewController || reviewController.signal.aborted) return;
    setBusy(true);
    setReviewError("");
    try {
      await reviewResources(
        data.assessment_id,
        note,
        AbortSignal.any([reviewController.signal, AbortSignal.timeout(12_000)]),
      );
      if (!reviewController.signal.aborted) {
        const latest = await loadAssessment(
          reference,
          AbortSignal.any([
            reviewController.signal,
            AbortSignal.timeout(12_000),
          ]),
        );
        if (!reviewController.signal.aborted) setData(latest);
      }
    } catch {
      if (!reviewController.signal.aborted)
        setReviewError(
          "Resource review could not be confirmed. Refresh the assessment before retrying.",
        );
    } finally {
      if (!reviewController.signal.aborted) setBusy(false);
    }
  }
  const sourceOptions = report && (
    <div className="ai-evidence-mode" role="group" aria-label="Evidence source">
      <button
        type="button"
        aria-pressed={evidenceMode === "saved"}
        onClick={() => setEvidenceMode("saved")}
      >
        Saved monitoring
      </button>
      <button
        type="button"
        aria-pressed={evidenceMode === "live"}
        onClick={() => setEvidenceMode("live")}
      >
        At SOS submission
      </button>
    </div>
  );
  const ready = data?.state === "succeeded" ? data : undefined;
  const conciseReview = reviewLayout && !!report;
  const unavailableMessage =
    data?.state === "queued"
      ? "AI analysis is queued. The original report is still available below."
      : data?.state === "processing"
        ? "AI analysis is in progress. The original report is still available below."
        : data?.state === "failed" || data?.state === "unavailable" || loadError
          ? "AI-cleaned message is unavailable. Review the submitted details below."
          : "Loading the AI-cleaned message…";
  return (
    <section
      className={`ai-assessment${conciseReview ? " ai-assessment-review" : ""}`}
      aria-label="AI case assessment"
    >
      {conciseReview &&
        (ready ? (
          <MessageReview
            report={report}
            assessment={ready.assessment}
            showOriginal={false}
          />
        ) : (
          <section
            className="ai-message-review ai-cleaned ai-cleaned-unavailable"
            aria-label="Cleaned message"
          >
            <h2>AI-cleaned message</h2>
            <p role="status">{unavailableMessage}</p>
            {(loadError ||
              data?.state === "failed" ||
              data?.state === "unavailable") && (
              <button
                type="button"
                className="ai-review-retry"
                onClick={() => setRefresh((value) => value + 1)}
              >
                Retry AI analysis
              </button>
            )}
          </section>
        ))}
      {conciseReview && <PrioritySummary level={priority?.level} />}
      {!conciseReview && showPriority && (
        <PriorityComparison reported={report?.reportedUrgency} {...priority} />
      )}
      {report && (
        <CaseDetails report={report} assessment={ready?.assessment} />
      )}
      {report && evidenceMode === "saved" ? (
        <SavedDataComparison
          report={report}
          sourceOptions={sourceOptions}
          simpleReview={conciseReview}
        />
      ) : (
        <EvidenceReview
          sourceOptions={sourceOptions}
          checks={ready?.evidence_bundle.checks}
          simpleReview={conciseReview}
          availability={
            ready
              ? undefined
              : !data || data.state === "queued" || data.state === "processing"
                ? "pending"
                : "unavailable"
          }
          context={
            ready && (
              <>
                <div className="ai-evidence-limitations">
                  <h4>Limitations</h4>
                  {ready.evidence_stale && (
                    <p className="ai-caution">
                      Evidence is outdated. Treat this as a historical
                      assessment; resource review is unavailable.
                    </p>
                  )}
                  <Lines
                    items={[
                      ...new Set([
                        ...ready.assessment.limitations,
                        ...ready.evidence_bundle.limitations,
                      ]),
                    ]}
                  />
                </div>
                <details>
                  <summary>Flood context and sources</summary>
                  {ready.assessment.context_assessment.length === 0 && (
                    <p>No location context available.</p>
                  )}
                  {ready.assessment.context_assessment.map((item, i) => (
                    <div className="ai-entry" key={i}>
                      <p>{item.statement}</p>
                      <Sources ids={item.evidence_ids} />
                    </div>
                  ))}
                  {ready.evidence_bundle.items.map((item) => (
                    <div className="ai-entry" key={item.id}>
                      <h4>
                        {item.source} ·{" "}
                        {item.kind === "forecast"
                          ? "Forecast"
                          : item.kind.replaceAll("_", " ")}
                      </h4>
                      {item.historical && (
                        <p className="ai-caution">Historical reading</p>
                      )}
                      <p>Evidence: {item.id}</p>
                      <p>
                        {item.value ?? "Value unavailable"} {item.unit ?? ""}
                      </p>
                      <small>
                        {item.scope ?? "Coverage unavailable"}
                        <br />
                        Observed: {item.observed_at ?? "Not supplied"}
                        <br />
                        Issued: {item.issued_at ?? "Not supplied"}
                        <br />
                        Fetched: {item.fetched_at}
                        <br />
                        Valid until: {item.valid_until ?? "Not supplied"}
                      </small>
                    </div>
                  ))}
                </details>
                <details>
                  <summary>Reported facts and evidence</summary>
                  {ready.assessment.reported_facts.map((item, i) => (
                    <div className="ai-entry" key={i}>
                      <h4>{item.field}</h4>
                      <p>{item.value}</p>
                      <Sources
                        ids={item.evidence_ids}
                        excerpts={item.excerpts}
                      />
                    </div>
                  ))}
                  {ready.assessment.conflicts.map((item, i) => (
                    <div className="ai-entry" key={i}>
                      <h4>{item.field}</h4>
                      <p>{item.description}</p>
                      <Sources
                        ids={item.evidence_ids}
                        excerpts={item.excerpts}
                      />
                    </div>
                  ))}
                  <h4>Unknown information</h4>
                  <Lines items={ready.assessment.unknowns} />
                </details>
                <details>
                  <summary>Generation details</summary>
                  {ready.provenance.extraction_contract && (
                    <p>
                      Extraction contract:{" "}
                      {ready.provenance.extraction_contract}
                    </p>
                  )}
                  <p>
                    {ready.provenance.provider} · {ready.provenance.model}
                  </p>
                  <p>
                    Generated:{" "}
                    <time dateTime={ready.provenance.generated_at}>
                      {ready.provenance.generated_at}
                    </time>
                  </p>
                  <p>
                    Report version {ready.input_version} · Schema{" "}
                    {ready.provenance.schema_version} · Prompt{" "}
                    {ready.provenance.prompt_version}
                  </p>
                  <p>
                    Duration: {ready.provenance.duration_ms} ms · Tokens:{" "}
                    {ready.provenance.token_usage.total_tokens ?? "Unavailable"}
                  </p>
                  <small>Input hash: {ready.provenance.input_hash}</small>
                </details>
              </>
            )
          }
        />
      )}
      {!conciseReview && !data && <p role="status">Loading AI assessment…</p>}
      {!conciseReview && data?.state === "queued" && (
        <p role="status">
          Assessment queued. The original report can still be reviewed.
        </p>
      )}
      {!conciseReview && data?.state === "processing" && (
        <p role="status">
          Assessment processing. The original report can still be reviewed.
        </p>
      )}
      {!conciseReview && data?.state === "failed" && (
        <p role="status">
          {data.error_code === "invalid_output"
            ? "Automatic analysis did not produce a validated result."
            : "AI assessment unavailable because processing failed."}{" "}
          Continue reviewing the original report.
        </p>
      )}
      {!conciseReview && data?.state === "unavailable" && (
        <p role="status">
          {loadError
            ? "AI assessment unavailable: it could not be loaded. Retry loading to try again."
            : "AI assessment unavailable."}{" "}
          Continue reviewing the original report.
        </p>
      )}
      {!conciseReview &&
        report &&
        (loadError ||
          data?.state === "failed" ||
          data?.state === "unavailable") && (
          <AssessmentFallback report={report} />
        )}
      {!conciseReview &&
        ready &&
        ready.assessment.resource_recommendations.length > 0 && (
          <section
            className="ai-volunteer-suggestions"
            aria-label="Resource review"
          >
          <h2>Volunteer suggestions</h2>
          <p className="ai-muted">
            For Admin review before sharing with the assigned Volunteer.
          </p>
          {ready.assessment.resource_recommendations.map((item, i) => (
            <div className="ai-entry" key={i}>
              <h3>{item.resource}</h3>
              <p>{item.reason}</p>
              <details>
                <summary>Supporting message</summary>
                <Sources ids={item.evidence_ids} excerpts={item.excerpts} />
              </details>
              <p className="ai-muted">
                {item.confirmation_needed
                  ? "Confirm suitability and availability with the response team."
                  : "Follow response-team procedures."}
              </p>
            </div>
          ))}
          {ready.resources_reviewed ? (
            <p role="status">Resources reviewed for this assessment.</p>
          ) : ready.evidence_stale &&
            ready.assessment.resource_recommendations.length > 0 ? (
            <p className="ai-muted">
              Historical assessment. Suggestions cannot be shared until current
              evidence is reviewed.
            </p>
          ) : (
            ready.assessment.resource_recommendations.length > 0 && (
              <div className="ai-review">
                <label htmlFor={noteId}>Resource review note</label>
                <textarea
                  id={noteId}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={1000}
                  disabled={busy}
                  rows={2}
                />
                <p className="ai-muted">
                  Confirming shares these suggestions with the assigned
                  Volunteer. SOS approval is a separate action.
                </p>
                <button
                  type="button"
                  onClick={() => void review()}
                  disabled={busy}
                >
                  {busy ? "Confirming review…" : "Confirm resource review"}
                </button>
              </div>
            )
          )}
          {reviewError && <p role="alert">{reviewError}</p>}
          </section>
        )}
      {!conciseReview &&
        (loadError ||
          data?.state === "failed" ||
          data?.state === "unavailable") && (
          <button
            type="button"
            className="ai-refresh"
            onClick={() => {
              setReviewError("");
              setRefresh((value) => value + 1);
            }}
            disabled={busy}
          >
            Retry loading
          </button>
        )}
      {!conciseReview && ready ? (
        report ? (
          <MessageReview report={report} assessment={ready.assessment} />
        ) : (
          <section className="ai-message-review" aria-label="Cleaned message">
            <div className="ai-cleaned">
              <h2>Cleaned message</h2>
              <p>{ready.assessment.summary}</p>
            </div>
          </section>
        )
      ) : (
        !conciseReview &&
        report && (
          <section className="ai-message-review" aria-label="Original message">
            <details>
              <summary>View original message</summary>
              <p className="ai-original">
                {report.description || "No message supplied."}
              </p>
            </details>
          </section>
        )
      )}
      {conciseReview && report && (
        <OriginalReportDetails report={report}>
          {attachments}
        </OriginalReportDetails>
      )}
    </section>
  );
}

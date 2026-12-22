// UI component for Panic Review Preview.
import { useState } from "react";
import { AssessmentPanel } from "../features/ai/AssessmentPanel";
import { parseAssessment } from "../features/ai/assessmentData";
import missionReview from "../../../dev-mocks/message-mission-reviewed.json";
import coverageReview from "../../../dev-mocks/coverage-synthetic-review.json";
import secondLive from "../../../dev-mocks/first-02-saved-live.json";
import thirdLive from "../../../dev-mocks/first-03-saved-live.json";
import thirdReview from "../../../ai-service/evaluation/first-03-review.json";
import thirdRetry from "../../../dev-mocks/first-03-saved-retry.json";
import fourthLive from "../../../dev-mocks/first-04-saved-live.json";
import { EvidenceReview } from "../features/ai/EvidenceReview";
import { AiAssistedReview } from "../features/ai/AiAssistedReview";
import type { EvidenceCheck } from "../features/ai/EvidenceReview";
import { parseEvidenceChecks } from "../features/ai/assessmentData";
import snapshotExamples from "../../../dev-mocks/panic-evidence.json";
import {
  CaseDetails,
  MessageReview,
  type ReviewReport,
} from "../features/ai/MessageReview";
import fixture from "../../../dev-mocks/panic-review.json";
import firstLiveCases from "../../../ai-service/evaluation/first-live.json";
import corrected from "../../../dev-mocks/first-01-corrected.json";
import replay from "../../../dev-mocks/first-01-simple-replay.json";
import savedMessage from "../../../dev-mocks/first-01-saved-message.json";
import batch from "../../../dev-mocks/first-batch-offline.json";
import rerun from "../../../ai-service/evaluation/first-01-rerun-review.json";
import "../features/ai/AssessmentPanel.css";

import {
  PriorityComparison,
  PrioritySelection,
  type AssignedPriority,
} from "../features/ai/PriorityReview";
// Handles mission Source for this feature.
const missionSource = async () =>
  parseAssessment(missionReview.high_case.assessment);
// Handles coverage Source for this feature.
const coverageSource = async () => parseAssessment(coverageReview.assessment);
// Handles second Live Source for this feature.
const secondLiveSource = async () => parseAssessment(secondLive.assessment);
// Handles third Live Source for this feature.
const thirdLiveSource = async () => parseAssessment(thirdLive.assessment);
// Handles third Retry Source for this feature.
const thirdRetrySource = async () => parseAssessment(thirdRetry.assessment);
// Handles fourth Live Source for this feature.
const fourthLiveSource = async () => parseAssessment(fourthLive.assessment);

export default function PanicReviewPreview() {
  const [snapshot, setSnapshot] = useState("example");
  const [override, setOverride] = useState<AssignedPriority | "">("");
  const [reason, setReason] = useState("");
  if (new URLSearchParams(window.location.search).get("case") === "review-example") {
    const coverage = { usable: true, checked_at: "2026-12-01T00:00:00Z", valid_until: "2026-12-01T01:00:00Z", reason: "Source checked", sources: [{ name: "Monitoring", timestamp: "2026-12-01T00:00:00Z" }] };
    const checks: EvidenceCheck[] = [
      { kind: "rainfall", status: "insufficient", detail: "0 mm/hour measured nearby", sources: [], coverage },
      { kind: "water_level", status: "insufficient", detail: "0.5 m measured nearby · below station warning level 2 m", sources: [], coverage },
      { kind: "warning", status: "insufficient", detail: "No active official warning matched Klang at SOS submission.", sources: [], coverage },
    ];
    return <main className="admin-content" style={{ maxWidth: "60rem", marginInline: "auto" }}>
      <h1>SOS Review</h1>
      <AiAssistedReview checks={checks} aiState="ready" action="contact_citizen" />
    </main>;
  }
  if (new URLSearchParams(window.location.search).get("case") === "COVERAGE") {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>Evidence coverage</h1>
        <p>
          Captured synthetic source snapshot · Freshness expires normally · No
          provider call
        </p>
        <AssessmentPanel
          reference="synthetic-coverage"
          source={coverageSource}
          report={coverageReview.original}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") === "FIRST-04-live"
  ) {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>FIRST-04 · Actual model output</h1>
        <p>
          Captured summary preserved · Source attribution and categories
          corrected offline
        </p>
        <p>Synthetic SOS and monitoring snapshot · Local database replay</p>
        <AssessmentPanel
          reference="synthetic-first04-live"
          source={fourthLiveSource}
          report={fourthLive.original}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") === "FIRST-03-retry"
  ) {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>FIRST-03 · Actual retry output</h1>
        <p>
          Content review passed · Evidence quotation formatting corrected
          offline
        </p>
        <p>
          Captured model wording · Synthetic SOS and monitoring snapshot · Local
          database replay
        </p>
        <AssessmentPanel
          reference="synthetic-first03-retry"
          source={thirdRetrySource}
          report={thirdRetry.original}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") === "FIRST-03-live"
  ) {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>FIRST-03 · Actual model output</h1>
        <p>
          Captured live response · Synthetic SOS and monitoring snapshot · Local
          database replay
        </p>
        <section
          className="admin-priority-panel"
          aria-label="Evaluation result"
        >
          <h2>Content review failed</h2>
          <p>{thirdReview.reason}</p>
          <p>
            Automated validation passed. The model wording below is preserved
            for review.
          </p>
        </section>
        <AssessmentPanel
          reference="synthetic-first03-live"
          source={thirdLiveSource}
          report={thirdLive.original}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") === "FIRST-02-live"
  ) {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>FIRST-02 · Actual model output</h1>
        <p>
          Captured live response · Synthetic SOS and monitoring snapshot · Local
          database replay
        </p>
        <AssessmentPanel
          reference="synthetic-first02-live"
          source={secondLiveSource}
          report={secondLive.original}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") ===
    "MISSION-reviewed"
  ) {
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>Reviewed mission preparation</h1>
        <p>Captured synthetic database result · No live model call</p>
        <AssessmentPanel
          reference="synthetic-mission"
          source={missionSource}
          report={missionReview.high_case.original}
          priority={{
            level: missionReview.cases[0].priority as AssignedPriority,
            reason: "The message reports being trapped by floodwater.",
            reviewed: true,
          }}
        />
      </main>
    );
  }
  if (
    new URLSearchParams(window.location.search).get("case") === "FIRST-01-live"
  ) {
    const form = firstLiveCases.find(
      (entry) => entry.id === rerun.case,
    )!.report;
    return (
      <main
        className="admin-content"
        style={{ maxWidth: "60rem", marginInline: "auto" }}
      >
        <h1>FIRST-01 · Live evaluation</h1>
        <section className="ai-message-review">
          <h2>Assessment rejected</h2>
          <p>
            The model copied the mixed-language report. No cleaned English
            message was accepted.
          </p>
          <div className="ai-cleaned">
            <h3>Actual returned summary</h3>
            <p>{rerun.returned_summary}</p>
          </div>
          <h3>Water depth</h3>
          <dl className="ai-rescue-details">
            <div>
              <dt>Message depth returned by model</dt>
              <dd>{rerun.returned_water_level}</dd>
            </div>
            <div>
              <dt>Form selection</dt>
              <dd>{form.water_level}</dd>
            </div>
          </dl>
          <p>
            Reviewer interpretation: the message says the water reached knee
            level, within the selected range.
          </p>
        </section>
      </main>
    );
  }
  const selected = new URLSearchParams(window.location.search).get("case");
  const savedReplay = selected === "FIRST-01-saved";
  const liveReplay = selected === "FIRST-01-simple-live";
  const batchCase =
    selected && Object.hasOwn(batch, selected)
      ? (selected as keyof typeof batch)
      : null;
  const first = firstLiveCases.find(
    (entry) => entry.id === (liveReplay || savedReplay ? "FIRST-01" : selected),
  );
  const priority =
    first && first.report.emergency !== "Trapped by floodwater"
      ? "unassessed"
      : "high";
  const assessment = savedReplay
    ? savedMessage.assessment.assessment
    : liveReplay
      ? replay
      : batchCase
        ? batch[batchCase]
        : first
          ? corrected
          : fixture.assessment;
  const {
    description,
    people,
    emergency,
    water_level,
    extra_help,
    reported_urgency,
  } = first?.report ?? fixture.report;
  const report: ReviewReport = savedReplay
    ? savedMessage.original
    : {
        description,
        people,
        emergency,
        waterLevel: water_level,
        extraHelp: extra_help,
        reportedUrgency: reported_urgency,
      };
  return (
    <main
      className="admin-content"
      style={{ maxWidth: "60rem", marginInline: "auto" }}
    >
      <header>
        <h1>SOS review</h1>
        <p>
          {savedReplay
            ? "FIRST-01 · Saved synthetic SOS · Recorded model response replayed through worker and database"
            : liveReplay
              ? "FIRST-01 · Live response rejected at submission · Offline replay passed"
              : batchCase
                ? `${batchCase} · Controlled offline example · Model inference pending`
                : first
                  ? "FIRST-01 · Offline message extraction and app comparison"
                  : "Local pilot · Synthetic report, simulated monitoring data and controlled AI response"}
        </p>
        {!first && (
          <label>
            Monitoring snapshot{" "}
            <select
              value={snapshot}
              onChange={(e) => setSnapshot(e.target.value)}
            >
              <option value="example">Example observations</option>
              <option value="missing">No monitoring data</option>
            </select>
          </label>
        )}
      </header>
      <PriorityComparison
        reported={report.reportedUrgency}
        level={priority}
        reason={
          priority === "high"
            ? "The Citizen selected \u201cTrapped by floodwater\u201d."
            : "This controlled example has no confirmed priority assessment."
        }
      />
      <section className="ai-assessment" aria-label="AI case assessment">
        <CaseDetails report={report} assessment={assessment} />
        {savedReplay && (
          <EvidenceReview
            checks={parseEvidenceChecks(
              savedMessage.assessment.evidence_bundle.checks,
            )}
          />
        )}
        {first && !savedReplay && <EvidenceReview availability="unavailable" />}
        {!first && (
          <EvidenceReview
            checks={parseEvidenceChecks(
              snapshot === "missing"
                ? snapshotExamples.unavailable_checks
                : snapshotExamples.checks,
            )}
          />
        )}
        <MessageReview report={report} assessment={assessment} />
      </section>
      <section
        className="admin-priority-panel"
        aria-label="Preview review controls"
      >
        <h2>Review decision</h2>
        <PrioritySelection
          level={priority}
          value={override}
          reason={reason}
          disabled={false}
          onChange={(value) => {
            setOverride(value);
            setReason("");
          }}
          onReason={setReason}
        />
      </section>
    </main>
  );
}

import { useState } from "react";
import { EvidenceReview } from "../features/ai/EvidenceReview";
import { parseEvidenceChecks } from "../features/ai/assessmentData";
import snapshotExamples from "../../../dev-mocks/panic-evidence.json";
import { MessageReview, type ReviewReport } from "../features/ai/MessageReview";
import fixture from "../../../dev-mocks/panic-review.json";
import firstLiveCases from "../../../ai-service/evaluation/first-live.json";
import corrected from "../../../dev-mocks/first-01-corrected.json";
import "../features/ai/AssessmentPanel.css";

import { PriorityPanel, PrioritySelection, type AssignedPriority } from "../features/ai/PriorityReview";

export default function PanicReviewPreview() {
  const [snapshot, setSnapshot] = useState("example");
  const [override, setOverride] = useState<AssignedPriority | "">("");
  const [reason, setReason] = useState("");
  const first = new URLSearchParams(window.location.search).get("case") === "FIRST-01"
    ? firstLiveCases.find(entry => entry.id === "FIRST-01") : undefined;
  const { description, people, emergency, water_level, extra_help, reported_urgency } = first?.report ?? fixture.report;
  const report: ReviewReport = { description, people, emergency, waterLevel: water_level,
    extraHelp: extra_help, reportedUrgency: reported_urgency };
  return <main className="admin-content" style={{ maxWidth: "60rem", marginInline: "auto" }}>
    <header>
      <h1>SOS review</h1>
      <p>{first ? "FIRST-01 · Corrected offline example" : "Local pilot · Synthetic report, simulated monitoring data and controlled AI response"}</p>
      {!first && <label>Monitoring snapshot <select value={snapshot} onChange={e => setSnapshot(e.target.value)}>
        <option value="example">Example observations</option><option value="missing">No monitoring data</option>
      </select></label>}
    </header>
    <PriorityPanel level="high" reason={"The Citizen selected \u201cTrapped by floodwater\u201d."} />
    <section className="ai-assessment" aria-label="AI case assessment">
      <MessageReview report={report} assessment={first ? corrected : fixture.assessment} />
      {!first && <EvidenceReview checks={parseEvidenceChecks(snapshot === "missing" ? snapshotExamples.unavailable_checks : snapshotExamples.checks)} />}
    </section>
    <section className="admin-priority-panel" aria-label="Preview review controls">
      <h2>Review decision</h2>
      <PrioritySelection level="high" value={override} reason={reason} disabled={false}
        onChange={value => { setOverride(value); setReason(""); }} onReason={setReason} />
    </section>
  </main>;
}

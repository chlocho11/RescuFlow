import { useState } from "react";
import { EvidenceReview } from "../features/ai/EvidenceReview";
import { parseEvidenceChecks } from "../features/ai/assessmentData";
import snapshotExamples from "../../../dev-mocks/panic-evidence.json";
import { MessageReview, type ReviewReport } from "../features/ai/MessageReview";
import fixture from "../../../dev-mocks/panic-review.json";
import "../features/ai/AssessmentPanel.css";

const { description, people, emergency, water_level, extra_help, reported_urgency } = fixture.report;
const report: ReviewReport = {
  description, people, emergency, waterLevel: water_level, extraHelp: extra_help, reportedUrgency: reported_urgency,
};

export default function PanicReviewPreview() {
  const [snapshot, setSnapshot] = useState("example");
  return <main className="admin-content" style={{ maxWidth: "60rem", marginInline: "auto" }}>
    <header>
      <h1>SOS review</h1>
      <p>Local pilot · Synthetic report, simulated monitoring data and controlled AI response</p>
      <label>Monitoring snapshot <select value={snapshot} onChange={e => setSnapshot(e.target.value)}>
        <option value="example">Example observations</option><option value="missing">No monitoring data</option>
      </select></label>
    </header>
    <section className="ai-assessment" aria-label="AI case assessment">
      <MessageReview report={report} assessment={fixture.assessment} />
      <EvidenceReview checks={parseEvidenceChecks(snapshot === "missing" ? snapshotExamples.unavailable_checks : snapshotExamples.checks)} />
    </section>
  </main>;
}

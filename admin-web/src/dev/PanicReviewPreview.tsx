import { useState } from "react";
import { EvidenceReview } from "../features/ai/EvidenceReview";
import { LandmarkReview, parseLandmarkCheck } from "../features/ai/LandmarkReview";
import landmarks from "../../../dev-mocks/kk-landmarks.json";
import { useSearchParams } from "react-router";
import { parseEvidenceChecks } from "../features/ai/assessmentData";
import snapshotExamples from "../../../dev-mocks/panic-evidence.json";
import { MessageReview, type ReviewReport } from "../features/ai/MessageReview";
import fixture from "../../../dev-mocks/panic-review.json";
import "../features/ai/AssessmentPanel.css";

import { PriorityPanel, PrioritySelection, type AssignedPriority } from "../features/ai/PriorityReview";

const { description, people, emergency, water_level, extra_help, reported_urgency } = fixture.report;
const report: ReviewReport = {
  description, people, emergency, waterLevel: water_level, extraHelp: extra_help, reportedUrgency: reported_urgency,
};

export default function PanicReviewPreview() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("landmark");
  const scenario = requested === "one" || requested === "multiple" ? requested : "none";
  const [snapshot, setSnapshot] = useState("example");
  const [override, setOverride] = useState<AssignedPriority | "">("");
  const [reason, setReason] = useState("");
  return <main className="admin-content" style={{ maxWidth: "60rem", marginInline: "auto" }}>
    <header>
      <h1>SOS review</h1>
      <p>Local pilot · Synthetic report, simulated monitoring data and controlled AI response</p>
      <label>Monitoring snapshot <select value={snapshot} onChange={e => setSnapshot(e.target.value)}>
        <option value="example">Example observations</option><option value="missing">No monitoring data</option>
      </select></label>
      <label>Simulated branch lookup <select value={scenario} onChange={event => {
        const updated = new URLSearchParams(params);
        updated.set("landmark", event.target.value);
        setParams(updated, { replace: true });
      }}><option value="one">One nearby branch</option><option value="multiple">Multiple nearby branches</option><option value="none">No nearby match</option></select></label>
    </header>
    <PriorityPanel level="high" reason={"The Citizen selected \u201cTrapped by floodwater\u201d."} />
    <section className="ai-assessment" aria-label="AI case assessment">
      <MessageReview report={report} assessment={fixture.assessment} />
      <LandmarkReview check={parseLandmarkCheck(landmarks[scenario])} />
      <EvidenceReview checks={parseEvidenceChecks(snapshot === "missing" ? snapshotExamples.unavailable_checks : snapshotExamples.checks)} />
    </section>
    <section className="admin-priority-panel" aria-label="Preview review controls">
      <h2>Review decision</h2>
      <PrioritySelection level="high" value={override} reason={reason} disabled={false}
        onChange={value => { setOverride(value); setReason(""); }} onReason={setReason} />
    </section>
  </main>;
}

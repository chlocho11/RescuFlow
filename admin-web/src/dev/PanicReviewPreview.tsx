import { MessageReview, type ReviewReport } from "../features/ai/MessageReview";
import fixture from "../../../dev-mocks/panic-review.json";
import "../features/ai/AssessmentPanel.css";

const { description, people, emergency, water_level, extra_help, reported_urgency } = fixture.report;
const report: ReviewReport = {
  description, people, emergency, waterLevel: water_level, extraHelp: extra_help, reportedUrgency: reported_urgency,
};

export default function PanicReviewPreview() {
  return <main className="admin-content" style={{ maxWidth: "60rem", marginInline: "auto" }}>
    <header>
      <h1>SOS review</h1>
      <p>Local pilot · Synthetic report and controlled AI response</p>
    </header>
    <section className="ai-assessment" aria-label="AI case assessment">
      <MessageReview report={report} assessment={fixture.assessment} />
    </section>
  </main>;
}

// UI component for Assessment Fallback.
import type { ReviewReport } from "./MessageReview";
import { floodSafetyReminders } from "../../../../user-web/src/features/mission-resources/safetyGuidance";

/** General reminders selected from submitted fields; never fabricated AI output. */
// Handles Assessment Fallback for this feature.
export function AssessmentFallback({ report }: { report: ReviewReport }) {
  const reminders = floodSafetyReminders(report);
  return (
    <section className="ai-volunteer-suggestions" aria-label="Safety reminders">
      <h2>Safety reminders</h2>
      <ul>
        {reminders.map((reminder) => (
          <li key={reminder}>{reminder}</li>
        ))}
      </ul>
      <p className="ai-muted">Based on submitted details. For Admin review.</p>
    </section>
  );
}

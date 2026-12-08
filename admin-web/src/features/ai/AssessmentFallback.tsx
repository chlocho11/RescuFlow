import type { ReviewReport } from './MessageReview';
import { floodSafetyReminders } from '../../../../user-web/src/features/mission-resources/safetyGuidance';

/** General reminders selected from submitted fields; never fabricated AI output. */
export function AssessmentFallback({ report }: { report: ReviewReport }) {
  const reminders = floodSafetyReminders(report);
  return <section className="ai-volunteer-suggestions" aria-label="Rules-based fallback">
    <h2>Rules-based fallback</h2>
    <p>Automatic analysis is unavailable. Case details use the Citizen’s original selections.</p>
    <h3>Volunteer preparation</h3>
    <ul>{reminders.map(reminder => <li key={reminder}>{reminder}</li>)}</ul>
    <p className="ai-muted">General safety reminders for Admin review. No translation or additional facts have been generated.</p>
  </section>;
}

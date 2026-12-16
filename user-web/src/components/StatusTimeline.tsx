// UI component for Status Timeline.
import { missionStatusLabel } from "./missionStatusLabel";

// Handles Status Timeline for this feature.
export function StatusTimeline({
  events,
  formatTime,
}: {
  events: { label: string; at?: string; confirmed?: boolean }[];
  formatTime(value: string): string;
}) {
  const current = events.reduce(
    (latest, event, index) => (event.at || event.confirmed ? index : latest),
    -1,
  );
  return (
    <section className="tracking-timeline-box" aria-label="Status timeline">
      <h3>Status timeline</h3>
      <ol>
        {events.map((event, index) => (
          <li
            key={`${event.label}-${index}`}
            className={
              event.at || event.confirmed ? "is-confirmed" : "is-pending"
            }
            aria-current={index === current ? "step" : undefined}
          >
            <strong>{missionStatusLabel(event.label)}</strong>
            <small>
              {event.at
                ? formatTime(event.at)
                : event.confirmed
                  ? "Confirmed"
                  : "Pending"}
            </small>
          </li>
        ))}
      </ol>
    </section>
  );
}

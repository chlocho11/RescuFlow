import { missionStatusLabel } from "./missionStatusLabel";

export function StatusTimeline({ events, formatTime }: { events: { label: string; at?: string }[]; formatTime(value: string): string }) {
  return <section className="tracking-timeline-box" aria-label="Status timeline"><h3>Status timeline</h3><ol>{events.map((event, index) => <li key={`${event.label}-${index}`} className={event.at ? "is-confirmed" : "is-pending"}><strong>{missionStatusLabel(event.label)}</strong><small>{event.at ? formatTime(event.at) : "Pending"}</small></li>)}</ol></section>;
}

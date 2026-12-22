const steps = [
  ["assigned", "Assigned"],
  ["en_route", "En route"],
  ["assistance_in_progress", "Assistance in progress"],
  ["completed", "Completed"],
] as const;

export function MissionProgress({ status, volunteerName }: {
  status: string;
  volunteerName?: string;
}) {
  const current = steps.findIndex(([value]) => value === status);
  return <section className="rf-section mission-progress" aria-label="Mission progress">
    <div className="rf-section-title"><h2>Mission progress</h2><p className="mission-progress-volunteer"><strong>Volunteer:</strong> {volunteerName || "Name unavailable"}</p></div>
    <div className="rf-section-body">{current < 0 ? <p>Mission progress unavailable.</p> : <ol>
      {steps.map(([value, label], index) => <li key={value} data-state={index < current ? "done" : index === current ? "current" : "upcoming"} aria-current={index === current ? "step" : undefined}>
        <span aria-hidden="true">{index < current ? "✓" : index === current ? "●" : "○"}</span>{label}
      </li>)}
    </ol>}</div>
  </section>;
}

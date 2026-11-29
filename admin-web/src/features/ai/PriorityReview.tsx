const priorityLabels = {
  high: "High", medium: "Medium", low: "Low", unassessed: "Needs Admin review",
};
export type Priority = keyof typeof priorityLabels;
export type AssignedPriority = Exclude<Priority, "unassessed">;

export function PriorityBadge({ level, reviewed = false }: { level?: Priority | null; reviewed?: boolean }) {
  return <span className="admin-priority-badge" data-level={level}>{level === "unassessed" && reviewed ? "Unassessed" : level ? priorityLabels[level] : "Unavailable"}</span>;
}

export function PriorityPanel({ level, reason, reviewed = false }: { level?: Priority | null; reason?: string | null; reviewed?: boolean }) {
  return <section className="admin-priority-panel" aria-label={reviewed ? "Reviewed priority" : "Suggested priority"}>
    <div><h2>{reviewed ? "Reviewed priority" : "Suggested priority"}</h2><PriorityBadge level={level} reviewed={reviewed} /></div>
    {reason && <p>{reason}</p>}
  </section>;
}

export function PrioritySelection({ level, value, reason, disabled, onChange, onReason }: {
  level?: Priority | null; value: AssignedPriority | ""; reason: string; disabled: boolean;
  onChange: (value: AssignedPriority | "") => void; onReason: (value: string) => void;
}) {
  return <>
    <label className="admin-field">Priority decision
      <select value={value} disabled={disabled} onChange={e => onChange(e.target.value as AssignedPriority | "")}>
        <option value="">Keep current assessment</option>
        {(["high", "medium", "low"] as const).filter(option => option !== level).map(option =>
          <option key={option} value={option}>{priorityLabels[option]}</option>)}
      </select>
    </label>
    {value && <label className="admin-field">Reason for changing priority
      <small>Required. Visible to SOS reviewers.</small>
      <textarea value={reason} required maxLength={1000} disabled={disabled} onChange={e => onReason(e.target.value)} />
    </label>}
  </>;
}

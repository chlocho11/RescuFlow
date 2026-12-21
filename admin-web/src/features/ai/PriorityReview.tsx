// UI component for Priority Review.
const priorityLabels = {
  high: "High",
  medium: "Medium",
  low: "Low",
  unassessed: "Needs Admin review",
};
export type Priority = keyof typeof priorityLabels;
export type AssignedPriority = Exclude<Priority, "unassessed">;

// Handles Priority Badge for this feature.
export function PriorityBadge({
  level,
  reviewed = false,
}: {
  level?: Priority | null;
  reviewed?: boolean;
}) {
  return (
    <span className="admin-priority-badge" data-level={level}>
      {level === "unassessed" && reviewed
        ? "Unassessed"
        : level
          ? priorityLabels[level]
          : "Unavailable"}
    </span>
  );
}

// Handles Priority Panel for this feature.
export function PriorityPanel({
  level,
  reason,
  reviewed = false,
}: {
  level?: Priority | null;
  reason?: string | null;
  reviewed?: boolean;
}) {
  return (
    <section
      className="admin-priority-panel"
      aria-label={reviewed ? "Reviewed priority" : "Suggested priority"}
    >
      <div>
        <h2>{reviewed ? "Reviewed priority" : "Suggested priority"}</h2>
        <PriorityBadge level={level} reviewed={reviewed} />
      </div>
      {reason && <p>{reason}</p>}
    </section>
  );
}

export type ReviewPriority = {
  level?: Priority | null;
  reason?: string | null;
  reviewed?: boolean;
};
export function PrioritySummary({ level }: { level?: Priority | null }) {
  const label =
    level === "high"
      ? "High Risk"
      : level === "medium"
        ? "Medium Risk"
        : level === "low"
          ? "Low Risk"
          : "Needs Admin review";
  return (
    <section
      className="ai-priority-summary"
      data-level={level ?? "unassessed"}
      aria-label="Priority assessment"
    >
      <strong>Priority</strong>
      <span>{label}</span>
    </section>
  );
}

// Handles Priority Comparison for this feature.
export function PriorityComparison({
  reported,
  level,
  reason,
  reviewed = false,
}: ReviewPriority & { reported?: string | null }) {
  // Handles reported Level for this feature.
  const reportedLevel = (
    {
      low: "low",
      moderate: "medium",
      medium: "medium",
      high: "high",
    } as Record<string, AssignedPriority>
  )[reported?.toLowerCase() ?? ""];
  return (
    <section className="ai-priority-comparison" aria-label="Case priorities">
      <div data-priority={reportedLevel || "unassessed"}>
        <h2>Citizen priority</h2>
        {reportedLevel ? (
          <PriorityBadge level={reportedLevel} />
        ) : (
          <span className="admin-priority-badge">Not reported</span>
        )}
        <p>
          {reportedLevel
            ? "Selected in the SOS form."
            : "No urgency was selected."}
        </p>
      </div>
      <div data-priority={level || "unassessed"}>
        <h2>{reviewed ? "Confirmed priority" : "Suggested priority"}</h2>
        <PriorityBadge level={level ?? "unassessed"} reviewed={reviewed} />
        <p>
          {reason ||
            (reviewed
              ? "No priority reason was saved for this decision."
              : "Review the original report and choose a priority before approval.")}
        </p>
      </div>
    </section>
  );
}

// Handles Priority Selection for this feature.
export function PrioritySelection({
  level,
  value,
  reason,
  disabled,
  onChange,
  onReason,
}: {
  level?: Priority | null;
  value: AssignedPriority | "";
  reason: string;
  disabled: boolean;
  onChange: (value: AssignedPriority | "") => void;
  onReason: (value: string) => void;
}) {
  return (
    <>
      <label className="admin-field">
        Priority decision
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as AssignedPriority | "")}
        >
          <option value="">Keep current assessment</option>
          {(["high", "medium", "low"] as const)
            .filter((option) => option !== level)
            .map((option) => (
              <option key={option} value={option}>
                {priorityLabels[option]}
              </option>
            ))}
        </select>
      </label>
      {value && (
        <label className="admin-field">
          Reason for changing priority
          <small>Required. Visible to SOS reviewers.</small>
          <textarea
            value={reason}
            required
            maxLength={1000}
            disabled={disabled}
            onChange={(e) => onReason(e.target.value)}
          />
        </label>
      )}
    </>
  );
}

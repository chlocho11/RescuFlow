// UI component for Decision Note.
import { useId } from "react";
import "./DecisionNote.css";

// Handles citizen Note Suggestion for this feature.
export const citizenNoteSuggestion =
  "Your rescue request has been reviewed. Check Track for the latest status and Volunteer assignment updates.";

// Handles Decision Note for this feature.
export function DecisionNote({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = useId();
  const empty = value.length === 0;
  return (
    <div className="admin-note">
      <label htmlFor={id}>Message to Citizen</label>
      <p id={`${id}-help`}>
        The Citizen can see this after your decision. Give a clear reason when
        rejecting.
      </p>
      <textarea
        id={id}
        aria-describedby={`${id}-help ${id}-hint`}
        value={value}
        maxLength={1000}
        disabled={disabled}
        placeholder={citizenNoteSuggestion}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (
            empty &&
            event.key === "Tab" &&
            !event.shiftKey &&
            !event.altKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            onChange(citizenNoteSuggestion);
          }
        }}
      />
      <div className="admin-note-suggestion">
        <small id={`${id}-hint`}>
          {empty
            ? "Press Tab to insert, or write your own."
            : "Review your message before confirming the decision."}
        </small>
        {empty && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(citizenNoteSuggestion)}
          >
            Use suggestion
          </button>
        )}
      </div>
    </div>
  );
}

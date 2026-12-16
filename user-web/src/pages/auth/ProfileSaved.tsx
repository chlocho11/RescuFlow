// UI component for Profile Saved.
import { Check } from "lucide-react";
import { Link } from "react-router";
import "./ProfileSaved.css";
// Handles Profile Saved for this feature.
export function ProfileSaved({
  to,
  label,
  state,
  onEdit,
  preview = false,
}: {
  to: string;
  label: string;
  state: unknown;
  onEdit(): void;
  preview?: boolean;
}) {
  return (
    <section className="access-page profile-saved-page">
      <div className="profile-saved-content">
        <div
          className="profile-saved-status"
          role="status"
          aria-label="Profile saved"
        >
          <span className="profile-saved-icon" aria-hidden="true">
            <Check size={36} strokeWidth={2.5} />
          </span>
          <h1>Profile saved</h1>
        </div>
        {preview && (
          <p className="profile-saved-preview">
            Preview only · no account changes
          </p>
        )}
        <Link className="access-primary" to={to} state={state}>
          Continue to {label}
        </Link>
        <button className="profile-saved-edit" type="button" onClick={onEdit}>
          Edit profile
        </button>
      </div>
    </section>
  );
}

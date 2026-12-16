// UI component for Report Contact.
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Dialog } from "../../components/ui";
import type { ProfileContact } from "../common/profileContact";
// Handles Report Contact for this feature.
export function ReportContact({
  value,
  onChange,
  headingLevel = 2,
  disabled = false,
}: {
  value?: ProfileContact;
  onChange?(contact: ProfileContact): void;
  headingLevel?: 2 | 3;
  disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [error, setError] = useState("");
  const Heading = headingLevel === 3 ? "h3" : "h2";
  // Handles save for this feature.
  function save() {
    if (!name.trim() || !phone.trim()) {
      setError("Enter a full name and contact phone number.");
      return;
    }
    onChange?.({ fullName: name.trim(), phone: phone.trim() });
    setEditing(false);
  }
  return (
    <div className="report-contact">
      <div className="sos-box-heading">
        <Heading>Contact</Heading>
        {onChange && (
          <button
            type="button"
            disabled={disabled}
            aria-label="Edit contact"
            onClick={() => {
              setName(value?.fullName || "");
              setPhone(value?.phone || "");
              setError("");
              setEditing(true);
            }}
          >
            Edit <ChevronRight size={14} />
          </button>
        )}
      </div>
      {value ? (
        <>
          <dl>
            <div>
              <dt>Full name</dt>
              <dd>{value.fullName}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{value.phone}</dd>
            </div>
          </dl>
        </>
      ) : (
        <p>Contact details are not available yet.</p>
      )}
      {editing && (
        <Dialog title="Edit contact" onClose={() => setEditing(false)}>
          <div
            className="sos-contact-editor"
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                event.target instanceof HTMLInputElement
              ) {
                event.preventDefault();
                event.stopPropagation();
                save();
              }
            }}
          >
            <p>Changes apply to this request.</p>
            <label>
              Full name
              <input
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label>
              Contact phone number
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </label>
            {error && (
              <p className="sos-error" role="alert">
                {error}
              </p>
            )}
            <button type="button" className="sos-submit" onClick={save}>
              Use contact details
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

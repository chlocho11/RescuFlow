// UI component for Message Review.
import { MapPin, Users, Waves, Droplets, HandHeart, Phone } from "lucide-react";
import type { Assessment } from "./assessmentData";
import type { RescuePoint } from "../../../../user-web/src/pages/citizen/sosModel";
import type { ReactNode } from "react";

type Interpretation = Extract<Assessment, { state: "succeeded" }>["assessment"];
export type ReviewReport = {
  description: string;
  people: number | "";
  emergency: string;
  waterLevel: string;
  reportedUrgency?: string | null;
  extraHelp: string[];
  location?: { address: string; confirmed?: boolean; point?: RescuePoint };
  contact?: { fullName: string; phone: string };
};

// Handles provided for this feature.

const provided = (value: string | undefined) =>
  value?.trim() ? value : "Not provided";

// Handles Case Details for this feature.
export function CaseDetails({
  report,
  children,
}: {
  assessment?: Interpretation;
  report: ReviewReport;
  children?: ReactNode;
}) {
  // Original submitted selections remain separate from AI-extracted message facts.
  const fields = [
    { label: "Emergency", value: provided(report.emergency), Icon: Waves },
    {
      label: "People needing help",
      value: report.people === "" ? "Not provided" : String(report.people),
      Icon: Users,
    },
    {
      label: "Water depth",
      value: provided(report.waterLevel),
      Icon: Droplets,
    },
    {
      label: "Extra help",
      value: provided(report.extraHelp.join(", ")),
      Icon: HandHeart,
    },
    {
      label: "Location",
      value: provided(report.location?.address),
      Icon: MapPin,
    },
  ];
  return (
    <section className="ai-case-details" aria-label="Case details">
      <h2>Case details</h2>
      <dl className="ai-rescue-details">
        {fields.map(({ label, value, Icon }) => (
          <div key={label}>
            <dt>
              <Icon aria-hidden="true" size={18} />
              {label}
            </dt>
            <dd style={{ overflowWrap: "anywhere" }}>{value}</dd>
          </div>
        ))}
        <div className="ai-contact-detail">
          <dt>
            <Phone aria-hidden="true" size={18} />
            Contact
          </dt>
          <dd style={{ overflowWrap: "anywhere" }}>
            {provided(report.contact?.fullName)}
            <small
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <span>{provided(report.contact?.phone)}</span>
              <button type="button" disabled title="Calling is not connected">
                <Phone aria-hidden="true" size={14} /> Call
              </button>
            </small>
          </dd>
        </div>
      </dl>
      {children}
    </section>
  );
}

// Handles Message Review for this feature.
export function MessageReview({
  assessment,
  report,
}: {
  assessment: Interpretation;
  report: ReviewReport;
}) {
  return (
    <section className="ai-message-review" aria-label="Cleaned message">
      <div className="ai-cleaned">
        <h2>Cleaned message</h2>
        <p>{assessment.summary}</p>
      </div>
      <details>
        <summary>View original message</summary>
        <p className="ai-original">{report.description}</p>
      </details>
    </section>
  );
}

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
}: {
  assessment?: Interpretation;
  report: ReviewReport;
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
            <small>{provided(report.contact?.phone)}</small>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function OriginalReportDetails({
  report,
  children,
}: {
  report: ReviewReport;
  children?: ReactNode;
}) {
  return (
    <details className="ai-original-report-details">
      <summary>View original submitted details</summary>
      <div>
        <h3>Original description</h3>
        <p className="ai-original">
          {report.description.trim() || "No description submitted."}
        </p>
        {children}
      </div>
    </details>
  );
}

// Handles Message Review for this feature.
export function MessageReview({
  assessment,
  report,
  showOriginal = true,
}: {
  assessment: Interpretation;
  report: ReviewReport;
  showOriginal?: boolean;
}) {
  return (
    <section className="ai-message-review" aria-label="Cleaned message">
      <div className="ai-cleaned">
        <h2>{showOriginal ? "Cleaned message" : "AI-cleaned message"}</h2>
        <p>{assessment.summary}</p>
      </div>
      {showOriginal && (
        <details>
          <summary>View original message</summary>
          <p className="ai-original">{report.description}</p>
        </details>
      )}
    </section>
  );
}

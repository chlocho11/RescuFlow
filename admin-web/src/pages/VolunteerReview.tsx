import {
ArrowUpRight,
ShieldCheck
} from "lucide-react";
import { useState } from "react";
import {
useParams
} from "react-router";
import {
useScenario,
useSession
} from "../../../user-web/src/app/context";
import {
Badge,
Dialog,
Empty,
Heading,
Section
} from "../../../user-web/src/components/ui";

export function VolunteerReview() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const v = s.volunteers.find((v) => v.id === id);
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<boolean | null>(null);
  if (!v)
    return <Empty title="Application not found">Return to Volunteers.</Empty>;
  return (
    <div className="admin-credential-review">
      <Heading
        title={v.name}
        subtitle="Volunteer credential review"
        back="/volunteers"
      />
      <Badge>{v.status}</Badge>
      <div className="rf-admin-columns">
        <Section title="Applicant information">
          <dl className="rf-facts">
            <div>
              <dt>Phone</dt>
              <dd>{v.phone}</dd>
            </div>
            <div>
              <dt>Contact email</dt>
              <dd>{v.email}</dd>
            </div>
            <div>
              <dt>Organisation</dt>
              <dd>{v.organisation || "Not provided"}</dd>
            </div>
            <div>
              <dt>Volunteer ID</dt>
              <dd>{v.status === "Approved" ? v.id : "Issued on approval"}</dd>
            </div>
          </dl>
          <p>
            RescuFlow reviews eligibility for participation; it does not legally
            certify rescue personnel.
          </p>
        </Section>
        <div>
        <Section title="Submitted credentials">
          {v.documents.map((d, i) => (
            <button
              className="rf-document"
              onClick={() => setPreview(d)}
              key={`${d}-${i}`}
            >
              {d}
              <ArrowUpRight size={16} />
            </button>
          ))}
          <p className="rf-meta">
            Synthetic document representations. No identity evidence is uploaded
            or verified.
          </p>
        </Section>
      <Section title="Review notes">
        <p>{v.note || "No review note recorded."}</p>
        {v.status === "Pending" && (
          <>
            <label>
              Decision note
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <div className="rf-actions">
              <button
                className="rf-button primary"
                onClick={() => setConfirm(true)}
              >
                Approve eligibility
              </button>
              <button
                className="rf-button secondary"
                onClick={() => setConfirm(false)}
              >
                Reject application
              </button>
            </div>
          </>
        )}
      </Section>
        </div>
      </div>
      {preview && (
        <Dialog title="Credential preview" onClose={() => setPreview(null)}>
          <div className="rf-document-preview">
            <ShieldCheck size={44} />
            <h3>{preview}</h3>
            <p>Sample credential for design review</p>
            <dl className="rf-facts">
              <div>
                <dt>Applicant</dt>
                <dd>{v.name}</dd>
              </div>
              <div>
                <dt>Record type</dt>
                <dd>
                  {preview.includes("identity")
                    ? "Identity evidence example"
                    : "Training certificate example"}
                </dd>
              </div>
            </dl>
            <p>
              No real document content is available. Production previews require
              authorized private storage access.
            </p>
          </div>
        </Dialog>
      )}
      {confirm !== null && (
        <Dialog
          title={
            confirm
              ? "Approve Volunteer eligibility?"
              : "Reject this application?"
          }
          onClose={() => setConfirm(null)}
        >
          <p>
            {confirm
              ? "Operational access and a Volunteer identifier become available in the local scenario."
              : "The applicant will see your review note."}
          </p>
          <button
            className="rf-button primary"
            onClick={async () => {
              await run({
                type: "volunteerReview",
                id: v.id,
                approve: confirm,
                note,
              });
              setConfirm(null);
            }}
          >
            Confirm decision
          </button>
        </Dialog>
      )}
    </div>
  );
}

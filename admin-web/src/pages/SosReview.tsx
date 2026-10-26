import { useState } from "react";
import {
Link,
useParams, useLocation
} from "react-router";
import { timeLabel } from "../../../dev-mocks/scenario";
import {
useScenario,
useSession
} from "../../../user-web/src/app/context";
import {
Badge,
Dialog,
Empty,
Heading,
LocationStatus,
RequestFacts,
Section,
Timeline
} from "../../../user-web/src/components/ui";
import { navigationOrigin } from "../../../user-web/src/app/navigation";
import { Escalation } from "../components/Escalation";

export function SosReview({ mission = false }: { mission?: boolean }) {
  const { id } = useParams();
  const location = useLocation();
  const s = useScenario();
  const { run } = useSession();
  const [note, setNote] = useState("");
  const [decision, setDecision] = useState<boolean | null>(null);
  const [document, setDocument] = useState<string | null>(null);
  const r = s.requests.find((r) => r.id === id);
  if (!r)
    return (
      <Empty title="Request not found">Return to the request queue.</Empty>
    );
  const a = s.analyses[r.id];
  const p = s.priorities[r.id];
  return (
    <div className="admin-sos-review">
      <Heading
        title={`${r.id} · ${mission ? "Mission detail" : "SOS review"}`}
        subtitle={r.area}
        back={mission ? "/missions" : "/sos"}
      />
      <div className="rf-row-heading">
        <Badge>{r.status}</Badge>
        <span className="rf-muted">Received {timeLabel(r.created)} MYT</span>
      </div>
      <div className="rf-admin-columns">
        <div className="admin-evidence-column">
          <Section title="Original Citizen submission">
            <RequestFacts request={r} />
            <p className="rf-description">{r.description}</p>
            <dl className="rf-facts">
              <div>
                <dt>Citizen</dt>
                <dd>{r.name}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{r.phone}</dd>
              </div>
              <div>
                <dt>Private coordinate</dt>
                <dd>
                  {r.location.lat}, {r.location.lng}
                </dd>
              </div>
            </dl>
            {r.photoNames.map((name, i) => (
              <button
                className="rf-document"
                key={`${name}-${i}`}
                onClick={() => setDocument(name)}
              >
                {name}
              </button>
            ))}
            {!r.photoNames.length && (
              <p className="rf-muted">No supporting photo selected.</p>
            )}
          </Section>
          <Section title="Request timeline">
            <Timeline request={r} />
          </Section>
        </div>
        <div className="admin-assessment-column">
          <Section title="AI interpretation">
            <Badge>{a?.state || "Unavailable"}</Badge>
            {a?.summary && <p>{a.summary}</p>}
            {a?.facts.map((f) => (
              <p key={f} className="rf-analysis-fact">
                {f}
              </p>
            ))}
            {a?.unknowns.map((f) => (
              <p key={f} className="rf-note">
                Unknown: {f}
              </p>
            ))}
            {(!a || a.state === "pending") && (
              <p>
                Analysis is pending. Original details remain available for human
                review.
              </p>
            )}
            <p className="rf-meta">
              Representative local analysis only. Gemini is not connected.
            </p>
            {import.meta.env.DEV && (
              <div className="rf-actions">
                <button
                  className="rf-button secondary"
                  onClick={() => run({ type: "analysis", id: r.id })}
                >
                  Show sample analysis
                </button>
                <button
                  className="rf-text"
                  onClick={() =>
                    run({ type: "analysis", id: r.id, fail: true })
                  }
                >
                  Simulate AI failure
                </button>
              </div>
            )}
          </Section>
          <Section title="Priority assessment">
            <Badge>{p?.category || "Unassessed"}</Badge>
            <ul>
              {p?.factors.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <p className="rf-meta">
              {p?.policy ||
                "No score is available. Missing analysis does not mean low urgency."}
            </p>
          </Section>
          {r.status === "Under review" && (
            <Section title="Review decision">
              <label>
                Review note / reason
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Record relevant validation or rejection context"
                />
              </label>
              <div className="rf-actions">
                <button
                  className="rf-button primary"
                  onClick={() => setDecision(true)}
                >
                  Approve request
                </button>
                <button
                  className="rf-button secondary"
                  onClick={() => setDecision(false)}
                >
                  Reject request
                </button>
              </div>
            </Section>
          )}
          {r.volunteerId && (
            <Section title="Assigned rescue">
              <p>
                <strong>{r.volunteerId}</strong> ·{" "}
                {s.volunteers.find((v) => v.id === r.volunteerId)?.name}
              </p>
              <LocationStatus requestId={r.id} />
              <Link className="rf-button secondary" to={`/chat/${r.id}`} state={navigationOrigin(location)}>
                Monitor mission chat
              </Link>
            </Section>
          )}
          {s.escalations
            .filter((e) => e.requestId === r.id)
            .map((e) => (
              <Escalation key={e.id} id={e.id} />
            ))}
        </div>
      </div>
      {r.note && <p className="rf-note">Review note: {r.note}</p>}
      {decision !== null && (
        <Dialog
          title={decision ? "Approve this SOS?" : "Reject this SOS?"}
          onClose={() => setDecision(null)}
        >
          <p>
            {decision
              ? "This makes the request available to approved Volunteers in the local scenario."
              : "The Citizen will see the rejection and your review note."}
          </p>
          <button
            className="rf-button primary"
            onClick={async () => {
              await run({ type: "review", id: r.id, approve: decision, note });
              setDecision(null);
            }}
          >
            Confirm {decision ? "approval" : "rejection"}
          </button>
        </Dialog>
      )}
      {document && (
        <Dialog title={document} onClose={() => setDocument(null)}>
          <p>Filename only. No photo was uploaded in this frontend build.</p>
        </Dialog>
      )}
    </div>
  );
}

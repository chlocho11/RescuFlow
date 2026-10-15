import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useParams,
  useLocation,
} from "react-router";
import {
  Activity,
  ArrowUpRight,
  ClipboardList,
  Database,
  LayoutDashboard,
  Map,
  Radio,
  Settings as SettingsIcon,
  ShieldCheck,
  Users,
} from "lucide-react";
import { timeLabel } from "../../prototype/scenario";
import {
  service,
  useScenario,
  useSession,
} from "../../user-web/src/experience/context";
import { Provider } from '../../user-web/src/experience/Provider';
import {
  Badge,
  Brand,
  Dialog,
  Empty,
  Feedback,
  Heading,
  LocationStatus,
  PrototypeNotice,
  RequestFacts,
  Section,
  Timeline,
} from "../../user-web/src/experience/ui";
import { MapView } from "../../user-web/src/experience/MapView";
import { AlertDetail } from "../../user-web/src/experience/Citizen";
import { AdminAlerts } from "./AdminAlerts";
import { Chat } from "../../user-web/src/experience/Secondary";
import { AdminSettings } from "./AdminSettings";
import "../../user-web/src/experience/experience.css";
import "../../user-web/src/experience/ios.css";
import "./AdminOverview.css";
import "./LiveOperations.css";
import "./RequestQueue.css";
import "./SosReview.css";
import "./VolunteerReview.css";
import "./Sources.css";
import "./SourceDetail.css";
import "./AdminActivity.css";
import "./AdminEntry.css";
import "./AdminAlertDetail.css";
import "./AdminChat.css";

function AdminEntry() {
  const { session, signIn } = useSession();
  if (session?.role === "admin") return <Navigate to="/operations" replace />;
  return (
    <div className="admin-entry-page"><aside><Brand/><div><h2>Operations workspace</h2><p>Review requests. Coordinate missions. Monitor source health.</p></div><small>RescuFlow · Selangor</small></aside><div className="admin-entry-content"><div className="rf-admin-entry">
      <Heading
        title="Operations access"
        subtitle="RescuFlow administrative workspace"
      />
      <p>
        Development access only. No secure Admin authentication or authorization
        is connected.
      </p>
      {import.meta.env.DEV ? (
        <button className="rf-button primary" onClick={() => signIn("admin")}>
          Enter development workspace
        </button>
      ) : (
        <p className="rf-note">
          Admin entry is disabled in production builds until real authentication
          is configured.
        </p>
      )}
      <a href="/">Open public application</a>
    </div></div></div>
  );
}
function AdminShell() {
  const { session, signOut, clear } = useSession();
  const [reset, setReset] = useState(false);
  const pathname = useLocation().pathname;
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.getElementById("rf-admin-main")?.focus({ preventScroll: true });
  }, [pathname]);
  if (session?.role !== "admin") return <Navigate to="/login" replace />;
  return (
    <div className="rf-admin">
      <a className="rf-skip" href="#rf-admin-main">
        Skip to content
      </a>
      <aside className="rf-admin-rail">
        <Brand />
        <p className="rf-rail-caption">Operations workspace</p>
        <nav aria-label="Admin navigation">
          {[
            ["/overview", "Overview", LayoutDashboard],
            ["/operations", "Live Operations", Map],
            ["/sos", "SOS Requests", ClipboardList],
            ["/missions", "Missions", ShieldCheck],
            ["/volunteers", "Volunteers", Users],
            ["/alerts", "Alerts", Radio],
            ["/sources", "Data Sources", Database],
            ["/activity", "Activity", Activity],
            ["/settings", "Settings", SettingsIcon],
          ].map(([to, label, Icon]) => {
            const Glyph = Icon as typeof Map;
            return (
              <NavLink key={String(to)} to={String(to)}>
                <Glyph size={18} />
                {String(label)}
              </NavLink>
            );
          })}
        </nav>
        <div className="rf-rail-footer">
          <span>Development Admin</span>
          <button onClick={signOut}>Leave workspace</button>
          <a href="/">
            Public application
            <ArrowUpRight size={14} />
          </a>
        </div>
      </aside>
      <div className="rf-admin-workspace">
        <PrototypeNotice />
        <header className="rf-admin-top">
          <span>
            <i className="rf-status-dot" />
            Local scenario connected
          </span>
          <span>Selangor · MYT</span>
        </header>
        <main id="rf-admin-main" tabIndex={-1}>
          <Feedback />
          <Outlet />
        </main>
        {import.meta.env.DEV && (
          <div className="rf-admin-dev">
            <button className="rf-text" onClick={() => setReset(true)}>
              Reset development scenario
            </button>
          </div>
        )}
      </div>
      {reset && (
        <Dialog
          title="Reset synthetic records?"
          onClose={() => setReset(false)}
        >
          <p>This clears local scenario changes across both applications.</p>
          <button
            className="rf-button primary"
            onClick={async () => {
              service.reset();
              setReset(false);
            }}
          >
            Reset scenario
          </button>
        </Dialog>
      )}
    </div>
  );
}
function Overview() {
  const s = useScenario();
  return (
    <div className="admin-overview">
      <Heading
        title="Operational overview"
        subtitle="Review what needs attention, then open its workspace."
      />
      <nav className="rf-overview-summary" aria-label="Operational queues">
        {[
          [
            s.requests.filter((r) => r.status === "Under review").length,
            "Awaiting SOS review",
            "/sos",
          ],
          [
            s.requests.filter((r) =>
              ["Assigned", "En route", "Assistance in progress"].includes(
                r.status,
              ),
            ).length,
            "Active missions",
            "/missions",
          ],
          [
            s.volunteers.filter((v) => v.status === "Pending").length,
            "Pending applications",
            "/volunteers",
          ],
          [
            s.sources.filter(
              (v) => v.status !== "Healthy" && v.status !== "Disabled",
            ).length,
            "Sources need attention",
            "/sources",
          ],
        ].map(([number, text, href]) => (
          <Link key={String(text)} to={String(href)}>
            <strong>{number}</strong>
            <span>{text}</span>
            <ArrowUpRight size={17} />
          </Link>
        ))}
      </nav>
      <div className="rf-admin-columns">
        <Section title="Rescue situation">
          <MapView role="admin" compact />
          <Link className="rf-button secondary" to="/operations">
            Open Live Operations
          </Link>
        </Section>
        <Section title="Additional assistance">
          {s.escalations.length ? (
            s.escalations.map((e) => <Escalation key={e.id} id={e.id} />)
          ) : (
            <p className="rf-note">
              No assistance requests. Volunteer escalations appear here without
              automatically dispatching another responder.
            </p>
          )}
        </Section>
      </div>
      <Section title="Recent operations">
        <Audit limit={6} />
      </Section>
    </div>
  );
}
function Escalation({ id }: { id: string }) {
  const s = useScenario();
  const { run } = useSession();
  const e = s.escalations.find((e) => e.id === id)!;
  return (
    <div className="rf-escalation">
      <Badge>{e.acknowledged ? "Acknowledged" : "Assistance required"}</Badge>
      <Link to={`/missions/${e.requestId}`}>
        <h3>{e.requestId}</h3>
      </Link>
      <p>{e.reason}</p>
      <small>{timeLabel(e.time)} MYT</small>
      {!e.acknowledged && (
        <button
          className="rf-button secondary"
          onClick={() => run({ type: "acknowledge", id: e.id })}
        >
          Acknowledge for review
        </button>
      )}
    </div>
  );
}
function LiveOperations() {
  const s = useScenario();
  return (
    <div className="admin-operations">
      <div className="rf-ops-heading">
        <Heading
          title="Live Operations"
          subtitle="Map-centred situational awareness · Synthetic scenario"
        />
        <Link className="rf-data-health" to="/sources">
          <Database size={18} />
          Data Health{" "}
          <Badge>
            {s.sources.filter((s) => s.status === "Healthy").length} healthy
          </Badge>
          <Badge>
            {s.sources.filter((s) => s.status === "Error").length} error
          </Badge>
        </Link>
      </div>
      <div className="admin-operations-stage"><MapView role="admin" /><aside className="admin-operations-queue"><header><h2>Active assignments</h2><p>Confirmed mission status</p></header>{s.requests.filter(r=>["Assigned","En route","Assistance in progress"].includes(r.status)).map(r=><Link to={`/missions/${r.id}`} key={r.id}><strong>{r.id}</strong><Badge>{r.status}</Badge><span>{r.area}</span><small>{r.people} people reported</small></Link>)}<footer>Positions and mission status are separate records. Map positions are synthetic.</footer></aside></div>
      <div className="rf-ops-foot">
        <span>
          Synthetic latest positions only · Foreground reporting not connected
        </span>
        <Link to="/missions">Open mission queue</Link>
      </div>
    </div>
  );
}
function Requests({ missions = false }: { missions?: boolean }) {
  const s = useScenario();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const filtered = s.requests.filter(
    (r) =>
      (!missions ||
        !["Under review", "Rejected", "Cancelled"].includes(r.status)) &&
      (status === "All" || r.status === status) &&
      `${r.id} ${r.area} ${r.name}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <div className="admin-request-queue">
      <Heading
        title={missions ? "Missions" : "SOS Requests"}
        subtitle={
          missions
            ? "Assignment and rescue progress across the operation."
            : "Review original submissions separately from AI interpretation."
        }
      />
      <section className="admin-queue-surface" aria-label={missions?"Mission queue":"SOS review queue"}>
      <div className="rf-toolbar">
        <input
          aria-label="Search requests"
          placeholder="Search ID, area or name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Request status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {[
            "All",
            ...(missions
              ? [
                  "Approved",
                  "Assigned",
                  "En route",
                  "Assistance in progress",
                  "Completed",
                ]
              : [
                  "Under review",
                  "Approved",
                  "Assigned",
                  "En route",
                  "Assistance in progress",
                  "Completed",
                  "Rejected",
                  "Cancelled",
                ]),
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <span className="rf-result-count">{filtered.length} {filtered.length===1?"record":"records"}</span>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table"><caption className="rf-sr">{missions?"Mission assignments and progress":"SOS submissions for human review"}</caption>
          <thead>
            <tr>
              <th>Request</th>
              <th>Area / situation</th>
              <th>People</th>
              <th>Priority</th>
              <th>Status</th>
              <th>{missions ? "Volunteer" : "Received"}</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.id}</strong>
                </td>
                <td>
                  {r.area}
                  <small>{r.emergency}</small>
                </td>
                <td>{r.people}</td>
                <td>
                  <Badge>{s.priorities[r.id]?.category || "Unassessed"}</Badge>
                </td>
                <td>
                  <Badge>{r.status}</Badge>
                </td>
                <td>
                  {missions
                    ? r.volunteerId || "Awaiting claim"
                    : `${timeLabel(r.created)} MYT`}
                </td>
                <td>
                  <Link to={`/${missions ? "missions" : "sos"}/${r.id}`}>
                    {missions ? "Open" : "Review"}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <Empty title="No matching records">
            Adjust the filters or submit a Citizen SOS.
          </Empty>
        )}
      </div>
      </section>
    </div>
  );
}
function SosReview({ mission = false }: { mission?: boolean }) {
  const { id } = useParams();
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
              <Link className="rf-button secondary" to={`/chat/${r.id}`}>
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
function Volunteers() {
  const s = useScenario();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const records = s.volunteers.filter(
    (v) =>
      (filter === "All" || v.status === filter) &&
      `${v.name} ${v.id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="admin-request-queue">
      <Heading
        title="Volunteers"
        subtitle="Credential review and operational eligibility."
      />
      <section className="admin-queue-surface" aria-label="Volunteer applications">
      <div className="rf-toolbar">
        <input
          aria-label="Search volunteers"
          placeholder="Search name or ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Volunteer status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All", "Pending", "Approved", "Rejected"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <span className="rf-result-count">{records.length} {records.length===1?"application":"applications"}</span>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table"><caption className="rf-sr">Volunteer applications and operational eligibility</caption>
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Organisation</th>
              <th>Status</th>
              <th>Identifier</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {records.map((v) => (
              <tr key={v.id}>
                <td>
                  <strong>{v.name}</strong>
                  <small>{v.email}</small>
                </td>
                <td>{v.organisation}</td>
                <td>
                  <Badge>{v.status}</Badge>
                </td>
                <td>{v.status === "Approved" ? v.id : "Not issued"}</td>
                <td>
                  <Link to={`/volunteers/${v.id}`}>Open application</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!records.length && (
        <Empty title="No matching applications">
          Try another search or filter.
        </Empty>
      )}
      </section>
    </div>
  );
}
function VolunteerReview() {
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
function Sources() {
  const s = useScenario();
  const [filter, setFilter] = useState("All");
  return (
    <div className="admin-request-queue admin-source-queue">
      <Heading
        title="Data Sources"
        subtitle="Retrieval health and actual data freshness are different signals."
      />
      <section className="admin-queue-surface" aria-label="External source health">
      <div className="rf-toolbar">
        <select
          aria-label="Source health"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {[
            "All",
            "Healthy",
            "Delayed",
            "Error",
            "Unavailable",
            "Disabled",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <p className="rf-meta">
          Proposed sources and methods · Integration access not verified
        </p>
      </div>
      <div className="rf-table-wrap">
        <table className="rf-table rf-sources"><caption className="rf-sr">Source retrieval health and distinct freshness timestamps</caption>
          <thead>
            <tr>
              <th>Source / data</th>
              <th>Method</th>
              <th>Last checked</th>
              <th>Last successful sync</th>
              <th>Latest source data</th>
              <th>Expected cadence</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {s.sources
              .filter((v) => filter === "All" || filter === v.status)
              .map((v) => (
                <tr key={v.id}>
                  <td>
                    <Link to={`/sources/${v.id}`}>{v.provider}</Link>
                    <small>{v.type}</small>
                  </td>
                  <td>{v.method}</td>
                  <td>{v.checked} MYT</td>
                  <td>{v.synced} MYT</td>
                  <td>{v.dataTime} MYT</td>
                  <td>{v.frequency}</td>
                  <td>
                    <Badge>{v.status}</Badge>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      </section>
      <p className="rf-note">
        All telemetry is illustrative. A successful check can still return stale
        source data. No external requests are made.
      </p>
    </div>
  );
}
function SourceDetail() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const source = s.sources.find((v) => v.id === id);
  if (!source)
    return <Empty title="Source not found">Return to Data Sources.</Empty>;
  return (
    <div className="admin-source-detail">
      <Heading title={source.provider} subtitle={source.type} back="/sources" />
      <div className="admin-source-status"><Badge>{source.status}</Badge><span>{source.method}</span></div>
      <div className="rf-admin-columns">
        <Section title="Health and freshness">
          <dl className="rf-facts">
            {[
              ["Integration method", source.method],
              ["Last checked", source.checked],
              ["Last successful sync", source.synced],
              ["Latest actual source data", source.dataTime],
              ["Expected frequency", source.frequency],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            className="rf-button secondary"
            onClick={() => run({ type: "sourceCheck", id: source.id })}
          >
            Run sample check
          </button>
        </Section>
        <Section title="Recent failure">
          <p className={source.error ? "rf-error" : "rf-note"}>
            {source.error || "No errors in the latest sample run."}
          </p>
          <p>
            Inspect retrieval, parsing, field validation and source timestamps
            before treating an empty result as a safe condition.
          </p>
        </Section>
      </div>
      <Section title="Sync history">
        <div className="rf-table-wrap">
          <table className="rf-table">
            <thead>
              <tr>
                <th>Attempt time</th>
                <th>Result</th>
                <th>Records processed</th>
              </tr>
            </thead>
            <tbody>
              {source.history.map((h, i) => (
                <tr key={i}>
                  <td>{h.time} MYT</td>
                  <td>{h.result}</td>
                  <td>{h.records}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
function Audit({ limit }: { limit?: number }) {
  const s = useScenario();
  return (
    <div className="rf-list">
      {s.audit.slice(0, limit || 100).map((a, i) => (
        <div className="rf-list-row" key={i}>
          <span>{a.text}</span>
          <small>{timeLabel(a.time)} MYT</small>
        </div>
      ))}
    </div>
  );
}
function AdminActivity() {
  const s=useScenario();
  return <div className="admin-request-queue admin-activity"><Heading title="Operational activity" subtitle="Local scenario events. This is not a secure backend audit log."/><section className="admin-queue-surface"><header className="admin-activity-header"><h2>Recent events</h2><span>{Math.min(s.audit.length,100)} shown</span></header><div className="rf-table-wrap"><table className="rf-table"><caption className="rf-sr">Most recent local scenario events</caption><thead><tr><th>Event</th><th>Recorded at (MYT)</th></tr></thead><tbody>{s.audit.slice(0,100).map((event,i)=><tr key={`${event.time}-${i}`}><td>{event.text}</td><td><time dateTime={event.time}>{new Date(event.time).toLocaleString("en-MY",{timeZone:"Asia/Kuala_Lumpur",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</time></td></tr>)}</tbody></table>{s.audit.length===0&&<Empty title="No activity yet">Scenario actions will appear here.</Empty>}</div></section></div>;
}
export default function AdminApp() {
  return (
    <Provider>
      <Routes>
        <Route path="login" element={<AdminEntry />} />
        <Route element={<AdminShell />}>
          <Route index element={<Navigate to="operations" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="operations" element={<LiveOperations />} />
          <Route path="sos" element={<Requests />} />
          <Route path="sos/:id" element={<SosReview />} />
          <Route path="missions" element={<Requests missions />} />
          <Route path="missions/:id" element={<SosReview mission />} />
          <Route path="volunteers" element={<Volunteers />} />
          <Route path="volunteers/:id" element={<VolunteerReview />} />
          <Route path="alerts" element={<AdminAlerts />} />
          <Route path="alerts/:id" element={<div className="admin-alert-detail"><AlertDetail admin /></div>} />
          <Route path="sources" element={<Sources />} />
          <Route path="sources/:id" element={<SourceDetail />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="chat/:id" element={<div className="admin-chat-record"><Chat role="admin" /></div>} />
          <Route
            path="*"
            element={
              <Empty title="Page not found">
                <Link to="/operations">Open Live Operations</Link>
              </Empty>
            }
          />
        </Route>
      </Routes>
    </Provider>
  );
}

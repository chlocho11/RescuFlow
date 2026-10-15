import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowUpRight, MapPin, ShieldCheck } from "lucide-react";
import { nextStatus } from "../../../prototype/awareness";
import { approximateArea } from "../../../prototype/scenario";
import type { Status } from "../../../prototype/scenario";
import { useScenario, useSession } from "./context";
import {
  Badge,
  Dialog,
  Empty,
  Heading,
  LocationStatus,
  RequestFacts,
  RequestRow,
  Section,
  Timeline,
} from "./ui";
import { MapView } from "./MapView";

export function VolunteerApplication() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  const { run } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState(v.name);
  const [email, setEmail] = useState(v.email);
  const [organisation, setOrganisation] = useState(v.organisation);
  const [ic, setIc] = useState("");
  const [cert, setCert] = useState("");
  return (
    <>
      <Heading
        title="Volunteer application"
        subtitle="Submit identity evidence and rescue/volunteer certification for Admin review."
      />
      <form
        className="rf-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await run({
              type: "application",
              name,
              email,
              organisation,
              documents: [ic, cert].filter(Boolean),
            })
          )
            navigate("/volunteer/application-status");
        }}
      >
        <label>
          Full name as shown on IC
          <input
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Contact email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Organisation (optional)
          <input
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
          />
        </label>
        <label>
          Identity document
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setIc(e.target.files?.[0]?.name || "")}
          />
        </label>
        {ic && <p>{ic}</p>}
        <label>
          Volunteer / rescue certification
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setCert(e.target.files?.[0]?.name || "")}
          />
        </label>
        {cert && <p>{cert}</p>}
        <p className="rf-note">
          Use sample files only. This UI records filenames; nothing is uploaded.
          RescuFlow reviews eligibility and does not legally certify Volunteers.
        </p>
        <label className="rf-check">
          <input type="checkbox" required />I confirm that the submitted
          information is accurate for this application.
        </label>
        <button className="rf-button primary">Submit application</button>
      </form>
    </>
  );
}
export function ApplicationStatus() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  return (
    <>
      <Heading
        title={
          v.status === "Pending"
            ? "Application awaiting review"
            : v.status === "Rejected"
              ? "Application not approved"
              : "Volunteer access"
        }
      />
      <div className="rf-receipt">
        <ShieldCheck size={40} />
        <Badge>{v.status}</Badge>
        <h2>{v.name}</h2>
        <p>
          {v.status === "Approved"
            ? `Operational Volunteer ID: ${v.id}. This is not a login credential.`
            : "Your identity and credentials must be reviewed before mission access is available."}
        </p>
        {v.note && <p className="rf-note">{v.note}</p>}
        {v.status === "Approved" ? (
          <Link className="rf-button primary" to="/volunteer/home">
            Open Volunteer Home
          </Link>
        ) : v.status === "Rejected" || v.status === "New" ? (
          <Link className="rf-button secondary" to="/volunteer/apply">
            Review and resubmit application
          </Link>
        ) : (
          <p>Check back here after the Admin review.</p>
        )}
      </div>
    </>
  );
}
export function VolunteerHome() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  const active = s.requests.find(
    (r) =>
      r.volunteerId === v.id &&
      ["Assigned", "En route", "Assistance in progress"].includes(r.status),
  );
  return (
    <>
      <Heading
        title={active ? "Your active mission" : "Ready to assist"}
        subtitle={`${v.name} · ${v.id} · Approved Volunteer`}
      />
      {active ? (
        <div className="rf-active-mission">
          <Badge>{active.status}</Badge>
          <h2>
            {active.id} · {active.area}
          </h2>
          <p>
            {active.people} people reported · {active.emergency}
          </p>
          <Link
            className="rf-button primary"
            to={`/volunteer/missions/${active.id}`}
          >
            Continue mission
            <ArrowUpRight size={17} />
          </Link>
        </div>
      ) : (
        <div className="rf-readiness">
          <ShieldCheck />
          <div>
            <h2>No active assignment</h2>
            <p>
              Review approved missions before accepting. You may have one active
              mission at a time.
            </p>
          </div>
        </div>
      )}
      <Section
        title="Available nearby"
        action={<Link to="/volunteer/missions">All missions</Link>}
      >
        {s.requests
          .filter((r) => r.status === "Approved")
          .slice(0, 3)
          .map((r) => (
            <RequestRow
              key={r.id}
              request={r}
              to={`/volunteer/missions/${r.id}`}
            />
          ))}
      </Section>
      <Section
        title="Mission map"
        action={<Link to="/volunteer/map">Explore map</Link>}
      >
        <MapView role="volunteer" compact />
      </Section>
      <Section title="Recent activity">
        {s.requests
          .filter((r) => r.volunteerId === v.id && r.status === "Completed")
          .map((r) => (
            <RequestRow
              key={r.id}
              request={r}
              to={`/volunteer/missions/${r.id}`}
            />
          ))}
      </Section>
    </>
  );
}
export function Missions({ activity = false }: { activity?: boolean }) {
  const s = useScenario();
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("Priority");
  let requests = s.requests.filter((r) =>
    activity ? r.volunteerId === "V-018" : r.status === "Approved",
  );
  requests = requests.filter(
    (r) =>
      `${r.id} ${r.volunteerId === "V-018" ? r.area : approximateArea(r.area)}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (priority === "All" || s.priorities[r.id]?.category === priority),
  );
  requests.sort((a, b) =>
    sort === "Newest"
      ? b.created.localeCompare(a.created)
      : (s.priorities[a.id]?.category === "High" ? -1 : 1) -
        (s.priorities[b.id]?.category === "High" ? -1 : 1),
  );
  return (
    <>
      <Heading
        title={activity ? "Mission activity" : "Available missions"}
        subtitle={
          activity
            ? "Your current and completed assignments."
            : "Admin-approved cases. Review the details before accepting."
        }
      />
      <div className="rf-toolbar">
        <input
          aria-label="Search missions"
          placeholder="Search area or request ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Mission priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          {["All", "High", "Medium", "Low"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select
          aria-label="Sort missions"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option>Priority</option>
          <option>Newest</option>
        </select>
      </div>
      {requests.length ? (
        requests.map((r) => (
          <RequestRow
            key={r.id}
            request={r}
            to={`/volunteer/missions/${r.id}`}
          />
        ))
      ) : (
        <Empty title="No matching missions">
          Try another filter or check back after Admin approval.
        </Empty>
      )}
    </>
  );
}
export function MissionDetail() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const [confirm, setConfirm] = useState<"claim" | "help" | null>(null);
  const [reason, setReason] = useState(
    "Additional support is needed for safe evacuation.",
  );
  const r = s.requests.find((r) => r.id === id);
  if (!r || ["Under review", "Rejected", "Cancelled"].includes(r.status))
    return (
      <Empty title="Mission unavailable">
        Return to <Link to="/volunteer/missions">available missions</Link>.
      </Empty>
    );
  const mine = r.volunteerId === "V-018";
  const priority = s.priorities[r.id];
  const next = nextStatus[r.status as keyof typeof nextStatus] as
    Status | undefined;
  return (
    <>
      <Heading
        title={r.id}
        subtitle={mine ? r.area : approximateArea(r.area)}
        back="/volunteer/missions"
      />
      <div className="rf-row-heading">
        <Badge>{r.status}</Badge>
        <Badge>{priority?.category || "Unassessed"}</Badge>
      </div>
      <Section title="Rescue information">
        <RequestFacts
          request={{
            ...r,
            area: mine ? r.area : approximateArea(r.area),
            vulnerabilities: mine ? r.vulnerabilities : [],
          }}
        />
        {mine ? (
          <>
            <p>{r.description}</p>
            <p>
              Contact: {r.name} · {r.phone}
            </p>
          </>
        ) : (
          <p>
            Private contact and precise rescue details become available after
            assignment.
          </p>
        )}
      </Section>
      <Section title="Priority context">
        <p>
          {priority?.factors.join(". ") ||
            "Assessment is not available. Do not assume low urgency."}
        </p>
        <small>
          {priority?.policy || "Priority policy is not implemented."}
        </small>
      </Section>
      {mine && (
        <>
          <Section title="Mission location">
            <MapView role="volunteer" missionId={r.id} compact />
            <LocationStatus requestId={r.id} />
            <a
              className="rf-button secondary"
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${r.location.lat},${r.location.lng}`}
            >
              <MapPin size={18} />
              Navigate with Google Maps
            </a>
            <small>Ordinary directions, not flood-safe routing.</small>
          </Section>
          <Section title="Progress">
            <Timeline request={r} />
            {next && (
              <button
                className="rf-button primary"
                onClick={() =>
                  run({ type: "progress", id: r.id, status: next })
                }
              >
                {next === "En route"
                  ? "Start journey · En route"
                  : next === "Assistance in progress"
                    ? "Arrived · Begin assistance"
                    : "Complete mission"}
              </button>
            )}
          </Section>
          <div className="rf-actions">
            <Link
              className="rf-button secondary"
              to={`/volunteer/chat/${r.id}`}
            >
              {r.status === "Completed"
                ? "Read mission chat"
                : "Message Citizen"}
            </Link>
            {r.status !== "Completed" && (
              <button
                className="rf-button secondary"
                onClick={() => setConfirm("help")}
              >
                Additional assistance required
              </button>
            )}
          </div>
          {s.escalations.some((e) => e.requestId === r.id) && (
            <p className="rf-note">
              Assistance request recorded for Admin review. No additional
              Volunteer has been dispatched.
            </p>
          )}
        </>
      )}
      {r.status === "Approved" && (
        <button
          className="rf-button primary"
          onClick={() => setConfirm("claim")}
        >
          Accept mission
        </button>
      )}
      {r.volunteerId && !mine && (
        <p className="rf-note">
          This mission has already been assigned to another Volunteer.
        </p>
      )}
      {confirm && (
        <Dialog
          title={
            confirm === "claim"
              ? "Accept this mission?"
              : "Request additional assistance"
          }
          onClose={() => setConfirm(null)}
        >
          {confirm === "claim" ? (
            <>
              <p>
                You will take responsibility for this mission in the local
                scenario. Production acceptance requires a trusted server
                transaction.
              </p>
              <button
                className="rf-button primary"
                onClick={async () => {
                  await run({ type: "claim", id: r.id, volunteerId: "V-018" });
                  setConfirm(null);
                }}
              >
                Confirm acceptance
              </button>
            </>
          ) : (
            <form
              className="rf-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run({ type: "assistance", id: r.id, reason }))
                  setConfirm(null);
              }}
            >
              <label>
                What support is needed?
                <textarea
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <p>
                This escalates to Admin. It does not dispatch another Volunteer.
              </p>
              <button className="rf-button primary">
                Send assistance request
              </button>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
export function VolunteerMore() {
  const { signOut } = useSession();
  return (
    <>
      <Heading title="More" />
      <div className="rf-drawer-links">
        {[
          ["/volunteer/profile", "Profile"],
          ["/volunteer/settings", "Settings"],
          ["/volunteer/application-status", "Application and credentials"],
          ["/preparedness", "Preparedness"],
          ["/contacts", "Emergency contacts"],
          ["/about", "About RescuFlow"],
        ].map(([path, text]) => (
          <Link key={path} to={path}>
            {text}
          </Link>
        ))}
        <Link to="/" onClick={signOut}>
          Sign out
        </Link>
      </div>
    </>
  );
}

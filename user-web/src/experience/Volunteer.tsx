import { MobilePage } from "./MobilePage";
import { MissionRow } from "./MissionRow";
import "./VolunteerHome.css";
import "./Missions.css";
import "./RequestDetail.css";
import "./MissionDetail.css";
import "./VolunteerMore.css";
import "./ApplicationStatus.css";
import "./VolunteerApplication.css";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowUpRight, BookOpen, ChevronRight, FileCheck, Info, LogOut, MapPin, Phone, Settings as SettingsIcon, ShieldCheck, User } from "lucide-react";
import { nextStatus } from "../../../prototype/awareness";
import { approximateArea } from "../../../prototype/scenario";
import type { Status } from "../../../prototype/scenario";
import { useScenario, useSession } from "./context";
import {
  Badge,
  Dialog,
  Empty,
  LocationStatus,
  RequestFacts,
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
    <MobilePage title="Volunteer application" back="/volunteer/more" backLabel="More">
      <p className="ios-footer-copy">Submit identity evidence and volunteer or rescue certification for Admin review.</p>
      <form
        className="ios-application-form"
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
        <h2 className="ios-section-caption">Your details</h2><div className="ios-inset-group">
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
        </div><h2 className="ios-section-caption">Credentials</h2><div className="ios-inset-group">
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
        </div>
        <p className="ios-footer-copy">
          Use sample files only. This UI records filenames; nothing is uploaded.
          RescuFlow reviews eligibility and does not legally certify Volunteers.
        </p>
        <label className="rf-check">
          <input type="checkbox" required />I confirm that the submitted
          information is accurate for this application.
        </label>
        <button className="rf-button primary">Submit application</button>
      </form>
    </MobilePage>
  );
}
export function ApplicationStatus() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  return <MobilePage title="Application status" back="/volunteer/more" backLabel="More">
    <div className="ios-application-status"><span className={`ios-application-emblem ${v.status.toLowerCase()}`}><ShieldCheck size={36}/></span><Badge>{v.status}</Badge><h2>{v.status==="Pending"?"Awaiting review":v.status==="Rejected"?"Application not approved":"Volunteer access"}</h2><p>{v.name}</p></div>
    <div className="ios-inset-group ios-application-explanation"><p>{v.status==="Approved"?`Operational Volunteer ID: ${v.id}. This is not a login credential.`:"Your identity and credentials must be reviewed before mission access is available."}</p>{v.note&&<p>{v.note}</p>}</div>
    <div className="ios-application-action">{v.status==="Approved"?<Link className="rf-button primary" to="/volunteer/home">Open Volunteer Home</Link>:v.status==="Rejected"||v.status==="New"?<Link className="rf-button secondary" to="/volunteer/apply">Review and resubmit application</Link>:<p className="ios-footer-copy">Check back here after the Admin review.</p>}</div>
  </MobilePage>;
}

export function VolunteerHome() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  const active = s.requests.find(
    (r) =>
      r.volunteerId === v.id &&
      ["Assigned", "En route", "Assistance in progress"].includes(r.status),
  );
  return <MobilePage title="Home" large back="/volunteer/more" backLabel="More">
    <p className="ios-volunteer-greeting">{v.name} · {v.id} · Approved Volunteer</p>
    <section className="ios-duty-card"><Badge>{active?active.status:"Ready to assist"}</Badge><h2>{active?"Your active mission":"No active assignment"}</h2>{active?<><p>{active.area}<br/>{active.people} people reported · {active.emergency}</p><Link to={`/volunteer/missions/${active.id}`}>Continue mission<ArrowUpRight size={18}/></Link></>:<p>Review approved missions before accepting. You may have one active mission at a time.</p>}</section>
    <section className="ios-volunteer-section"><header><h2>Available nearby</h2><Link to="/volunteer/missions">All missions</Link></header><div className="ios-inset-group">{s.requests.filter(r=>r.status==="Approved").slice(0,3).map(r=><MissionRow request={r} key={r.id}/>)}</div></section>
    <section className="ios-volunteer-section"><header><h2>Mission map</h2><Link to="/volunteer/map">Explore map</Link></header><div className="ios-inset-group"><MapView role="volunteer" compact/></div></section>
    <section className="ios-volunteer-section"><header><h2>Recent activity</h2><Link to="/volunteer/activity">View all</Link></header><div className="ios-inset-group">{s.requests.filter(r=>r.volunteerId===v.id&&r.status==="Completed").map(r=><MissionRow request={r} key={r.id}/>)}</div></section>
  </MobilePage>;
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
    <MobilePage title={activity?"Activity":"Missions"} large back="/volunteer/home" backLabel="Home">
      <p className="ios-footer-copy">{activity?"Your current and completed assignments.":"Admin-approved cases. Review details before accepting."}</p>
      <div className="ios-missions">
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
      <p className="ios-mission-count">{requests.length} {activity?(requests.length===1?"assignment":"assignments"):(requests.length===1?"mission available":"missions available")}</p>
      <div className="ios-inset-group">
      {requests.length ? (
        requests.map((r) => (
          <MissionRow key={r.id} request={r}/>
        ))
      ) : (
        <Empty title="No matching missions">
          Try another filter or check back after Admin approval.
        </Empty>
      )}
      </div></div>
    </MobilePage>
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
    <MobilePage title="Mission details" back="/volunteer/missions" backLabel="Missions">
      <div className="ios-request-summary"><p>{r.id}</p><h2>{mine?r.area:approximateArea(r.area)}</h2></div>
      <div className="ios-request-content ios-mission-detail">
      <div className="rf-row-heading">
        <Badge>{r.status}</Badge>
        <Badge>{priority?.category || "Unassessed"}</Badge>
      </div>
      {mine && (          <Section title="Progress">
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
          </Section>)}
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
      </div>
    </MobilePage>
  );
}
export function VolunteerMore() {
  const { signOut } = useSession();
  const groups=[[
    {to:"/volunteer/profile",text:"Profile",icon:User,color:"#677585"},
    {to:"/volunteer/settings",text:"Settings",icon:SettingsIcon,color:"#677585"},
    {to:"/volunteer/application-status",text:"Application and credentials",icon:FileCheck,color:"#2563eb"},
  ],[
    {to:"/preparedness",text:"Preparedness",icon:BookOpen,color:"#248a55"},
    {to:"/contacts",text:"Emergency contacts",icon:Phone,color:"#d52d3d"},
    {to:"/about",text:"About RescuFlow",icon:Info,color:"#2563eb"},
  ]];
  return <MobilePage title="More" large back="/volunteer/home" backLabel="Home"><div className="ios-more">{groups.map((group,i)=><div className="ios-inset-group" key={i}>{group.map(({to,text,icon:Icon,color})=><Link to={to} key={to}><span style={{background:color}}><Icon size={20}/></span><strong>{text}</strong><ChevronRight size={17}/></Link>)}</div>)}<Link className="ios-signout" to="/" onClick={signOut}><LogOut size={20}/>Sign out</Link></div></MobilePage>;
}

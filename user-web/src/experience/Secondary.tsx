import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Bell, ChevronRight, MapPin, Phone, Send, ShieldCheck } from "lucide-react";
import { MobilePage } from "./MobilePage";
import "./Preparedness.css";
import "./Contacts.css";
import "./About.css";
import "./Profile.css";
import "./Chat.css";
import { timeLabel } from "../../../prototype/scenario";
import { useScenario, useSession } from "./context";
import { Empty, Heading } from "./ui";

export function Profile({ volunteer = false }: { volunteer?: boolean }) {
  const s = useScenario();
  const { run } = useSession();
  const profile = volunteer ? s.profiles.volunteer : s.profiles.citizen;
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(s.profiles.volunteer.email);
  const navigate = useNavigate();
  const returnTo = new URLSearchParams(useLocation().search).get("returnTo");
  return (
    <MobilePage title="Your profile" back={volunteer?"/volunteer/more":"/"} backLabel={volunteer?"More":"Home"}>
      <div className="ios-profile-identity"><span>{profile.name.slice(0,1) || "?"}</span><h2>{profile.name || "Your account"}</h2><p>{volunteer?"Volunteer":"Citizen"}</p></div>
      <form
        className="ios-profile-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run({
            type: "profile",
            role: volunteer ? "volunteer" : "citizen",
            name,
            phone: profile.phone,
            email,
          });
          if (ok && returnTo === "/sos") navigate("/sos");
        }}
      >
        <label>
          Full name
          <input
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Authenticated phone
          <input value={profile.phone} readOnly />
        </label>
        <p className="ios-footer-copy">Phone changes require a separate verified flow in the final system.</p>
        {volunteer && (
          <label>
            Contact email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        <button className="rf-button primary">Save changes</button>
      </form>
    </MobilePage>
  );
}
export function Settings() {
  const s = useScenario();
  const { run } = useSession();
  const volunteer = useLocation().pathname.startsWith("/volunteer");
  return (
    <MobilePage title="Settings" large back={volunteer?"/volunteer/more":"/"} backLabel={volunteer?"More":"Home"}>
      <h2 className="ios-section-caption">Notifications</h2>
      <div className="ios-inset-group">
        <label className="ios-settings-row">
          <span className="ios-settings-icon red"><Bell size={20}/></span>
          <span>In-app updates</span>
          <span className="rf-toggle">
          <input
            aria-label="In-app update preference"
            type="checkbox"
            checked={s.settings.inApp}
            onChange={(e) =>
              run({ type: "settings", ...s.settings, inApp: e.target.checked })
            }
          />
          </span>
        </label>
      </div>
      <p className="ios-footer-copy">Critical rescue status remains visible in Track. Web push is not connected; device support and permission will be handled during integration.</p>
      <h2 className="ios-section-caption">Location</h2>
      <div className="ios-inset-group">
        <label className="ios-settings-row">
          <span className="ios-settings-icon blue"><MapPin size={20}/></span>
          <span>Foreground location</span>
          <span className="rf-toggle">
          <input
            aria-label="Foreground location preference"
            type="checkbox"
            checked={s.settings.location}
            onChange={(e) =>
              run({
                type: "settings",
                ...s.settings,
                location: e.target.checked,
              })
            }
          />
          </span>
        </label>
      </div>
      <p className="ios-footer-copy">Permission is requested when you choose a location action. This preference does not grant browser permission or enable continuous background tracking.</p>
    </MobilePage>
  );
}
export function Preparedness() {
  const [stage, setStage] = useState("Before");
  const content: Record<string, string[]> = {
    Before: [
      "Keep medication, identification and essential supplies together.",
      "Know nearby higher ground and follow official evacuation guidance.",
      "Charge your phone and discuss a meeting point with your household.",
    ],
    During: [
      "Avoid entering floodwater on foot or in a vehicle.",
      "Move away from rising water where it is safe to do so.",
      "Follow official instructions. Contact emergency services in immediate danger.",
    ],
    After: [
      "Wait for official advice before returning to affected buildings.",
      "Stay clear of damaged electrical equipment and contaminated water.",
      "Seek appropriate help for injury or illness.",
    ],
  };
  return <MobilePage title="Preparedness" backLabel="Home">
    <p className="ios-footer-copy">Flood preparedness</p>
    <div className="ios-prepared-segments" aria-label="Flood stage">{Object.keys(content).map(v=><button key={v} aria-pressed={stage===v} onClick={()=>setStage(v)}>{v}</button>)}</div>
    <h2 className="ios-prepared-title">{stage} a flood</h2>
    <ul className="ios-inset-group ios-guidance">{content[stage].map((c,i)=><li key={c}><span aria-hidden="true">{i+1}</span><p>{c}</p></li>)}</ul>
    <Link className="ios-prepared-contact" to="/contacts">Emergency contacts <ChevronRight size={18}/></Link>
    <p className="ios-footer-copy">General draft guidance. Content and official references require verification before release. This is not a recovery or aid application.</p>
  </MobilePage>;
}

export function Contacts() {
  return <MobilePage title="Emergency contacts" back="/" backLabel="Home">
    <div className="ios-contacts-intro"><span className="ios-contacts-symbol"><Phone size={30}/></span><h2>Need immediate help?</h2><p>For immediate danger or a life-threatening emergency, contact emergency services.</p></div>
    <h2 className="ios-section-caption">Malaysia emergency services</h2>
    <a className="ios-contact-dial ios-inset-group" href="tel:999"><span><strong>Emergency services</strong><small>Police, fire and ambulance</small></span><span className="ios-contact-number"><Phone size={18}/>999</span></a>
    <p className="ios-footer-copy">Opens your phone dialer. RescuFlow does not directly dispatch government services. Contact details require release verification.</p>
    <Link className="ios-prepared-contact" to="/sos">Request rescue through RescuFlow<ChevronRight size={18}/></Link>
  </MobilePage>;
}

export function About() {
  return <MobilePage title="About RescuFlow">
    <div className="ios-about-identity"><ShieldCheck size={42}/><h2>RescuFlow</h2><p>Flood awareness and rescue coordination for Selangor.</p></div>
    <h2 className="ios-section-caption">Understand, request, coordinate</h2>
    <div className="ios-inset-group ios-about-copy"><p>Local flood information, structured SOS reporting and human-reviewed rescue coordination in one place.</p><p>AI assists interpretation. Administrators review requests and approved Volunteers accept missions.</p></div>
    <h2 className="ios-section-caption">Design-validation build</h2>
    <div className="ios-inset-group ios-about-copy"><p>All flood values, identities, documents, source health and rescue operations are synthetic. Real authentication, backend authorization, mission locking and rescue dispatch are not connected.</p></div>
    <h2 className="ios-section-caption">Planned services</h2>
    <div className="ios-inset-group ios-about-copy"><p>React, Firebase, Cloud Functions, FastAPI, Gemini and Google Maps.</p><p>Browser location is foreground only. External navigation is not flood-safe routing.</p></div>
  </MobilePage>;
}

export function Chat({
  role = "citizen",
}: {
  role?: "citizen" | "volunteer" | "admin";
}) {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const [text, setText] = useState("");
  const r = s.requests.find((r) => r.id === id);
  if (
    !r ||
    !r.volunteerId ||
    (role === "citizen" && r.citizenId !== "C-001") ||
    (role === "volunteer" && r.volunteerId !== "V-018")
  )
    return (
      <Empty title="Chat is not available">
        Communication opens only for an assigned rescue.
      </Empty>
    );
  const readOnly = role === "admin" || r.status === "Completed";
  return (
    <MobilePage title="Messages" back={role==="volunteer"?`/volunteer/missions/${id}`:`/requests/${id}`} backLabel="Rescue" desktop={role==="admin"}>
      <div className={role==="admin"?undefined:"ios-conversation"}>
      {role==="admin" && <Heading
        title={`Mission chat · ${r.id}`}
        subtitle={
          readOnly
            ? "Read-only communication record"
            : "Citizen and assigned Volunteer only"
        }
        back={
          role === "admin"
            ? `/missions/${id}`
            : role === "volunteer"
              ? `/volunteer/missions/${id}`
              : `/requests/${id}`
        }
      />}
      {role!=="admin" && <div className="ios-conversation-person"><span>{role==="citizen"?s.volunteers.find(v=>v.id===r.volunteerId)?.name.slice(0,1):s.profiles.citizen.name.slice(0,1)}</span><h2>{role==="citizen"?s.volunteers.find(v=>v.id===r.volunteerId)?.name:s.profiles.citizen.name}</h2><p>{r.id} · {readOnly?"Read-only record":"Assigned rescue conversation"}</p></div>}
      <div className="rf-chat" aria-live="polite">
        {s.messages.filter((m) => m.requestId === id).length === 0 && (
          <p className="rf-note">
            No messages yet. Share concise information needed for this rescue.
          </p>
        )}
        {s.messages
          .filter((m) => m.requestId === id)
          .map((m) => (
            <article
              key={m.id}
              className={`rf-message ${m.author === role ? "own" : ""}`}
            >
              <strong>
                {m.author === "citizen"
                  ? s.profiles.citizen.name
                  : s.volunteers.find((v) => v.id === r.volunteerId)?.name}
              </strong>
              <p>{m.text}</p>
              <small>{timeLabel(m.time)} MYT</small>
            </article>
          ))}
      </div>
      {readOnly ? (
        <p className="rf-note">
          {role === "admin"
            ? "Admin monitors this conversation without participating."
            : "This mission is complete. Messages are read-only."}
        </p>
      ) : (
        <form
          className="rf-chat-compose"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run({ type: "message", id: r.id, author: role, text }))
              setText("");
          }}
        >
          <label className="rf-sr" htmlFor="chat-message">
            Message
          </label>
          <input
            id="chat-message"
            required
            maxLength={2000}
            placeholder="Write a message"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="rf-button primary" aria-label="Send message">
            <Send size={19} />
          </button>
        </form>
      )}
      </div>
    </MobilePage>
  );
}

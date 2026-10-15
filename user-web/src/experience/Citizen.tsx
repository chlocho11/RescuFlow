import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  ArrowUpRight,
  CloudRain,
  MapPin,
  ShieldCheck,
  TriangleAlert,
  Waves,
} from "lucide-react";
import { awareness, forecast } from "../../../prototype/awareness";
import {
  citizenNotifications,
  scenarioDate,
  timeLabel,
} from "../../../prototype/scenario";
import { service, useScenario, useSession } from "./context";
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

export function CitizenHome() {
  const [area, setArea] = useState("Subang Jaya");
  const [state, setState] = useState("warning");
  return (
    <>
      <div className="rf-location">
        <MapPin size={18} />
        <label>
          <span>Selected area</span>
          <select value={area} onChange={(e) => setArea(e.target.value)}>
            <option>Subang Jaya</option>
            <option>Shah Alam</option>
            <option>Klang</option>
            <option>Petaling Jaya</option>
          </select>
        </label>
        <small>Selangor</small>
      </div>
      <Heading
        title="Your local flood situation"
        subtitle={`${scenarioDate} · Illustrative conditions`}
      />
      <div className="rf-situation">
        <div className="rf-row-heading">
          <TriangleAlert size={22} />
          <Badge>
            {state === "warning"
              ? "Official warning example"
              : state === "normal"
                ? "No current warning in sample"
                : "Data unavailable"}
          </Badge>
        </div>
        <h2>
          {state === "warning"
            ? "Heavy rain may affect low-lying areas"
            : state === "normal"
              ? "Stay aware of changing conditions"
              : "Current conditions cannot be confirmed"}
        </h2>
        <p>
          {state === "unavailable"
            ? "A missing feed does not mean the area is safe. Check official guidance and local conditions."
            : `For ${area}, prepare essentials and monitor water around you. Avoid walking or driving through floodwater.`}
        </p>
        <small>
          METMalaysia-style sample · Issued 08:45 MYT · Valid until 12:00
        </small>
        <Link to="/alerts/warning-usj">
          Read warning details
          <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="rf-home-actions">
        <Link className="rf-button emergency" to="/sos">
          <TriangleAlert size={19} />
          Request rescue
        </Link>
        <Link className="rf-button secondary" to="/preparedness">
          <ShieldCheck size={19} />
          Preparedness guide
        </Link>
      </div>
      <Section title="Current observations">
        <div className="rf-observations">
          <Link to="/alerts/station-usj">
            <Waves />
            <div>
              <small>Sample station SJ-01 · Sungai Damansara basin</small>
              <h3>
                4.20 m <Badge>Alert</Badge>
              </h3>
              <p>Station datum, not local flood depth</p>
              <small>Observed 07:30 MYT · JPS-style sample · Stale</small>
            </div>
          </Link>
          <Link to="/alerts/rain-usj">
            <CloudRain />
            <div>
              <small>Sample rainfall station SJ-02</small>
              <h3>32 mm over 1 hour</h3>
              <p>Observation period 06:30–07:30 MYT</p>
              <small>JPS-style sample · Source error</small>
            </div>
          </Link>
        </div>
      </Section>
      <Section title="Short forecast">
        <div className="rf-forecast">
          {forecast.map((f) => (
            <div key={f.time}>
              <small>{f.time}</small>
              <CloudRain size={23} />
              <strong>{f.condition}</strong>
            </div>
          ))}
        </div>
        <p className="rf-meta">
          Forecast example · Issued 09:00 MYT · METMalaysia-style sample
        </p>
      </Section>
      <Section
        title="Nearby warnings"
        action={<Link to="/alerts">All alerts</Link>}
      >
        <Link className="rf-list-row" to="/alerts/warning-usj">
          <span>
            <strong>Heavy rain warning</strong>
            <small>Subang Jaya and surrounding areas · 08:45 MYT</small>
          </span>
          <Badge>Warning</Badge>
        </Link>
      </Section>
      <Section title="Flood map" action={<Link to="/map">View full map</Link>}>
        <MapView compact />
      </Section>
      <Section title="Nearby areas">
        <div className="rf-list">
          {["Shah Alam", "Petaling Jaya", "Klang"].map((name) => (
            <Link className="rf-list-row" to="/map" key={name}>
              <span>
                <strong>{name}</strong>
                <small>Sample warning context · Check area details</small>
              </span>
              <MapPin size={17} />
            </Link>
          ))}
        </div>
      </Section>
      {import.meta.env.DEV && (
        <details className="rf-state-controls">
          <summary>Development: awareness state</summary>
          <select
            aria-label="Awareness scenario"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="warning">Warning</option>
            <option value="normal">Normal</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </details>
      )}
    </>
  );
}

export function SosForm() {
  const s = useScenario();
  const { run, draft, saveDraft } = useSession();
  const navigate = useNavigate();
  const [description, setDescription] = useState(
    draft?.description ||
      "Air naik dengan cepat. Empat orang di rumah, seorang warga emas. Kami perlukan bantuan untuk keluar.",
  );
  const [area, setArea] = useState(draft?.area || "USJ 6, Subang Jaya");
  const [people, setPeople] = useState(draft?.people || 4);
  const [emergency, setEmergency] = useState(
    draft?.emergency || "Trapped by floodwater",
  );
  const [vulnerabilities, setVulnerabilities] = useState<string[]>(
    draft?.vulnerabilities || ["Older adult"],
  );
  const [photos, setPhotos] = useState<string[]>(draft?.photos || []);
  const [position, setPosition] = useState(
    draft?.position || { lat: 3.048, lng: 101.587 },
  );
  const [locationState, setLocationState] = useState(
    "Sample coordinate selected. Confirm or correct the location below.",
  );
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(draft?.confirmed || false);
  useEffect(() => {
    saveDraft({
      description,
      area,
      people,
      emergency,
      vulnerabilities,
      photos,
      position,
      confirmed,
    });
  }, [
    description,
    area,
    people,
    emergency,
    vulnerabilities,
    photos,
    position,
    confirmed,
    saveDraft,
  ]);
  const active = s.requests.find(
    (r) =>
      r.citizenId === "C-001" &&
      !["Completed", "Rejected", "Cancelled"].includes(r.status),
  );
  function locate() {
    if (!navigator.geolocation) {
      setLocationState(
        "Geolocation unavailable. Enter the coordinates manually.",
      );
      return;
    }
    setLocationState("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocationState(
          `Position received with ±${Math.round(p.coords.accuracy)} m accuracy. Correct it if needed.`,
        );
        setConfirmed(false);
      },
      (e) =>
        setLocationState(
          e.code === 1
            ? "Permission denied. You can enter the rescue location manually."
            : "Position unavailable or timed out. Enter the rescue location manually.",
        ),
      { timeout: 10000, enableHighAccuracy: true },
    );
  }
  return (
    <>
      <Heading
        title="Request rescue"
        subtitle="One form for your emergency. This build saves only a synthetic request locally."
        back="/"
      />
      {active ? (
        <Empty title="You have an active request">
          <Link to={`/requests/${active.id}`}>Open {active.id}</Link>
        </Empty>
      ) : (
        <form
          className="rf-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await run({
              type: "submit",
              description,
              people,
              area,
              vulnerabilities,
              location: position,
              emergency,
              photoNames: photos,
            });
            setBusy(false);
            if (ok) {
              const newest = service.getSnapshot().requests[0];
              navigate(`/requests/${newest.id}/received`);
            }
          }}
        >
          <Section title="Where is help needed?">
            <label>
              Rescue area / address
              <textarea
                rows={2}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                required
              />
            </label>
            <button
              type="button"
              className="rf-button secondary"
              onClick={locate}
            >
              <MapPin size={17} />
              Use my location
            </button>
            <p className="rf-note" role="status">
              {locationState}
            </p>
            <div className="rf-field-pair">
              <label>
                Latitude
                <input
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  required
                  value={position.lat}
                  onChange={(e) => {
                    setPosition({ ...position, lat: Number(e.target.value) });
                    setConfirmed(false);
                  }}
                />
              </label>
              <label>
                Longitude
                <input
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  required
                  value={position.lng}
                  onChange={(e) => {
                    setPosition({ ...position, lng: Number(e.target.value) });
                    setConfirmed(false);
                  }}
                />
              </label>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Check selected coordinate on Google Maps
            </a>
            <label className="rf-check">
              <input
                type="checkbox"
                required
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              I have confirmed where help is needed.
            </label>
          </Section>
          <Section title="People and situation">
            <label>
              Number of people
              <input
                type="number"
                min="1"
                step="1"
                required
                value={people}
                onChange={(e) => setPeople(Number(e.target.value))}
              />
            </label>
            <fieldset>
              <legend>People needing additional support</legend>
              {[
                "Older adult",
                "Child",
                "Mobility limitation",
                "Medical needs",
                "Unknown",
              ].map((v) => (
                <label key={v} className="rf-check">
                  <input
                    type="checkbox"
                    checked={vulnerabilities.includes(v)}
                    onChange={(e) =>
                      setVulnerabilities(
                        e.target.checked
                          ? [
                              ...vulnerabilities.filter((x) =>
                                v === "Unknown" ? false : x !== "Unknown",
                              ),
                              v,
                            ]
                          : vulnerabilities.filter((x) => x !== v),
                      )
                    }
                  />
                  {v}
                </label>
              ))}
            </fieldset>
            <label>
              Situation
              <select
                value={emergency}
                onChange={(e) => setEmergency(e.target.value)}
              >
                {[
                  "Trapped by floodwater",
                  "Evacuation assistance",
                  "Flood-related medical emergency",
                  "Other flood emergency",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Describe what is happening
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                maxLength={4000}
              />
            </label>
            <small>
              English, Bahasa Malaysia or mixed language. Include what help you
              need.
            </small>
          </Section>
          <Section title="Optional photo">
            <label>
              Choose supporting images
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setPhotos(Array.from(e.target.files || []).map((f) => f.name))
                }
              />
            </label>
            {photos.map((p, i) => (
              <div className="rf-list-row" key={`${p}-${i}`}>
                {p}
                <button
                  type="button"
                  className="rf-text"
                  onClick={() =>
                    setPhotos(photos.filter((_, index) => i !== index))
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <small>Only filenames are recorded. Images are not uploaded.</small>
          </Section>
          <Section title="Your contact">
            <p>
              {s.profiles.citizen.name}
              <br />
              {s.profiles.citizen.phone}
            </p>
            <Link to="/profile?returnTo=/sos">Edit profile</Link>
          </Section>
          <button className="rf-button emergency" disabled={busy || !confirmed}>
            {busy ? "Saving local request…" : "Submit rescue request"}
          </button>
          <p className="rf-muted">
            No rescue service receives this request. In immediate danger, use
            emergency services.
          </p>
        </form>
      )}
    </>
  );
}
export function Received() {
  const { id } = useParams();
  return (
    <>
      <Heading
        title="Request received locally"
        subtitle={`${id} · Awaiting review`}
      />
      <div className="rf-receipt">
        <ShieldCheck size={40} />
        <h2>Your details are saved in this scenario</h2>
        <p>
          Receipt is separate from approval and Volunteer assignment. No real
          rescue request was sent.
        </p>
        <Link className="rf-button primary" to={`/requests/${id}`}>
          Track request
        </Link>
      </div>
    </>
  );
}
export function Track() {
  const s = useScenario();
  const mine = s.requests.filter((r) => r.citizenId === "C-001");
  const active = mine.filter(
    (r) => !["Completed", "Rejected", "Cancelled"].includes(r.status),
  );
  return (
    <>
      <Heading
        title="Your rescue requests"
        subtitle="Follow the review and rescue process."
      />
      <Section title="Active request">
        {active.length ? (
          active.map((r) => (
            <RequestRow key={r.id} request={r} to={`/requests/${r.id}`} />
          ))
        ) : (
          <Empty title="No active request">
            If you need help due to flooding,{" "}
            <Link to="/sos">request rescue</Link>.
          </Empty>
        )}
      </Section>
      <Section title="Previous requests">
        {mine
          .filter((r) => !active.includes(r))
          .map((r) => (
            <RequestRow key={r.id} request={r} to={`/requests/${r.id}`} />
          ))}
      </Section>
    </>
  );
}
export function RequestDetail() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const [cancel, setCancel] = useState(false);
  const r = s.requests.find((r) => r.id === id && r.citizenId === "C-001");
  if (!r)
    return (
      <Empty title="Request not found">
        Return to <Link to="/track">your requests</Link>.
      </Empty>
    );
  const v = s.volunteers.find((v) => v.id === r.volunteerId);
  return (
    <>
      <Heading title={r.id} subtitle={r.area} back="/track" status={<Badge>{r.status}</Badge>} />
      <Section title="Rescue progress">
        <Timeline request={r} />
        {r.status === "Approved" && (
          <p>Approved and awaiting an available Volunteer.</p>
        )}
        {r.note && <p className="rf-note">Review note: {r.note}</p>}
      </Section>
      {v && (
        <Section title="Assigned Volunteer">
          <div className="rf-person">
            <span className="rf-avatar">
              {v.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
            <div>
              <h3>{v.name}</h3>
              <small>{v.id} · Assigned to this request</small>
            </div>
          </div>
          <LocationStatus requestId={r.id} />
          <Link className="rf-button primary" to={`/chat/${r.id}`}>
            Message Volunteer
          </Link>
        </Section>
      )}
      <Section title="Your original submission">
        <RequestFacts request={r} />
        <p className="rf-description">{r.description}</p>
        {r.photoNames.length > 0 && (
          <p>Selected filenames: {r.photoNames.join(", ")}</p>
        )}
      </Section>
      {["Under review", "Approved"].includes(r.status) && (
        <button className="rf-button secondary" onClick={() => setCancel(true)}>
          Cancel request
        </button>
      )}
      {cancel && (
        <Dialog title="Cancel this request?" onClose={() => setCancel(false)}>
          <p>
            Cancellation is available before assignment. This changes your local
            scenario only.
          </p>
          <button
            className="rf-button emergency"
            onClick={async () => {
              await run({ type: "cancel", id: r.id });
              setCancel(false);
            }}
          >
            Confirm cancellation
          </button>
        </Dialog>
      )}
    </>
  );
}
export function Alerts({ admin = false }: { admin?: boolean }) {
  const s = useScenario();
  const { session } = useSession();
  const [tab, setTab] = useState("Flood & Weather");
  const [search, setSearch] = useState("");
  const updates = (admin ? s.notifications : citizenNotifications(s)).filter(
    (n) =>
      `${n.title} ${n.detail}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <Heading
        title="Alerts"
        subtitle="Warnings, source context and rescue updates."
      />
      <div className="rf-toolbar">
        <div className="rf-segments">
          {["Flood & Weather", "Rescue Updates"].map((v) => (
            <button key={v} aria-pressed={tab === v} onClick={() => setTab(v)}>
              {v}
            </button>
          ))}
        </div>
        <input
          aria-label="Search alerts"
          placeholder="Search alerts"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {tab === "Flood & Weather" ? (
        awareness
          .filter(
            (a) =>
              a.kind === "warning" &&
              a.title.toLowerCase().includes(search.toLowerCase()),
          )
          .map((a) => (
            <Link className="rf-alert-row" to={`/alerts/${a.id}`} key={a.id}>
              <TriangleAlert />
              <div>
                <Badge>Official warning example</Badge>
                <h2>{a.title}</h2>
                <p>{a.summary}</p>
                <small>{a.meta}</small>
              </div>
            </Link>
          ))
      ) : session?.role === "citizen" || admin ? (
        updates.length ? (
          updates.map((n) => (
            <Link
              className={`rf-list-row ${n.read ? "" : "unread"}`}
              key={n.id}
              to={admin ? `/sos/${n.requestId}` : `/alerts/update-${n.id}`}
            >
              <span>
                <strong>{n.title}</strong>
                <small>
                  {n.detail} · {timeLabel(n.time)} MYT
                </small>
              </span>
              <Badge>{n.read ? "Read" : "New"}</Badge>
            </Link>
          ))
        ) : (
          <Empty title="No rescue updates yet">
            Updates will appear as requests move through the rescue workflow.
          </Empty>
        )
      ) : (
        <Empty title="Your personal updates">
          <Link to="/login?returnTo=/alerts">Sign in</Link> to see rescue
          updates.
        </Empty>
      )}
    </>
  );
}
export function AlertDetail({ admin = false }: { admin?: boolean }) {
  const { id = "" } = useParams();
  const s = useScenario();
  const { run, session } = useSession();
  const n = citizenNotifications(s).find((n) => `update-${n.id}` === id);
  const a = awareness.find((a) => a.id === id);
  if (n && session?.role === "citizen")
    return (
      <>
        <Heading title={n.title} back="/alerts" />
        <p>{n.detail}</p>
        <p>{timeLabel(n.time)} MYT</p>
        <button
          className="rf-button secondary"
          onClick={() => run({ type: "read", id: n.id })}
        >
          {n.read ? "Marked as read" : "Mark as read"}
        </button>
        <Link className="rf-button primary" to={`/requests/${n.requestId}`}>
          View request
        </Link>
      </>
    );
  return a ? (
    <>
      <Heading title={a.title} back="/alerts" />
      <Badge>{a.status}</Badge>
      <Section
        title={
          a.kind === "warning" ? "Warning information" : "Observation context"
        }
      >
        <p>{a.summary}</p>
        <p className="rf-note">{a.meta}</p>
        <p>
          All values are synthetic examples for design validation. Consult
          verified official information before making real decisions.
        </p>
        <Link
          className="rf-button secondary"
          to={admin ? "/operations" : "/map"}
        >
          View map
        </Link>
      </Section>
    </>
  ) : (
    <Empty title="Alert unavailable">
      Return to <Link to="/alerts">Alerts</Link>.
    </Empty>
  );
}

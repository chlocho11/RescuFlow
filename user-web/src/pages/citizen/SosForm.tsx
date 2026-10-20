import {
MapPin
} from "lucide-react";
import { useEffect,useState } from "react";
import { Link,useNavigate } from "react-router";
import { service,useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import {
Empty,
Section
} from "../../components/ui";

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
    <MobilePage title="Request rescue">
      <p className="ios-footer-copy">One form for your emergency. This build saves only a synthetic request locally.</p>
      {active ? (
        <Empty title="You have an active request">
          <Link to={`/requests/${active.id}`}>Open {active.id}</Link>
        </Empty>
      ) : (
        <form
          className="ios-intake-form"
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
    </MobilePage>
  );
}

// UI component for Sos Review.
import type { ProfileContact } from "../common/profileContact";
import { ReportContact } from "./ReportContact";
import { ReportPhotos } from "./ReportPhotos";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import type { SosInput } from "./sosModel";
// Handles Sos Review for this feature.
export function SosReview({
  value,
  onEdit,
  busy,
  onContactChange,
}: {
  value: SosInput;
  onEdit(): void;
  busy: boolean;
  onContactChange?(contact: ProfileContact): void;
}) {
  const rows = [
    ["Emergency", value.emergency],
    ["People", String(value.people)],
    ["Water level", value.waterLevel],
    ["Extra help", value.extraHelp.join(", ") || "Not specified"],
    ...(value.reportedUrgency
      ? [["Your assessment", `${value.reportedUrgency} (reported)`]]
      : []),
  ];
  const point = value.location.point;
  return (
    <div className="sos-review-groups">
      <section className="sos-review-box">
        <div className="sos-box-heading">
          <h2>Location</h2>
          <button type="button" onClick={onEdit} disabled={busy}>
            Edit
          </button>
        </div>
        {point && (
          <div className="sos-location-map">
            <GoogleBasemap
              items={[
                {
                  id: "review-point",
                  title: "Confirmed rescue location",
                  kind: "case",
                  position: point,
                  summary: "",
                  meta: "",
                  status: "Selected",
                  sample: false,
                },
              ]}
              onSelect={() => {}}
              zoom={15}
              center={point}
              publicMarkers
              mapLabel="Confirmed rescue location"
            />
          </div>
        )}
        <p>{value.location.address || "Confirmed map location"}</p>
        <small>
          {point?.lat.toFixed(5)}, {point?.lng.toFixed(5)}
        </small>
      </section>
      <section className="sos-review-box">
        <h2>People and emergency</h2>
        <dl>
          {rows.map(([label, entry]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{entry}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="sos-review-box">
        <h2>Situation description</h2>
        <p className="sos-original-description">{value.description}</p>
      </section>
      <section className="sos-review-box">
        <h2>Photos</h2>
        <ReportPhotos
          photos={value.photos.map((file) => ({ name: file.name, file }))}
          emptyText="No photos selected."
        />
      </section>
      <section className="sos-review-box">
        <ReportContact
          value={value.contact}
          onChange={onContactChange}
          disabled={busy}
        />
      </section>
    </div>
  );
}

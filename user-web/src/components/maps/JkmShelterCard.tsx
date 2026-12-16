// UI component for Jkm Shelter Card.
import { House, MapPin, Navigation } from "lucide-react";
import type { CitizenMapRecord } from "./citizenMapData";
import { UpdatedAt } from "../data/UpdatedAt";

// Handles Jkm Shelter Card for this feature.
export function JkmShelterCard({
  record,
  onViewMap,
}: {
  record: CitizenMapRecord;
  onViewMap: () => void;
}) {
  const shelter = record.shelter!;
  const percent =
    shelter.occupancyPercent === null
      ? "Unavailable"
      : `${new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 }).format(shelter.occupancyPercent)}%`;
  const occupancy = shelter.occupancyPercent;
  const band =
    occupancy === null
      ? "Unknown"
      : occupancy >= 100
        ? "At capacity"
        : occupancy >= 75
          ? "Filling up"
          : "Below 75%";
  const destination = new URLSearchParams({
    api: "1",
    destination: `${record.position.lat},${record.position.lng}`,
    travelmode: "driving",
    dir_action: "navigate",
  });
  return (
    <article className="citizen-shelter-card" aria-label={record.title}>
      <div className="citizen-shelter-heading">
        <House size={22} aria-hidden="true" />
        <h3>{record.title}</h3>
        <span>Active</span>
      </div>
      <p className="citizen-shelter-location">{record.summary}</p>
      <div className="shelter-capacity" data-band={band}>
        <div>
          <span>Occupancy</span>
          <strong>{percent}</strong>
        </div>
        <div className="shelter-meter" aria-hidden="true">
          <i style={{ width: Math.min(100, occupancy ?? 0) + "%" }} />
        </div>
        <small>
          {occupancy !== null && occupancy > 100 ? "Over capacity" : band}
        </small>
      </div>
      <div className="citizen-shelter-counts">
        <strong>
          {shelter.people === null
            ? "People: Unavailable"
            : `${shelter.people} people`}
        </strong>
        <span>
          {shelter.families === null
            ? "Families: Unavailable"
            : `${shelter.families} families`}
        </span>
      </div>
      {shelter.openedLabel && (
        <small className="shelter-opened">Opened {shelter.openedLabel}</small>
      )}
      <UpdatedAt value={shelter.sourceUpdatedAt} />
      <div className="citizen-shelter-actions">
        <button type="button" onClick={onViewMap}>
          <MapPin size={16} aria-hidden="true" />
          View on map
        </button>
        <a
          href={`https://www.google.com/maps/dir/?${destination}`}
          target="_blank"
          rel="noreferrer"
        >
          <Navigation size={16} aria-hidden="true" />
          Navigate
        </a>
      </div>
    </article>
  );
}

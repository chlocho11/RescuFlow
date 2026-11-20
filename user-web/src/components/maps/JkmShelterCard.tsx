import { House, MapPin, Navigation } from "lucide-react";
import type { CitizenMapRecord } from "./citizenMapData";

export function JkmShelterCard({ record, onViewMap }: { record: CitizenMapRecord; onViewMap: () => void }) {
  const shelter = record.shelter!;
  const percent = shelter.occupancyPercent === null ? "Unavailable" : `${new Intl.NumberFormat("en-MY", { maximumFractionDigits: 2 }).format(shelter.occupancyPercent)}%`;
  const destination = new URLSearchParams({ api: "1", destination: `${record.position.lat},${record.position.lng}`, travelmode: "driving", dir_action: "navigate" });
  return <article className="citizen-shelter-card" aria-label={record.title}>
    <div className="citizen-shelter-heading"><House size={22} aria-hidden="true" /><h3>{record.title}</h3><span>Active</span></div>
    <p className="citizen-shelter-location">{record.summary}</p>
    <div className="citizen-shelter-counts"><strong>{shelter.people === null ? "People: Unavailable" : `${shelter.people} people`}</strong><span>{shelter.families === null ? "Families: Unavailable" : `${shelter.families} families`}</span></div>
    <p className="citizen-shelter-occupancy">Occupancy <strong>{percent}</strong>{shelter.openedLabel && <span>Opened {shelter.openedLabel}</span>}</p>
    <a className="citizen-shelter-source" href={shelter.sourceUrl} target="_blank" rel="noreferrer">{record.meta}</a>
    <div className="citizen-shelter-actions"><button type="button" onClick={onViewMap}><MapPin size={16} aria-hidden="true" />View on map</button><a href={`https://www.google.com/maps/dir/?${destination}`} target="_blank" rel="noreferrer"><Navigation size={16} aria-hidden="true" />Navigate</a></div>
  </article>;
}

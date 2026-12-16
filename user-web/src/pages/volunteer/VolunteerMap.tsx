// UI component for Volunteer Map.
import { Link, useLocation } from "react-router";
import { MapView } from "../../components/maps/MapView";

import { VolunteerCasesMap } from "./VolunteerCasesMap";
import "./VolunteerHome.css";

// Handles Volunteer Map for this feature.
export function VolunteerMap() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const cases = params.get("view") === "cases";
  params.delete("view");
  const floodSearch = params.toString();
  params.set("view", "cases");
  return (
    <div className="volunteer-map">
      <nav className="volunteer-map-tabs" aria-label="Volunteer map views">
        <Link
          to={{ search: floodSearch }}
          aria-current={cases ? undefined : "page"}
        >
          Flood
        </Link>
        <Link
          to={{ search: params.toString() }}
          aria-current={cases ? "page" : undefined}
        >
          Cases
        </Link>
      </nav>
      {cases ? (
        <VolunteerCasesMap area={params.get("area")} />
      ) : (
        <MapView role="volunteer" />
      )}
    </div>
  );
}

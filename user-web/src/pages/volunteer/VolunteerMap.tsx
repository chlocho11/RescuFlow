import { Link, useLocation } from "react-router";
import { MapView } from "../../components/maps/MapView";
import { GoogleBasemap } from "../../components/maps/GoogleBasemap";
import { homeAreas, resolveHomeArea } from "../citizen/homeAreas";
import { LiveMissions } from "./LiveMissions";
import "./VolunteerHome.css";

export function VolunteerMap() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const cases = params.get("view") === "cases";
  params.delete("view");
  const floodSearch = params.toString();
  params.set("view", "cases");
  return <div className="volunteer-map">
    <nav className="volunteer-map-tabs" aria-label="Volunteer map views">
      <Link to={{ search: floodSearch }} aria-current={cases ? undefined : "page"}>Flood</Link>
      <Link to={{ search: params.toString() }} aria-current={cases ? "page" : undefined}>Cases</Link>
    </nav>
    {cases ? <div className="volunteer-cases-view">
      <div className="volunteer-cases-basemap" aria-label="Area overview">
        <GoogleBasemap items={[]} onSelect={() => {}} zoom={12} center={homeAreas[resolveHomeArea(params.get("area"))]} />
      </div>
      <section className="volunteer-map-cases" aria-labelledby="volunteer-cases-title">
        <h1 id="volunteer-cases-title">Approved cases</h1>
        <LiveMissions embedded />
      </section>
    </div> : <MapView role="volunteer" />}
  </div>;
}

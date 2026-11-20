import { Check, ChevronDown, MapPin, Menu } from "lucide-react";
import { useRef, useState, type RefObject } from "react";
import { useSearchParams } from "react-router";
import { homeAreas, searchHomeAreas, type HomeArea } from "../../pages/citizen/homeAreas";
import { saveForecastArea, selectedForecastArea } from "../../pages/citizen/selectedForecastArea";
import { Dialog } from "../ui";

export function HomeHeader({ onMenu, expanded, menuRef }: {
  onMenu(): void; expanded: boolean; menuRef: RefObject<HTMLButtonElement | null>;
}) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = selectedForecastArea(params.get("area"));
  const places = query === null ? [] : searchHomeAreas(query);

  function selectArea(area: HomeArea) {
    saveForecastArea(area);
    const next = new URLSearchParams(params);
    next.set("area", area);
    setParams(next, { replace: true });
    setQuery(null);
  }

  return <header className="rf-user-header">
    <button type="button" className="rf-icon" onClick={onMenu} ref={menuRef} aria-label="Open menu" aria-expanded={expanded} aria-haspopup="dialog">
      <Menu size={24} aria-hidden="true" />
    </button>
    <button type="button" className="home-area-control" onClick={() => setQuery("")}
      aria-label={`Select location. Current location ${selected}`} aria-haspopup="dialog" aria-expanded={query !== null}>
      <MapPin size={16} aria-hidden="true" />
      <span>{selected}</span>
      <ChevronDown size={16} aria-hidden="true" />
    </button>
    {query !== null && <Dialog title="Select location" onClose={() => setQuery(null)} initialFocus={searchInput}>
      <div className="home-location-picker">
        <label htmlFor="home-location-search">Search locations</label>
        <input ref={searchInput} id="home-location-search" type="search" placeholder="City, town or district"
          value={query} onChange={event => setQuery(event.target.value)} />
        <p role="status">{places.length === 0 ? "No matching locations." : `${places.length} locations · A–Z`}</p>
        <ul className="home-location-results" aria-label="Locations">
          {places.map(area => <li key={area}>
            <button type="button" onClick={() => selectArea(area)} aria-current={area === selected ? "true" : undefined}>
              <span><strong>{area}</strong>{" "}<small>{homeAreas[area].district}</small></span>
              {area === selected && <Check size={18} aria-hidden="true" />}
            </button>
          </li>)}
        </ul>
      </div>
    </Dialog>}
  </header>;
}

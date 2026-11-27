import { Bell, Check, Search, Menu, MapPin, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Link, useSearchParams } from "react-router";
import { homeAreas, searchHomeAreas, type HomeArea } from "../../pages/citizen/homeAreas";
import { forecastAreaRevision, saveForecastArea, useSelectedForecastArea } from "../../pages/citizen/selectedForecastArea";
import { locateForecastTown } from '../../pages/citizen/locateForecastTown';
import { Dialog } from "../ui";

export function HomeHeader({ onMenu, expanded, menuRef, alertsTo, unread = 0 }: {
  alertsTo?: string; unread?: number;
  onMenu(): void; expanded: boolean; menuRef: RefObject<HTMLButtonElement | null>;
}) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = useSelectedForecastArea();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const locationRequest = useRef<AbortController | null>(null);
  useEffect(() => () => locationRequest.current?.abort(), []);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    function onScroll() {
      const offset = window.scrollY;
      setCompact(previous => previous ? offset > 12 : offset > 96);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive:true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const places = query === null ? [] : searchHomeAreas(query);

  function selectArea(area: HomeArea) {
    locationRequest.current?.abort(); setLocating(false);
    setLocationMessage('');
    saveForecastArea(area);
    const next = new URLSearchParams(params);
    next.set("area", area);
    setParams(next, { replace: true });
    setQuery(null);
  }
  function closePicker() { locationRequest.current?.abort(); setLocating(false); setQuery(null); }
  async function locateCurrentTown() {
    locationRequest.current?.abort();
    const controller = new AbortController(); locationRequest.current = controller;
    const revision = forecastAreaRevision();
    setLocating(true); setLocationMessage('');
    try {
      const result = await locateForecastTown(controller.signal);
      if (controller.signal.aborted || revision !== forecastAreaRevision()) return;
      selectArea(result.area);
      setLocationMessage(`Selected ${result.area}. Home, map and forecasts use this town. Enabled weather notifications sync when connected.`);
    } catch (error) {
      if (!controller.signal.aborted) setLocationMessage(error instanceof Error ? error.message : 'Could not match your location. Choose a town manually.');
    } finally { if (locationRequest.current === controller) setLocating(false); }
  }

  return <header className="rf-user-header home-search-header" data-compact={compact}>
    <div className="home-toolbar">
      <button type="button" className="rf-icon" onClick={onMenu} ref={menuRef} aria-label="Open menu" aria-expanded={expanded} aria-haspopup="dialog"><Menu size={22} aria-hidden="true" /></button>
      <button type="button" className="home-town-button" data-guide="location" onClick={() => setQuery("")}
        aria-label={`Select location. Current location ${selected}`} aria-haspopup="dialog" aria-expanded={query !== null}>
        <MapPin size={17} aria-hidden="true" /><span>{selected}</span><ChevronDown size={15} aria-hidden="true" />
      </button>
      <Link data-guide="alerts" className="rf-icon home-alerts-link" to={alertsTo ?? "/alerts"} aria-label={unread ? `Alerts, ${unread} unread updates` : "Alerts"}><Bell size={21} aria-hidden="true" />{unread > 0 && <span className="rf-nav-badge" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}</Link>
    </div>
    <div className="home-search-slot" inert={compact}><div>
      <button type="button" className="home-search-pill" onClick={() => setQuery("")} aria-haspopup="dialog"><span>Search location</span><Search size={18} aria-hidden="true" /></button>
    </div></div>
    {query !== null && <Dialog title="Select location" onClose={closePicker} initialFocus={searchInput}>
      <div className="home-location-picker">
        <button type="button" className="nearby-view-all" onClick={() => void locateCurrentTown()} disabled={locating}>{locating ? 'Finding your town…' : 'Use current location'}</button>
        <p className="home-observation-note">Uses your location once to match a supported town. You can choose a town manually instead.</p>
        {locationMessage && <p role="status">{locationMessage}</p>}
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
    {query === null && locationMessage && <p className="home-location-message" role="status">{locationMessage}</p>}
  </header>;
}

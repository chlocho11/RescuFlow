// UI component for Home Header.
import { Check, Search, Menu, MapPin, LocateFixed, Star } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useSearchParams } from "react-router";
import { AlertsLink } from "./AlertsLink";
import {
  homeAreas,
  searchHomeAreas,
  type HomeArea,
} from "../../pages/citizen/homeAreas";
import {
  forecastAreaRevision,
  saveForecastArea,
  useSelectedForecastArea,
} from "../../pages/citizen/selectedForecastArea";
import { locateForecastTown } from "../../pages/citizen/locateForecastTown";
import {
  readFavouriteTowns,
  toggleFavouriteTown,
} from "../../pages/common/favouriteTowns";
import { FavouritePlacesDialog } from "./FavouritePlacesDialog";
import { favouritePlacesParam } from "./FavouritePlacesButton";

// Handles Home Header for this feature.
export function HomeHeader({
  onMenu,
  expanded,
  menuRef,
  alertsTo,
  uid,
  unread = 0,
}: {
  alertsTo?: string;
  uid?: string;
  unread?: number;
  onMenu(): void;
  expanded: boolean;
  menuRef: RefObject<HTMLButtonElement | null>;
}) {
  const [params, setParams] = useSearchParams();
  const [saved, setSaved] = useState<{ uid: string; towns: HomeArea[] }>();
  const favourites =
    saved && saved.uid === uid ? saved.towns : readFavouriteTowns(uid);
  const favouritesOpen = params.has(favouritePlacesParam);
  const [query, setQuery] = useState<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const selected = useSelectedForecastArea();
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const locationRequest = useRef<AbortController | null>(null);
  useEffect(() => () => locationRequest.current?.abort(), []);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    // Handles on Scroll for this feature.
    function onScroll() {
      const offset = window.scrollY;
      setCompact((previous) => (previous ? offset > 12 : offset > 96));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const places = query?.trim() && !compact ? searchHomeAreas(query) : [];

  // Handles select Area for this feature.

  function selectArea(area: HomeArea) {
    locationRequest.current?.abort();
    setLocating(false);
    setLocationMessage("");
    saveForecastArea(area);
    const next = new URLSearchParams(params);
    next.set("area", area);
    setParams(next, { replace: true });
    setQuery(null);
  }
  // Handles locate Current Town for this feature.
  async function locateCurrentTown() {
    locationRequest.current?.abort();
    const controller = new AbortController();
    locationRequest.current = controller;
    const revision = forecastAreaRevision();
    setLocating(true);
    setLocationMessage("");
    try {
      const result = await locateForecastTown(controller.signal);
      if (controller.signal.aborted || revision !== forecastAreaRevision())
        return;
      selectArea(result.area);
      setLocationMessage(
        `Selected ${result.area}. Home, map and forecasts use this town. Enabled weather notifications sync when connected.`,
      );
    } catch (error) {
      if (!controller.signal.aborted)
        setLocationMessage(
          error instanceof Error
            ? error.message
            : "Could not match your location. Choose a town manually.",
        );
    } finally {
      if (locationRequest.current === controller) setLocating(false);
    }
  }

  return (
    <header
      className="rf-user-header home-search-header"
      data-compact={compact}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setQuery(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && query !== null) {
          setQuery(null);
          searchInput.current?.focus();
        }
      }}
    >
      <div className="home-toolbar">
        <button
          type="button"
          className="rf-icon"
          onClick={onMenu}
          ref={menuRef}
          aria-label="Open menu"
          aria-expanded={expanded}
          aria-haspopup="dialog"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
        <span className="home-town-button">
          <MapPin size={17} aria-hidden="true" />
          <span>{selected}</span>
        </span>
        <AlertsLink
          className="home-alerts-link"
          to={alertsTo ?? "/alerts"}
          unread={unread}
        />
      </div>
      <div className="home-search-slot" inert={compact}>
        <div>
          <div className="home-search-row" data-guide="location">
            <label className="home-search-pill">
              <input
                ref={searchInput}
                type="search"
                aria-label="Search locations"
                placeholder="Search location"
                value={query ?? ""}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setLocationMessage("");
                }}
              />
              <Search size={18} aria-hidden="true" />
            </label>
            <button
              className="home-locate-button"
              type="button"
              aria-label="Use current location"
              disabled={locating}
              onClick={() => {
                setQuery(null);
                void locateCurrentTown();
              }}
            >
              <LocateFixed size={21} aria-hidden="true" />
            </button>
          </div>
          {!!favourites.length && (
            <ul className="home-favourite-towns" aria-label="Favourite places">
              {favourites.map((town) => (
                <li key={town}>
                  <button
                    type="button"
                    aria-pressed={selected === town}
                    onClick={() => selectArea(town)}
                  >
                    <Star size={15} fill="currentColor" aria-hidden="true" />
                    {town}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {places.length > 0 && (
        <ul className="home-inline-results" aria-label="Matching locations">
          {places.map((area) => (
            <li key={area}>
              <button
                type="button"
                onClick={() => {
                  selectArea(area);
                  searchInput.current?.focus();
                }}
              >
                <MapPin size={18} aria-hidden="true" />
                <span>
                  <strong>{area}</strong> &middot; {homeAreas[area].district}
                </span>
                {area === selected && <Check size={16} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      {(locating || locationMessage) && (
        <p className="home-location-message" role="status">
          {locating ? "Finding your town..." : locationMessage}
        </p>
      )}
      {favouritesOpen && (
        <FavouritePlacesDialog
          key={uid ?? "guest"}
          saved={favourites}
          signedIn={!!uid}
          onToggle={(town) => {
            if (uid) setSaved({ uid, towns: toggleFavouriteTown(uid, town) });
          }}
          onClose={() =>
            setParams(
              (previous) => {
                const next = new URLSearchParams(previous);
                next.delete(favouritePlacesParam);
                return next;
              },
              { replace: true, preventScrollReset: true },
            )
          }
        />
      )}
    </header>
  );
}

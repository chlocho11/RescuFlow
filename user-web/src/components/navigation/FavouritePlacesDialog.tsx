// UI component for Favourite Places Dialog.
import { MapPin, Search, Star } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { Dialog } from "../ui";
import { accessQuery } from "../../pages/auth/accessFlow";
import {
  homeAreas,
  searchHomeAreas,
  type HomeArea,
} from "../../pages/citizen/homeAreas";

// Handles Favourite Places Dialog for this feature.
export function FavouritePlacesDialog({
  saved,
  signedIn,
  onToggle,
  onClose,
}: {
  saved: HomeArea[];
  signedIn: boolean;
  onToggle(area: HomeArea): void;
  onClose(): void;
}) {
  const search = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const results = query.trim()
    ? searchHomeAreas(query)
    : (Object.keys(homeAreas) as HomeArea[]);

  return (
    <div className="home-favourites-dialog-host">
      <Dialog title="Favourite places" onClose={onClose} initialFocus={search}>
        <label className="home-favourites-search" htmlFor={searchId}>
          <Search size={18} aria-hidden="true" />
          <input
            id={searchId}
            ref={search}
            type="search"
            aria-label="Search favourite locations"
            placeholder="Search location"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {!signedIn && (
          <p className="home-favourites-signin">
            <Link to={`/access${accessQuery("/")}`}>
              Sign in to save favourite places
            </Link>
          </p>
        )}
        {results.length ? (
          <ul className="home-favourites-results" aria-label="Available towns">
            {results.map((area) => {
              const starred = saved.includes(area);
              return (
                <li key={area}>
                  <MapPin size={18} aria-hidden="true" />
                  <span>
                    <strong>{area}</strong>
                    <small>{homeAreas[area].district}</small>
                  </span>
                  {signedIn && (
                    <button
                      type="button"
                      aria-label={`Favourite ${area}`}
                      aria-pressed={starred}
                      onClick={() => {
                        try {
                          onToggle(area);
                          setMessage(
                            starred
                              ? `${area} removed from favourites.`
                              : `${area} added to favourites.`,
                          );
                        } catch {
                          setMessage(
                            "Couldn’t save favourite places on this device.",
                          );
                        }
                      }}
                    >
                      <Star
                        size={22}
                        fill={starred ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="home-favourites-empty">No matching locations.</p>
        )}
        <p className="ios-visually-hidden" role="status">
          {message}
        </p>
      </Dialog>
    </div>
  );
}

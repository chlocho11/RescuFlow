// UI component for Town Preferences.
import { useState } from "react";
import { homeAreas, type HomeArea } from "../citizen/homeAreas";
import {
  saveForecastArea,
  useSelectedForecastArea,
} from "../citizen/selectedForecastArea";
import { readFavouriteTowns, toggleFavouriteTown } from "./favouriteTowns";
import "./TownPreferences.css";

// Handles Town Preferences for this feature.
export function TownPreferences({ uid }: { uid?: string }) {
  const town = useSelectedForecastArea();
  return (
    <section
      className="town-preferences"
      id="town-preferences"
      aria-labelledby="town-title"
      tabIndex={-1}
    >
      <h2 id="town-title">Town preferences</h2>
      <label htmlFor="settings-town">Default forecast town</label>
      <select
        id="settings-town"
        value={town}
        onChange={(event) => saveForecastArea(event.target.value as HomeArea)}
      >
        {Object.keys(homeAreas).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      {uid && <FavouritePlaces uid={uid} key={uid} town={town} />}
    </section>
  );
}

// Handles Favourite Places for this feature.

function FavouritePlaces({ uid, town }: { uid: string; town: HomeArea }) {
  const [places, setPlaces] = useState(() => readFavouriteTowns(uid));
  const [message, setMessage] = useState("");
  // Handles toggle for this feature.
  function toggle(place: HomeArea) {
    try {
      const next = toggleFavouriteTown(uid, place);
      setPlaces(next);
      setMessage(
        next.includes(place) ? `${place} saved.` : `${place} removed.`,
      );
    } catch {
      setMessage("Your favourite places could not be saved on this device.");
    }
  }
  return (
    <>
      <h3>Favourite places on this device</h3>
      {!places.includes(town) && (
        <button type="button" onClick={() => toggle(town)}>
          Add {town}
        </button>
      )}
      {places.map((place) => (
        <div className="town-preference-row" key={place}>
          <span>{place}</span>
          <button
            type="button"
            aria-label={`Remove ${place}`}
            onClick={() => toggle(place)}
          >
            Remove
          </button>
        </div>
      ))}
      {message && <p role="status">{message}</p>}
    </>
  );
}

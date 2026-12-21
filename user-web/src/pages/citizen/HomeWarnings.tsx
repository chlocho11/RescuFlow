// UI component for Home Warnings.
import {
  CircleAlert,
  CloudLightning,
  CloudRain,
  MapPin,
  RefreshCw,
  Star,
} from "lucide-react";
import type { HomeArea } from "./homeAreas";
import type { OfficialWarningFeed } from "./officialWeatherWarnings";
import { notificationTime } from "./notificationData";
import "./HomeWarnings.css";

type TownFeed = { town: HomeArea; feed: OfficialWarningFeed | null };
type Props = {
  area: HomeArea;
  currentFeed: OfficialWarningFeed | null;
  favourites: TownFeed[];
  onRetry(): void;
};

// Handles Town Warnings for this feature.

function TownWarnings({ town, feed }: TownFeed) {
  const entries = feed?.status === "ready" ? feed.entries : [];
  const status = !feed
    ? "Checking official warnings…"
    : feed.status === "stale"
      ? "Warning data is out of date."
      : feed.status === "unavailable"
        ? "Official warnings are unavailable."
        : "No active official warnings.";
  return (
    <div className="home-warning-town">
      <h4>{town}</h4>
      {entries.length ? (
        <ul>
          {entries.map((warning) => (
            <li key={warning.id}>
              <span className="warning-symbol" aria-hidden="true">
                {/thunder|lightning/i.test(warning.title) ? (
                  <CloudLightning size={22} />
                ) : (
                  <CloudRain size={22} />
                )}
              </span>
              <div className="warning-summary">
                <strong>{warning.title}</strong>
                <div className="warning-meta">
                  <span className="warning-badge">Warning</span>
                  <small>
                    Valid until{" "}
                    <time dateTime={warning.validTo}>
                      {notificationTime(warning.validTo)}
                    </time>
                  </small>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>{status}</p>
      )}
    </div>
  );
}

// Handles Home Warnings for this feature.
export function HomeWarnings({
  area,
  currentFeed,
  favourites,
  onRetry,
}: Props) {
  return (
    <section className="home-warning-groups" aria-label="Warnings">
      <header>
        <div className="home-warning-heading">
          <h2>
            <CircleAlert size={19} aria-hidden="true" /> Weather warnings
          </h2>
          <button
            className="home-warning-refresh"
            type="button"
            aria-label="Refresh weather warnings"
            aria-busy={!!currentFeed?.refreshing}
            disabled={currentFeed?.refreshing}
            onClick={onRetry}
          >
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      <section aria-label="Current location warnings">
        <h3>
          <MapPin size={18} aria-hidden="true" />
          Current location
        </h3>
        <TownWarnings town={area} feed={currentFeed} />
      </section>
      <section aria-label="Favourite location warnings">
        <h3>
          <Star size={18} aria-hidden="true" />
          Favourite locations
        </h3>
        {favourites.length ? (
          favourites.map((item) => <TownWarnings key={item.town} {...item} />)
        ) : (
          <p>No favourite locations saved.</p>
        )}
      </section>
      <footer>
        <small>
          MET Malaysia
          {currentFeed?.fetchedAt && (
            <> · Checked {notificationTime(currentFeed.fetchedAt)}</>
          )}
        </small>
      </footer>
      {currentFeed?.refreshError && (
        <p role="status">{currentFeed.refreshError}</p>
      )}
    </section>
  );
}

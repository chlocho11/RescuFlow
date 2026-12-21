// UI component for Flood Home.
import { FloodRiskCard } from "../../features/flood-risk/FloodRiskCard";
import {
  ChevronRight,
  CloudRain,
  Info,
  TriangleAlert,
  Waves,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { mapDestination, navigationOrigin } from "../../app/navigation";
import { HomeWarnings } from "../citizen/HomeWarnings";
import { useHomeWarningFeeds } from "../citizen/useHomeWarningFeeds";
import { useSession } from "../../app/context";
import { homeAreas, homeDataSource } from "../citizen/homeData";
import { useSelectedForecastArea } from "../citizen/selectedForecastArea";
import { useHomeRequest } from "../citizen/useHomeRequest";
import type { HomeDataSource, HomeSnapshot } from "../citizen/homeData";
import { useLocationForecast } from "../citizen/useLocationForecast";
import { isMalaysianDaylight } from "../citizen/weatherScenes/daylight";
import {
  currentScene,
  WeatherBackdrop,
} from "../citizen/weatherScenes/WeatherBackdrop";
import { LocationForecastPanel } from "../citizen/LocationForecast";
import { useTownObservations } from "../citizen/NearbyTownReadings";
import { weatherWarningConditions } from "../citizen/weatherWarningSummary";
import { UpdatedAt } from "../../components/data/UpdatedAt";
import { FavouritePlacesButton } from "../../components/navigation/FavouritePlacesButton";
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { QuickAccess } from "../../components/navigation/QuickAccess";
import { PpsHomeCard } from "../../features/pps/PpsHomeCard";
import { PullToRefresh } from "../../components/data/PullToRefresh";
import {
  monitoringRefreshSnapshot,
  refreshMonitoring,
} from "../../components/data/monitoringRefresh";
import { monitoringRefreshAvailable } from "../../components/data/monitoringRefresh";

const timeFormat = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});
// Handles Source Time for this feature.
function SourceTime({ value }: { value: string | null }) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? (
    <>Time unavailable</>
  ) : (
    <time dateTime={value}>{timeFormat.format(date)} MYT</time>
  );
}
type LoadState =
  | { key: string; status: "ready"; data: HomeSnapshot }
  | { key: string; status: "error" };

// Handles Flood Home for this feature.
export function FloodHome({
  dataSource = homeDataSource,
  variant = "citizen",
  controls,
  primaryShortcut,
  beforeForecast,
  showLocationForecast = false,
}: {
  dataSource?: HomeDataSource;
  variant?: "citizen" | "volunteer";
  controls?: ReactNode;
  primaryShortcut?: ReactNode;
  beforeForecast?: ReactNode;
  showLocationForecast?: boolean;
}) {
  const location = useLocation();
  const volunteer = variant === "volunteer";
  // Handles awareness Path for this feature.
  function awarenessPath(path: string) {
    return volunteer &&
      /^\/(map|alerts|alarm|preparedness)(?:\/|\?|$)/.test(path)
      ? `/volunteer${path}`
      : path;
  }
  const { session } = useSession();
  const area = useSelectedForecastArea();
  const forecast = useLocationForecast(area, showLocationForecast);
  const observed = useTownObservations(area, showLocationForecast);
  const current = forecast.data?.current;
  const now = Date.now();
  const daylight = isMalaysianDaylight(now, homeAreas[area]);
  const scene = currentScene(forecast.failed ? null : current, now, daylight);
  const uid =
    volunteer || session?.role === "volunteer" ? null : session?.uid || null;
  const ownedRequestEnabled =
    !volunteer &&
    dataSource === homeDataSource &&
    !!import.meta.env.VITE_SUPABASE_URL?.trim();
  const ownedRequest = useHomeRequest(
    ownedRequestEnabled ? (uid ?? undefined) : undefined,
  );
  const key = JSON.stringify([area, uid]);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<LoadState | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void dataSource
      .load({ area, uid, signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setLoaded({ key, status: "ready", data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key, status: "error" });
      });
    return () => controller.abort();
  }, [area, uid, key, attempt, dataSource]);
  // Never show the previous area's or previous account's data while loading.
  const result = loaded?.key === key ? loaded : null;
  const awareness = result?.status === "ready" ? result.data.awareness : null;
  const advisory =
    awareness && awareness.status !== "unavailable" ? awareness.advisory : null;
  const rainfall =
    awareness && awareness.status !== "unavailable" ? awareness.rainfall : null;
  const request = ownedRequestEnabled
    ? ownedRequest
    : uid && result?.status === "ready"
      ? result.data.request
      : null;
  const activeRequest =
    request?.status === "ready" &&
    !["Completed", "Rejected", "Cancelled"].includes(request.label);
  const content = result?.status === "ready" ? result.data.content : undefined;
  const warnings = content?.weatherWarnings;
  const liveWarnings = dataSource === homeDataSource && showLocationForecast;
  const official = useHomeWarningFeeds(area, session?.uid, liveWarnings);
  const warning =
    official.feed?.status === "ready" ? official.feed.entries[0] : undefined;
  const summary = !liveWarnings
    ? warnings?.status === "ready"
      ? (warnings.entries[0]?.title ?? "No active official warnings")
      : (advisory?.title ??
        (result
          ? "Official warnings unavailable"
          : "Checking official warnings…"))
    : (warning?.title ??
      (!official.feed
        ? "Checking official warnings…"
        : official.feed.status === "ready"
          ? "No active official warnings"
          : official.feed.status === "stale"
            ? "Warning data is out of date"
            : "Official warnings unavailable"));
  return (
    <PullToRefresh
      className="home-page"
      enabled={monitoringRefreshAvailable()}
      onRefresh={async () => {
        await refreshMonitoring();
        setAttempt((value) => value + 1);
        forecast.retry?.();
        official.retry();
        return monitoringRefreshSnapshot().message;
      }}
    >
      <h1 className="home-page-title">Home</h1>
      {controls}
      {showLocationForecast && (
        <section
          className="home-observed-panel"
          data-weather-scene={scene}
          data-daylight={daylight}
          aria-label="Measured flood conditions"
        >
          {scene !== "unknown" && <WeatherBackdrop scene={scene} />}
          {(["rainfall", "river"] as const).map((kind) => {
            const item = observed?.[kind];
            const Icon = kind === "rainfall" ? CloudRain : Waves;
            return (
              <Link
                className="home-measured-reading"
                key={kind}
                state={navigationOrigin(location)}
                to={awarenessPath(
                  mapDestination(
                    area,
                    kind === "rainfall" ? "rainfall" : "station",
                    item?.record.id,
                  ),
                )}
              >
                <div>
                  <h2>
                    <Icon size={18} aria-hidden="true" />
                    {kind === "rainfall" ? "Rainfall" : "Water level"}
                  </h2>
                  <strong className="home-hero-number">
                    {item?.value.replace(
                      / (at station datum|in the last hour)$/,
                      "",
                    ) ?? "—"}
                  </strong>
                  {!item && (
                    <small>{observed ? "Unavailable" : "Checking…"}</small>
                  )}
                  {item && (
                    <span className="citizen-map-sr">
                      {item.record.title} · JPS ·{" "}
                      <SourceTime value={item.observedAt} />
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
          <div className="home-hero-summary">
            <strong>{summary}</strong>
            <small>
              {area} ·{" "}
              {scene === "unknown"
                ? "Weather unconfirmed"
                : scene.replaceAll("-", " ")}
            </small>
            {warning && (
              <small>{weatherWarningConditions(warning.detail)}</small>
            )}
          </div>
        </section>
      )}
      {beforeForecast}

      {!liveWarnings &&
        (warnings ? (
          warnings.status === "ready" && warnings.entries.length > 0 ? (
            <section
              className="home-advisory has-warning"
              aria-labelledby="home-advisory-title"
            >
              <span className="home-advisory-icon">
                <TriangleAlert size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 id="home-advisory-title">
                  Weather warnings for {homeAreas[area].district}
                </h2>
                {warnings.entries.map((warning, index) => (
                  <div key={index}>
                    <h3>{warning.title}</h3>
                    <p>{weatherWarningConditions(warning.detail)}</p>
                    <p>
                      Issued <SourceTime value={warning.issuedAt} /> · Valid
                      until <SourceTime value={warning.validTo} />
                    </p>
                  </div>
                ))}
                <UpdatedAt value={warnings.fetchedAt} />
              </div>
            </section>
          ) : (
            warnings.status !== "ready" && (
              <p className="home-observation-note">
                {warnings.status === "stale"
                  ? "Weather warning feed is out of date."
                  : "Weather warnings are unavailable for this location."}
              </p>
            )
          )
        ) : (
          (!showLocationForecast || advisory || result?.status === "error") && (
            <section
              className={`home-advisory${advisory ? " has-warning" : ""}`}
              aria-labelledby="home-advisory-title"
              aria-busy={!result}
            >
              <span className="home-advisory-icon">
                {advisory ? <TriangleAlert size={21} /> : <Info size={21} />}
              </span>
              <div>
                <h2 id="home-advisory-title">
                  {!result
                    ? "Checking alerts…"
                    : result.status === "error"
                      ? "Alerts could not load"
                      : advisory
                        ? advisory.title
                        : awareness?.status === "unavailable"
                          ? "Current conditions are unavailable"
                          : "No advisory in the latest update"}
                </h2>
                <p>
                  {advisory
                    ? advisory.detail
                    : "Check official guidance and local conditions."}
                </p>
                {advisory ? (
                  <>
                    <UpdatedAt value={advisory.observedAt} />
                    <Link
                      className="home-alert-button"
                      to={awarenessPath(
                        `/alerts/${encodeURIComponent(advisory.alertId)}`,
                      )}
                      state={navigationOrigin(location)}
                    >
                      View alert <ChevronRight size={15} />
                    </Link>
                  </>
                ) : result?.status === "error" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLoaded(null);
                      setAttempt((value) => value + 1);
                    }}
                  >
                    Try again
                  </button>
                ) : null}
              </div>
            </section>
          )
        ))}

      {!showLocationForecast && (
        <>
          <Link
            state={navigationOrigin(location)}
            className="home-river-observation"
            to={awarenessPath(
              mapDestination(
                area,
                "station",
                content?.river?.to?.startsWith("/alerts/")
                  ? content.river.to.split("/").pop()
                  : undefined,
              ),
            )}
          >
            <Waves size={22} />
            <span>
              <strong>River level</strong>
              <small>
                {content?.river?.detail || "No current observation"}
              </small>
            </span>
            <span className="home-river-reading">
              {content?.river && (
                <>
                  <strong>{content.river.value}</strong>
                  <small>{content.river.timeLabel}</small>
                </>
              )}
            </span>
            <ChevronRight size={16} />
          </Link>
          {content?.river && (
            <p className="home-observation-note">
              River level is measured from the station datum, not flood depth.
            </p>
          )}
        </>
      )}
      <FloodRiskCard area={area} enabled={showLocationForecast} />
      {(!volunteer || primaryShortcut) && (
        <QuickAccess
          scope={`${variant}:${session?.uid ? `account:${session.uid}` : "guest"}`}
          actions={[
            {
              id: "sos",
              label: volunteer ? "Active mission" : "SOS",
              content: primaryShortcut || (
                <Link
                  state={navigationOrigin(location)}
                  className="home-shortcut home-shortcut-rescue"
                  to="/sos"
                  aria-label="SOS"
                >
                  <span className="home-shortcut-icon">
                    <QuickAccessIcon name="sos" />
                  </span>
                  <strong>SOS</strong>
                </Link>
              ),
            },
            {
              id: "favourite",
              label: "Favourite places",
              content: <FavouritePlacesButton />,
            },
            {
              id: "preparedness",
              label: "Preparedness",
              content: (
                <Link
                  className="home-shortcut"
                  to={awarenessPath("/preparedness")}
                  state={navigationOrigin(location)}
                >
                  <span className="home-shortcut-icon">
                    <QuickAccessIcon name="preparedness" />
                  </span>
                  <strong>Preparedness</strong>
                </Link>
              ),
            },
            {
              id: "map",
              label: "Map",
              content: (
                <Link
                  className="home-shortcut"
                  to={awarenessPath(mapDestination(area))}
                  state={navigationOrigin(location)}
                >
                  <span className="home-shortcut-icon">
                    <QuickAccessIcon name="map" />
                  </span>
                  <strong>Map</strong>
                </Link>
              ),
            },
            {
              id: "alarm",
              label: "Alarm",
              content: (
                <Link
                  className="home-shortcut home-shortcut-alarm"
                  to={awarenessPath("/alarm")}
                  state={navigationOrigin(location)}
                >
                  <span className="home-shortcut-icon">
                    <QuickAccessIcon name="alarm" />
                  </span>
                  <strong>Alarm</strong>
                </Link>
              ),
            },
            {
              id: "track",
              label: "Track active SOS",
              content: activeRequest && (
                <Link
                  className="home-shortcut"
                  to="/track"
                  state={navigationOrigin(location)}
                >
                  <span className="home-shortcut-icon">
                    <QuickAccessIcon name="checklist" />
                  </span>
                  <strong>Track active SOS</strong>
                </Link>
              ),
            },
          ]}
        />
      )}
      {showLocationForecast ? (
        <LocationForecastPanel area={area} forecast={forecast} />
      ) : (
        <section
          className="home-rainfall-panel"
          aria-labelledby="home-rainfall-title"
          aria-busy={!result}
        >
          <h2 id="home-rainfall-title">Rainfall data &amp; forecast</h2>
          <div className="home-current-rain">
            <CloudRain size={36} aria-hidden="true" />
            <div>
              {rainfall?.alertId ? (
                <Link
                  state={navigationOrigin(location)}
                  className="home-current-reading"
                  to={awarenessPath(
                    mapDestination(area, "rainfall", rainfall.alertId),
                  )}
                >
                  <strong>{rainfall.label}</strong>
                  <ChevronRight size={18} />
                </Link>
              ) : (
                <strong>
                  {rainfall
                    ? rainfall.label
                    : !result
                      ? "Loading…"
                      : "Rainfall unavailable"}
                </strong>
              )}
              {rainfall && <span>{rainfall.detail}</span>}
            </div>
          </div>
          {content?.forecast ? (
            <div className="home-forecast-strip" aria-label="Short forecast">
              {content.forecast.entries.map((entry) => (
                <div key={entry.time}>
                  <span>{entry.time}</span>
                  <CloudRain size={25} aria-hidden="true" />
                  <strong>{entry.condition}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="home-forecast-empty">
              {!result ? "Loading forecast…" : "Forecast unavailable"}
            </p>
          )}
          <div className="home-weather-source">
            {(rainfall || content?.forecast) && (
              <UpdatedAt
                value={
                  rainfall?.observedAt ??
                  rainfall?.fetchedAt ??
                  content?.forecast?.fetchedAt
                }
              />
            )}
            {!rainfall && content?.forecast && <small>Forecast context</small>}
            {/sample|example/i.test(
              rainfall?.source ?? content?.forecast?.source ?? "",
            ) && <small>Example data · Not live</small>}
            {!rainfall && (
              <small>
                {!result
                  ? "Checking local observations"
                  : "No current rainfall measurements"}
              </small>
            )}
          </div>
        </section>
      )}

      {liveWarnings && (
        <HomeWarnings
          area={area}
          currentFeed={official.feed}
          favourites={official.favourites}
          onRetry={official.retry}
        />
      )}
      {!volunteer && showLocationForecast && <PpsHomeCard area={area} />}
    </PullToRefresh>
  );
}

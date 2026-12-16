// UI component for Weather Warning Notice.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import type { HomeArea } from "./homeAreas";
import { useOfficialWeatherWarnings } from "./useOfficialWeatherWarnings";
import { selectedForecastArea } from "./selectedForecastArea";
import { InAppNotice } from "../../components/InAppNotice";

// Handles Weather Warning Notice for this feature.
export function WeatherWarningNotice({
  uid,
  area,
  volunteer = false,
}: {
  uid?: string;
  area: HomeArea;
  volunteer?: boolean;
}) {
  // Weather notices are only loaded for a signed-in user and their selected town.
  const { feed } = useOfficialWeatherWarnings(uid ? area : undefined);
  const location = useLocation();
  const [dismissed, setDismissed] = useState<string[]>([]);

  // Read notices are remembered separately for each account and town.
  const scope = `rescuflow:weather-read:${uid}:${area}`;
  let stored: string[] = [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(scope) || "[]");
    if (Array.isArray(value))
      stored = value.filter((item) => typeof item === "string");
  } catch {
    // Storage can be blocked by the browser, so dismissal still works for this session.
  }

  // A warning stays pending until the user dismisses it or opens the Alerts page.
  const entries = feed?.status === "ready" ? feed.entries : [];
  const pending = entries.filter(
    (item) =>
      !stored.includes(item.id) && !dismissed.includes(`${scope}:${item.id}`),
  );

  // Citizen and Volunteer users open the warning in their own Alerts page.
  const alerts = volunteer ? "/volunteer/alerts" : "/alerts";
  // Handles reading for this feature.
  const reading =
    (location.pathname === alerts ||
      location.pathname.startsWith(alerts + "/")) &&
    selectedForecastArea(new URLSearchParams(location.search).get("area")) ===
      area;

  // Handles acknowledge for this feature.

  function acknowledge() {
    const ids = entries.map((item) => item.id);
    try {
      localStorage.setItem(
        scope,
        JSON.stringify([...new Set([...stored, ...ids])].slice(-100)),
      );
    } catch {
      // The notice can still be dismissed from the screen during this session.
    }
    setDismissed((previous) =>
      [...previous, ...ids.map((id) => `${scope}:${id}`)].slice(-100),
    );
  }

  useEffect(() => {
    if (!reading || !pending.length) return;
    try {
      localStorage.setItem(
        scope,
        JSON.stringify(
          [...new Set([...stored, ...entries.map((item) => item.id)])].slice(
            -100,
          ),
        ),
      );
    } catch {
      // Opening Alerts should not fail just because browser storage is unavailable.
    }
  });
  if (!uid || reading || !pending.length) return null;
  return (
    <InAppNotice
      key={JSON.stringify([scope, pending.map((item) => item.id)])}
      urgent
      label="New official weather warning"
      closeLabel="Dismiss weather notification"
      title={`${pending[0].title} · ${area}`}
      onDismiss={(reason) => {
        if (reason === "close") acknowledge();
        else
          setDismissed((previous) =>
            [
              ...previous,
              ...pending.map((item) => `${scope}:${item.id}`),
            ].slice(-100),
          );
      }}
    >
      <Link
        to={`${alerts}?area=${encodeURIComponent(area)}`}
        onClick={acknowledge}
      >
        View warning{pending.length > 1 ? ` (${pending.length})` : ""}
      </Link>
    </InAppNotice>
  );
}

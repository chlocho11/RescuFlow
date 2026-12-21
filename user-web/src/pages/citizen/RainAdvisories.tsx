// UI component for Rain Advisories.
import { useEffect, useState } from "react";
import type { RainAdvisory } from "../../../../supabase/functions/location-forecast/rainAdvisories";
import type { HomeArea } from "./homeAreas";
import { notificationTime } from "./notificationData";

const timeFormat = new Intl.DateTimeFormat("en-MY", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});

// Handles use Rain Advisories for this feature.
export function useRainAdvisories(area?: HomeArea) {
  const [result, setResult] = useState<{
    area: HomeArea;
    advisories: RainAdvisory[];
  }>();
  useEffect(() => {
    const base = import.meta.env.VITE_SUPABASE_URL;
    if (!base || !area) return;
    const selectedArea = area;
    const url = new URL("/functions/v1/location-forecast", base);
    url.search = new URLSearchParams({
      area,
      view: "rain-advisories",
    }).toString();
    const controller = new AbortController();
    let loading = false;
    // Handles load for this feature.
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const response = await fetch(url, {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        if (!response.ok) throw new Error("Rain advisories unavailable");
        // Handles result for this feature.
        const result = (await response.json()) as {
          advisories: RainAdvisory[];
        };
        if (!controller.signal.aborted)
          setResult({
            area: selectedArea,
            advisories: result.advisories.filter(
              (item) => item.end > Date.now(),
            ),
          });
      } catch {
        if (!controller.signal.aborted)
          setResult({ area: selectedArea, advisories: [] });
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 60_000);
    document.addEventListener("visibilitychange", onVisibility);
    // Handles on Visibility for this feature.
    function onVisibility() {
      if (!document.hidden) void load();
    }
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [area]);
  return result && result.area === area ? result.advisories : [];
}

// Handles Rain Advisories for this feature.
export function RainAdvisories({
  area,
  advisories,
}: {
  area: HomeArea;
  advisories: RainAdvisory[];
}) {
  if (!advisories.length) return null;
  return (
    <ul className="notification-list" aria-label="Rain forecast advisories">
      {advisories.map((item) => (
        <li className="notification-row" key={item.id}>
          <div className="notification-copy">
            <span className="notification-type">Rain forecast</span>
            <h2>High chance of rain in {area}</h2>
            <p>
              Up to {item.probability}% chance of rain ·{" "}
              {timeFormat.format(item.start)}–{timeFormat.format(item.end)} MYT
            </p>
            <time dateTime={new Date(item.issuedAt).toISOString()}>
              {notificationTime(new Date(item.issuedAt).toISOString())}
            </time>
          </div>
        </li>
      ))}
    </ul>
  );
}

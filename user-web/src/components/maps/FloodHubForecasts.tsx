// UI component for Flood Hub Forecasts.
import { useEffect, useState } from "react";
import type { HomeArea } from "../../pages/citizen/homeData";

type Forecast = { gaugeId: string; severity: string; issuedTime: string };
const issuedFormat = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kuala_Lumpur",
});

// Handles Flood Hub Forecasts for this feature.
export function FloodHubForecasts({ area }: { area: HomeArea }) {
  const [forecasts, setForecasts] = useState<Forecast[]>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      setUnavailable(true);
      return;
    }
    const controller = new AbortController();
    void fetch(
      `${url}/functions/v1/flood-hub?area=${encodeURIComponent(area)}`,
      {
        headers: { apikey: key },
        signal: controller.signal,
      },
    )
      .then(async (response) => {
        if (!response.ok) throw new Error("Flood Hub unavailable");
        // Handles data for this feature.
        const data = (await response.json()) as { forecasts: Forecast[] };
        if (!Array.isArray(data.forecasts))
          throw new Error("Invalid Flood Hub response");
        if (!controller.signal.aborted) setForecasts(data.forecasts);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true);
      });
    return () => controller.abort();
  }, [area]);

  return (
    <section aria-label="Google Flood Hub forecasts">
      <h3>Google Flood Hub forecasts</h3>
      {unavailable ? (
        <p>Flood Hub forecasts are temporarily unavailable.</p>
      ) : !forecasts ? (
        <p role="status">Loading Flood Hub forecasts…</p>
      ) : forecasts.length === 0 ? (
        <p>No Flood Hub forecast returned within 50 km of {area}.</p>
      ) : (
        <ul>
          {forecasts.map(({ gaugeId, severity, issuedTime }) => (
            <li key={gaugeId}>
              <strong>{severity.replaceAll("_", " ").toLowerCase()}</strong>
              <div>
                Issued {issuedFormat.format(new Date(issuedTime))} MYT · Gauge{" "}
                {gaugeId}
              </div>
            </li>
          ))}
        </ul>
      )}
      <a href="https://floodhub.google.com/" target="_blank" rel="noreferrer">
        Source · Google Flood Hub
      </a>
    </section>
  );
}

// UI component for Updated At.
import { Info } from "lucide-react";
import "./UpdatedAt.css";

const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const credit =
  "Weather data by Open-Meteo · CC BY 4.0 · Temperatures rounded or visualised";

// Handles Updated At for this feature.
export function UpdatedAt({
  value,
  forecastCredit = false,
}: {
  value?: string | number | null;
  forecastCredit?: boolean;
}) {
  const date =
    value === null || value === undefined || value === ""
      ? null
      : new Date(value);
  const valid = date && Number.isFinite(date.getTime()) ? date : null;
  return (
    <span className="data-updated">
      <span className="data-updated-copy">
        Last updated:{" "}
        {valid ? (
          <time dateTime={valid.toISOString()}>{clock.format(valid)} MYT</time>
        ) : (
          "Unavailable"
        )}
      </span>
      {forecastCredit && (
        <a
          className="data-updated-credit"
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          aria-label={credit}
          title={credit}
        >
          <Info size={16} aria-hidden="true" />
        </a>
      )}
    </span>
  );
}

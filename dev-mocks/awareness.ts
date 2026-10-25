import type { Position } from "./scenario";
import type { HomeArea, HomeSnapshot } from "../user-web/src/pages/citizen/homeData";
export type MapItem = {
  id: string;
  title: string;
  kind:
    | "warning"
    | "forecast"
    | "station"
    | "rainfall"
    | "shelter"
    | "case"
    | "volunteer";
  position: Position;
  summary: string;
  meta: string;
  status: string;
  requestId?: string;
};
export const awareness: MapItem[] = [
  {
    id: "forecast-usj",
    title: "Subang Jaya short forecast",
    kind: "forecast",
    position: { lat: 3.025, lng: 101.61 },
    summary:
      "Heavy rain is expected during the sample 10:00–12:00 period, followed by showers. Forecasts describe expected conditions, not measured rainfall.",
    meta: "Forecast · METMalaysia-style sample · Issued 09:00 MYT · Valid 10:00–13:00 MYT",
    status: "Forecast example",
  },
  {
    id: "warning-usj",
    title: "Heavy rain warning",
    kind: "warning",
    position: { lat: 3.061, lng: 101.593 },
    summary:
      "Continuous rain may affect low-lying areas around Subang Jaya. Prepare essentials and monitor official instructions.",
    meta: "Official warning example · METMalaysia-style sample · Issued 08:45 · Valid until 12:00 MYT",
    status: "Warning",
  },
  {
    id: "station-usj",
    title: "Sample station SJ-01",
    kind: "station",
    position: { lat: 3.072, lng: 101.603 },
    summary:
      "Sungai Damansara basin · River level 4.20 m relative to station datum. Sample station status: Alert. This is not flood depth at a home.",
    meta: "Observation · JPS-style sample · Observed 07:30 MYT · Source delayed",
    status: "Stale",
  },
  {
    id: "rain-usj",
    title: "Sample rainfall station SJ-02",
    kind: "rainfall",
    position: { lat: 3.04, lng: 101.563 },
    summary:
      "32 mm observed rainfall over the preceding hour. Catchment: Subang Jaya sample area.",
    meta: "Observation · JPS-style sample · Period 06:30–07:30 MYT · Source error",
    status: "Stale",
  },
  {
    id: "pps-usj",
    title: "Sample PPS · USJ community hall",
    kind: "shelter",
    position: { lat: 3.041, lng: 101.589 },
    summary:
      "Illustrative shelter location. Sample status: Open. Confirm actual opening and capacity with the relevant authority before travelling.",
    meta: "PPS-style sample · Directory record 14 Oct, 18:00 MYT · Distance unavailable",
    status: "Sample open",
  },
  {
    id: "pps-shah",
    title: "Sample PPS · Shah Alam hall",
    kind: "shelter",
    position: { lat: 3.09, lng: 101.53 },
    summary:
      "Illustrative shelter location. Sample status: Standby. Actual capacity and access are unverified.",
    meta: "PPS-style sample · Directory record 14 Oct, 18:00 MYT · Distance unavailable",
    status: "Standby",
  },
];
export const forecast = [
  { time: "10:00", condition: "Heavy rain" },
  { time: "11:00", condition: "Heavy rain" },
  { time: "12:00", condition: "Rain" },
  { time: "13:00", condition: "Showers" },
];
export const nextStatus = {
  Assigned: "En route",
  "En route": "Assistance in progress",
  "Assistance in progress": "Completed",
} as const;


// Existing public awareness fixtures only. Never add a synthetic account,
// approval or owned rescue request to a Firebase-authenticated user's Home.
export function getHomePreview(area: HomeArea): HomeSnapshot {
  const local = area === "Subang Jaya";
  const warning = awareness.find(item => item.id === "warning-usj")!;
  return {
    awareness: local ? {
      status: "stale",
      advisory: { title: warning.title, detail: warning.summary, alertId: warning.id,
        source: "METMalaysia-style sample", observedAt: null, fetchedAt: null, timeLabel: "Issued 08:45 MYT · Valid until 12:00" },
      rainfall: { label: "32 mm", detail: "Over the preceding hour", source: "JPS-style sample", alertId: "rain-usj",
        observedAt: null, fetchedAt: null, timeLabel: "06:30–07:30 MYT · Source error" },
    } : { status: "unavailable" },
    request: { status: "unavailable" },
    content: {
      sample: true,
      ...(local ? {
        forecast: { entries: forecast, source: "METMalaysia-style sample", timeLabel: "Issued 09:00 MYT" },
        river: { value: "4.20 m", detail: "SJ-01 · Alert", timeLabel: "07:30 MYT · Delayed", to: "/alerts/station-usj" },
      } : {}),
      nearbyWarnings: [
        { title: warning.title, detail: "Subang Jaya and surrounding areas · 08:45 MYT", to: `/alerts/${warning.id}` },
        ...["Shah Alam", "Petaling Jaya", "Klang"].map(title => ({ title, detail: "Area map", to: "/map" })),
      ],
      shelters: awareness.filter(item => item.kind === "shelter").map(item => ({
        title: item.title.replace("Sample PPS · ", ""),
        detail: `${item.status} · Confirm opening before travelling`, to: "/map",
      })),
    },
  };
}

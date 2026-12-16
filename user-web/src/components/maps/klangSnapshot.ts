// Logic and data helpers for klang Snapshot.
import type { CitizenMapSnapshot } from "./citizenMapData";

// Positions are river gauge coordinates from the public data.gov.my catalogue.
const stations = [
  { name: "Kg. Lombong", gaugeId: "0232961WL", lat: 2.977138, lng: 101.560105 },
  {
    name: "Taman Desa Kemuning",
    gaugeId: "3015402",
    lat: 3.021509,
    lng: 101.524216,
  },
  {
    name: "Kg. Perepat, Kapar",
    gaugeId: "0220301WL",
    lat: 3.107821,
    lng: 101.355571,
  },
];
const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const snapshotLabel = "Historical JPS river snapshot · 9 Nov 2026";
const staleAfterMs = 30 * 60 * 1000;
type Observation = {
  gauge_id: string;
  observed_at: string;
  level_m: number | null;
};

// Handles format Observation for this feature.

function formatObservation(observation: Observation, now: number) {
  const observedAt = new Date(observation.observed_at);
  const time = clock.format(observedAt).toUpperCase();
  if (observation.level_m === null) return `Missing at ${time} MYT`;
  const freshness =
    now - observedAt.getTime() >= staleAfterMs ? " (stale)" : "";
  return `${observation.level_m.toFixed(2)} m at ${time} MYT${freshness}`;
}

// Handles load Klang Snapshot for this feature.
export async function loadKlangSnapshot(
  signal: AbortSignal,
): Promise<CitizenMapSnapshot> {
  const key = import.meta.env.VITE_LOCAL_JPS_PUBLISHABLE_KEY?.trim();
  if (!key) throw new Error("Local JPS preview key is missing");
  const query = new URLSearchParams({
    select: "gauge_id,observed_at,level_m",
    order: "observed_at.desc",
  });
  const response = await fetch(
    `http://127.0.0.1:54321/rest/v1/jps_klang_river_observations?${query}`,
    {
      headers: { apikey: key },
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    },
  );
  if (!response.ok) throw new Error("Local JPS snapshot could not load");
  // Handles rows for this feature.
  const rows = (await response.json()) as Observation[];
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some(
      (row) =>
        !Number.isFinite(Date.parse(row?.observed_at)) ||
        (row.level_m !== null && !Number.isFinite(row.level_m)),
    )
  ) {
    throw new Error("Local JPS snapshot is empty or invalid");
  }

  const now = Date.now();
  return {
    status: "ready",
    snapshotLabel,
    officialWarningCheck: {
      description:
        "Check the official JPS Flood Alert page for warnings. This snapshot contains river observations.",
      url: "https://publicinfobanjir.water.gov.my/ramalan/amaran-banjir/?lang=en",
    },
    records: stations.map((station) => {
      const readings = rows.filter((row) => row.gauge_id === station.gaugeId);
      const latest = readings[0];
      const lastAvailable =
        latest?.level_m === null
          ? readings.find((row) => row.level_m !== null)
          : undefined;
      return {
        id: `jps-${station.gaugeId}`,
        kind: "station",
        title: station.name,
        position: { lat: station.lat, lng: station.lng },
        summary: "Cleaned river level at the gauge.",
        meta: snapshotLabel,
        status: "Historical snapshot",
        sample: false,
        fields: [
          {
            label: "Level",
            value: latest
              ? formatObservation(latest, now)
              : "No observation in snapshot",
          },
          ...(lastAvailable
            ? [
                {
                  label: "Last available level",
                  value: formatObservation(lastAvailable, now),
                },
              ]
            : []),
          { label: "River gauge ID", value: station.gaugeId },
          { label: "Source", value: "JPS Public Infobanjir" },
        ],
      };
    }),
  };
}

// Logic and data helpers for rain Forecast Preview.
// Throwaway feasibility preview. Not connected to application navigation or storage.
import { importLibrary } from "@googlemaps/js-api-loader";
import { configureMaps } from "../components/maps/mapsLoader";
import "./rainForecastPreview.css";

type Forecast = {
  latitude: number;
  longitude: number;
  timezone: string;
  hourly: { time: string[]; precipitation: (number | null)[] };
};
type Cell = { lat: number; lng: number; forecast: Forecast };
document.querySelector("#preview")!.innerHTML =
  `<main><header><span>ISOLATED PREVIEW</span><h1>Rain forecast</h1><p>Selangor & Kuala Lumpur · Open-Meteo</p></header><div id="map" aria-label="Rain forecast map"></div><section><div class="heading"><h2 id="time">Loading map…</h2><button id="play" disabled aria-label="Play hourly forecast">▶ Play</button></div><input id="hour" type="range" min="0" max="11" value="0" disabled aria-label="Forecast hour"><div class="ends"><span id="start">—</span><span id="end">—</span></div><p id="reading" aria-live="polite">Click a coloured cell to see its rainfall amount.</p><div class="legend"><span>Hourly rain</span><i style="background:#bae6fd"></i>0.1–1<i style="background:#38bdf8"></i>1–3<i style="background:#2563eb"></i>3–10<i style="background:#7c3aed"></i>10+ mm</div><p id="status" role="status">Waiting for map.</p><p class="note">Model forecast, not observed radar. Transparent = less than 0.1 mm; grey = unavailable. Sampled regional grid (~22 km cells), not street-level detail. Cells also extend beyond state borders.</p><button id="load" disabled>Fetch forecast preview</button><p class="note">Manual fetch only · no schedule or saved data · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo</a></p></section></main>`;
const element = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const status = element("status");
const slider = element<HTMLInputElement>("hour");
const play = element<HTMLButtonElement>("play");
const load = element<HTMLButtonElement>("load");
let map: google.maps.Map;
let cells: Cell[] = [];
let rectangles: google.maps.Rectangle[] = [];
let times: string[] = [];
let selected: Cell | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
// Handles format for this feature.
const format = (time: string) =>
  new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(`${time}+08:00`));
// Handles amount for this feature.
function amount(cell: Cell) {
  const index = cell.forecast.hourly.time.indexOf(times[Number(slider.value)]);
  const value = cell.forecast.hourly.precipitation[index];
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}
// Handles colour for this feature.
function colour(value: number | null) {
  return value === null
    ? "#94a3b8"
    : value < 0.1
      ? "#ffffff"
      : value < 1
        ? "#bae6fd"
        : value < 3
          ? "#38bdf8"
          : value < 10
            ? "#2563eb"
            : "#7c3aed";
}
// Handles render for this feature.
function render() {
  const time = times[Number(slider.value)];
  element("time").textContent = `${format(time)} MYT`;
  rectangles.forEach((rectangle, index) => {
    const value = amount(cells[index]);
    rectangle.setOptions({
      fillColor: colour(value),
      fillOpacity: value !== null && value < 0.1 ? 0 : 0.55,
    });
  });
  const preceding = new Date(new Date(`${time}+08:00`).getTime() - 3600000);
  const start = new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "numeric",
    minute: "2-digit",
  }).format(preceding);
  element("reading").textContent = selected
    ? `${amount(selected) === null ? "Unavailable" : `${amount(selected)!.toFixed(1)} mm`} · hour ${start}–${format(time)} MYT · model cell ${selected.forecast.latitude.toFixed(3)}, ${selected.forecast.longitude.toFixed(3)}`
    : `Rainfall total for the hour ending ${format(time)} MYT. Click a cell for its amount.`;
}
// Handles stop for this feature.
function stop() {
  clearInterval(timer);
  timer = undefined;
  play.textContent = "▶ Play";
}
play.onclick = () => {
  if (timer) {
    stop();
    return;
  }
  play.textContent = "Ⅱ Pause";
  timer = setInterval(() => {
    slider.value = String((Number(slider.value) + 1) % times.length);
    render();
  }, 1000);
};
slider.oninput = () => {
  stop();
  render();
};
load.onclick = async () => {
  stop();
  load.disabled = true;
  play.disabled = true;
  slider.disabled = true;
  rectangles.forEach((rectangle) => rectangle.setMap(null));
  rectangles = [];
  cells = [];
  selected = undefined;
  const fetchedAt = Date.now();
  try {
    // 49 sample points, seven HTTP requests. Each coordinate consumes API allowance.
    for (let row = 0; row < 7; row++) {
      status.textContent = `Fetching forecast row ${row + 1} of 7…`;
      const lat = Number((2.65 + row * 0.2).toFixed(2));
      const points = Array.from({ length: 7 }, (_, column) => ({
        lat,
        lng: Number((100.85 + column * 0.2).toFixed(2)),
      }));
      const params = new URLSearchParams({
        latitude: points.map((p) => p.lat).join(","),
        longitude: points.map((p) => p.lng).join(","),
        hourly: "precipitation",
        models: "ecmwf_ifs",
        timezone: "Asia/Kuala_Lumpur",
        forecast_hours: "14",
        cell_selection: "nearest",
      });
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`,
        { signal: AbortSignal.timeout(30000) },
      );
      if (!response.ok)
        throw new Error(`Open-Meteo returned HTTP ${response.status}`);
      const data: Forecast[] = await response.json();
      if (
        !Array.isArray(data) ||
        data.length !== 7 ||
        data.some(
          (x) =>
            x.timezone !== "Asia/Kuala_Lumpur" ||
            !Array.isArray(x.hourly?.time) ||
            !Array.isArray(x.hourly?.precipitation),
        )
      )
        throw new Error("Unexpected forecast response");
      points.forEach((point, index) =>
        cells.push({ ...point, forecast: data[index] }),
      );
    }
    times = cells[0].forecast.hourly.time
      .filter((time) => new Date(`${time}+08:00`).getTime() > fetchedAt)
      .slice(0, 12);
    if (times.length !== 12)
      throw new Error("Fewer than 12 upcoming hourly periods returned");
    rectangles = cells.map((cell) => {
      const rectangle = new google.maps.Rectangle({
        map,
        bounds: {
          south: cell.lat - 0.1,
          north: cell.lat + 0.1,
          west: cell.lng - 0.1,
          east: cell.lng + 0.1,
        },
        strokeOpacity: 0.12,
        strokeWeight: 1,
        fillOpacity: 0.55,
      });
      rectangle.addListener("click", () => {
        selected = cell;
        render();
      });
      return rectangle;
    });
    slider.max = String(times.length - 1);
    slider.value = "0";
    slider.disabled = false;
    play.disabled = false;
    element("start").textContent = format(times[0]);
    element("end").textContent = format(times.at(-1)!);
    status.textContent = `49 samples · 12 hourly frames · fetched ${new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "numeric", minute: "2-digit" }).format(new Date())} MYT`;
    render();
  } catch (error) {
    cells = [];
    status.textContent = `Forecast unavailable: ${error instanceof Error ? error.message : "request failed"}. No sample rainfall is substituted.`;
  } finally {
    load.disabled = false;
  }
};
// Handles start for this feature.
async function start() {
  try {
    configureMaps();
    const { Map } = await importLibrary("maps");
    map = new Map(element("map"), {
      center: { lat: 3.22, lng: 101.5 },
      zoom: 8,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      gestureHandling: "greedy",
    });
    status.textContent =
      "Map initialised. Fetch once to load real rainfall forecasts.";
    element("time").textContent = "Choose an hourly forecast";
    load.disabled = false;
  } catch {
    status.textContent =
      "Google Maps could not initialise. Check the existing Maps key and website restrictions.";
  }
}
void start();

import "./scenes.css";

// Only bundled, decorative artwork from the supplied weather card file is loaded here.
const artwork = import.meta.glob<string>("./*.html", { eager: true, query: "?raw", import: "default" });

export function stationScene(mm?: number | null, at?: string, now?: number) {
  const age = (now ?? NaN) - Date.parse(at ?? "");
  if (!Number.isFinite(age) || age < 0 || age >= 30 * 60_000 ||
      mm == null || !Number.isFinite(mm) || mm < 0) return "unknown";
  return mm > 0 ? "recent-rain" : "zero-rain";
}

export function WeatherBackdrop({ scene }: { scene: string }) {
  return <div className="home-weather-art" aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: artwork["./" + scene + ".html"] }} />;
}

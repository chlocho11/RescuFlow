// UI component for Weather Backdrop.
import "./scenes.css";

// Only bundled, decorative artwork from the supplied weather card file is loaded here.
const artwork = import.meta.glob<string>("./*.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

// Handles current Scene for this feature.
export function currentScene(
  current:
    | import("../../../../../supabase/functions/location-forecast/provider").CurrentWeather
    | null
    | undefined,
  now: number,
  day: boolean,
) {
  if (!current || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(current.time))
    return "unknown";
  const age = now - Date.parse(current.time + "+08:00");
  const { weather_code: code, rain, showers } = current;
  if (
    !Number.isFinite(age) ||
    age < 0 ||
    age >= 30 * 60_000 ||
    !Number.isFinite(rain) ||
    !Number.isFinite(showers) ||
    rain < 0 ||
    showers < 0
  )
    return "unknown";
  if (rain + showers > 0) {
    if ([95, 96, 99].includes(code)) return "thunderstorm";
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
      return "rainy";
    return "unknown";
  }
  if (code === 0) return day ? "sunny" : "night-clear";
  if (code === 1 || code === 2)
    return day ? "partly-cloudy" : "night-partly-cloudy";
  if (code === 3) return day ? "cloudy" : "night-cloudy";
  if (code === 45 || code === 48) return "hazy";
  return "unknown";
}

// Handles Weather Backdrop for this feature.
export function WeatherBackdrop({ scene }: { scene: string }) {
  const asset = scene === "night-partly-cloudy" ? "night-cloudy" : scene;
  return (
    <div
      className="home-weather-art"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: artwork["./" + asset + ".html"] }}
    />
  );
}

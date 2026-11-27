import "./scenes.css";

// Only bundled, decorative artwork from the supplied weather card file is loaded here.
const artwork = import.meta.glob<string>("./*.html", { eager: true, query: "?raw", import: "default" });

export function forecastScene(code: number, at: string) {
  const hour = (new Date(at).getUTCHours() + 8) % 24;
  const night = hour < 7 || hour >= 19;
  if (code === 0) return night ? "night-clear" : "sunny";
  if (code === 1 || code === 2) return night ? "night-cloudy" : "partly-cloudy";
  if (code === 3) return night ? "night-cloudy" : "cloudy";
  if ([45, 48].includes(code)) return "hazy";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "rainy";
  if ([95, 96, 99].includes(code)) return "thunderstorm";
}

export function WeatherBackdrop({ scene }: { scene: string }) {
  return <div className="home-weather-art" aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: artwork["./" + scene + ".html"] }} />;
}

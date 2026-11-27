import { expect, it } from "vitest";
import { currentScene } from "./WeatherBackdrop";

const current = { time: "2026-11-28T10:00", weather_code: 61, rain: 1, showers: 0, is_day: 1 };
const now = Date.parse(current.time + "+08:00");
it("requires consistent, fresh current conditions", () => {
  expect(currentScene(current, now)).toBe("rainy");
  expect(currentScene({ ...current, rain: 0 }, now)).toBe("unknown");
  expect(currentScene({ ...current, weather_code: 0 }, now)).toBe("unknown");
  expect(currentScene({ ...current, weather_code: 0, rain: 0, is_day: 0 }, now)).toBe("night-clear");
  expect(currentScene({ ...current, weather_code: 2, rain: 0 }, now)).toBe("partly-cloudy");
  expect(currentScene({ ...current, weather_code: 2, rain: 0, is_day: 0 }, now)).toBe("night-partly-cloudy");
  expect(currentScene({ ...current, weather_code: 3, rain: 0, is_day: 0 }, now)).toBe("night-cloudy");
  expect(currentScene(null, now)).toBe("unknown");
  for (const delta of [-1, 1_800_000]) expect(currentScene(current, now + delta)).toBe("unknown");
});

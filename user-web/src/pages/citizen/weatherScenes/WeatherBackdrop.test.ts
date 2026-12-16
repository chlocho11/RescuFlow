// Tests for Weather Backdrop.
import { isMalaysianDaylight } from "./daylight";
import { expect, it } from "vitest";
import { currentScene } from "./WeatherBackdrop";

const current = {
  time: "2026-11-28T10:00",
  weather_code: 61,
  rain: 1,
  showers: 0,
  is_day: 1,
};
const now = Date.parse(current.time + "+08:00");
it("requires consistent, fresh current conditions", () => {
  expect(currentScene(current, now, true)).toBe("rainy");
  expect(currentScene({ ...current, rain: 0 }, now, true)).toBe("unknown");
  expect(currentScene({ ...current, weather_code: 0 }, now, true)).toBe(
    "unknown",
  );
  expect(
    currentScene(
      { ...current, weather_code: 0, rain: 0, is_day: 0 },
      now,
      false,
    ),
  ).toBe("night-clear");
  expect(
    currentScene({ ...current, weather_code: 2, rain: 0 }, now, true),
  ).toBe("partly-cloudy");
  expect(
    currentScene(
      { ...current, weather_code: 2, rain: 0, is_day: 0 },
      now,
      false,
    ),
  ).toBe("night-partly-cloudy");
  expect(
    currentScene(
      { ...current, weather_code: 3, rain: 0, is_day: 0 },
      now,
      false,
    ),
  ).toBe("night-cloudy");
  expect(currentScene(null, now, true)).toBe("unknown");
  for (const delta of [-1, 1_800_000])
    expect(currentScene(current, now + delta, true)).toBe("unknown");
});

it("changes a fresh pre-sunrise Klang observation to daylight as the clock crosses sunrise", () => {
  const point = { lat: 3.0449, lng: 101.4456 };
  const clear = {
    ...current,
    time: "2026-11-28T07:00",
    weather_code: 0,
    rain: 0,
    is_day: 0,
  };
  for (const [clock, expected] of [
    ["07:00", "night-clear"],
    ["07:15", "sunny"],
  ]) {
    const time = Date.parse("2026-11-28T" + clock + "+08:00");
    expect(currentScene(clear, time, isMalaysianDaylight(time, point))).toBe(
      expected,
    );
  }
  expect(isMalaysianDaylight(Date.parse("2026-11-28T20:00+08:00"), point)).toBe(
    false,
  );
});

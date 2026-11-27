import { expect, it } from "vitest";
import { stationScene } from "./WeatherBackdrop";

it("uses only a valid gauge total strictly inside the current observation window", () => {
  const at = "2026-11-28T12:00:00Z";
  const now = Date.parse(at);
  expect(stationScene(0, at, now)).toBe("zero-rain");
  expect(stationScene(0.1, at, now + 1_799_999)).toBe("recent-rain");
  for (const offset of [-1, 1_800_000]) expect(stationScene(2, at, now + offset)).toBe("unknown");
  for (const value of [null, undefined, -1, NaN, Infinity]) expect(stationScene(value, at, now)).toBe("unknown");
  expect(stationScene(1, "invalid", now)).toBe("unknown");
});

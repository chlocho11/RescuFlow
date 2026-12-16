// Tests for weather Warning Summary.
import { expect, it } from "vitest";
import { weatherWarningConditions } from "./weatherWarningSummary";

it("keeps the provider conditions but removes its national area list", () => {
  expect(
    weatherWarningConditions(
      "Thunderstorms, heavy rain and strong winds are expected over the states of Perak • Selangor • Sabah until 6 PM.",
    ),
  ).toBe("Thunderstorms, heavy rain and strong winds");
});
it("does not invent conditions from unfamiliar bulletins", () => {
  expect(weatherWarningConditions("TEST ONLY: Selangor (Klang)")).toBe(
    "See the original MET bulletin for expected conditions.",
  );
});

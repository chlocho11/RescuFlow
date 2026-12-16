// Tests for route Guidance.
import { expect, it } from "vitest";
import { findRouteGuidance, prepareRouteSteps } from "./routeGuidance";

const steps = prepareRouteSteps([
  { encoded: "???gE", instruction: "Head east" },
  { encoded: "?gEgE?", instruction: "Turn left" },
])!;

it("shows the upcoming turn and advances after the device enters the next step", () => {
  expect(findRouteGuidance(steps, { lat: 0, lng: 0.0005 }, 5)).toEqual({
    state: "ready",
    instruction: "Turn left",
    metres: expect.closeTo(55.6, 1),
  });
  expect(
    findRouteGuidance(steps, { lat: 0.0002, lng: 0.001 }, 5),
  ).toMatchObject({
    state: "ready",
    instruction: "Continue to the submitted SOS location",
  });
});

it("withholds turn instructions with weak GPS, off-route fixes or invalid provider geometry", () => {
  expect(findRouteGuidance(steps, { lat: 0, lng: 0.0005 }, 55)).toEqual({
    state: "weak",
  });
  expect(findRouteGuidance(steps, { lat: 0.002, lng: 0.0005 }, 5)).toEqual({
    state: "off_route",
  });
  expect(
    prepareRouteSteps([{ encoded: "?", instruction: "Turn left" }]),
  ).toBeUndefined();
});

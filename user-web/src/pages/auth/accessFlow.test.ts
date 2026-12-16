// Tests for access Flow.
import { expect, it } from "vitest";
import { safeReturnTo } from "./accessFlow";
it("rejects external destinations and privileged routes", () => {
  for (const path of [
    "https://example.com",
    "//example.com",
    "/admin",
    "/sos?email=private",
    "/volunteer/../admin",
  ])
    expect(safeReturnTo(path)).toBe("/sos");
  expect(safeReturnTo("/track")).toBe("/track");
  expect(safeReturnTo("/settings#town-preferences")).toBe(
    "/settings#town-preferences",
  );
  expect(safeReturnTo("/settings#unapproved")).toBe("/sos");
  expect(safeReturnTo("/volunteer/missions")).toBe("/volunteer/missions");
});

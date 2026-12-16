// Tests for navigation.
import { expect, it } from "vitest";
import { pageReturn, mapDestination } from "./navigation";
import { safeReturnTo } from "../pages/auth/accessFlow";
it("keeps safe known origins and rejects external or privileged return links", () => {
  expect(
    pageReturn(
      { returnTo: "/map?category=warning", returnLabel: "Map" },
      "/alerts",
      "Alerts",
    ),
  ).toEqual({ to: "/map?category=warning", label: "Map" });
  for (const returnTo of [
    "//example.com",
    "https://example.com",
    "/admin",
    "/unknown",
    "/volunteer/../admin",
  ])
    expect(pageReturn({ returnTo }, "/alerts", "Alerts").to).toBe("/alerts");
});
it("builds distinct observation and shelter map destinations", () => {
  expect(mapDestination("Shah Alam", "shelter")).toContain("category=shelter");
  expect(mapDestination("Subang Jaya", "rainfall", "rain-usj")).toContain(
    "record=rain-usj",
  );
});
it("preserves known protected deep links through authentication", () => {
  for (const path of [
    "/volunteer/missions/R-1",
    "/volunteer/activity",
    "/volunteer/application-status",
    "/chat/R-1",
  ])
    expect(safeReturnTo(path)).toBe(path);
  expect(safeReturnTo("/admin/operations")).toBe("/sos");
});

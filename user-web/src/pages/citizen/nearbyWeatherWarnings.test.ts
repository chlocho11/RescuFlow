// Tests for nearby Weather Warnings.
import { expect, it } from "vitest";
import { nearbyWeatherWarnings } from "./nearbyWeatherWarnings";
const now = Date.parse("2026-11-21T08:00:00Z");
const warning = {
  title: "THUNDERSTORMS WARNING",
  detail: "TEST ONLY Selangor (Klang, Petaling, Sabak Bernam)",
  issuedAt: "2026-11-21T15:00:00+08:00",
  validFrom: "2026-11-21T15:00:00+08:00",
  validTo: "2026-11-21T18:00:00+08:00",
};
const payload = [
  {
    warnings_fetched_at: new Date(now).toISOString(),
    selangor_warnings: [warning, warning],
  },
];
it("includes PJ near Klang, groups duplicate bulletins by district, excludes distant towns", () => {
  const result = nearbyWeatherWarnings(payload, "Klang", now);
  expect(result.status).toBe("ready");
  expect(result.entries).toHaveLength(2);
  expect(result.entries[0].district).toBe("Klang");
  expect(
    result.entries.find((item) => item.district === "Petaling")?.towns,
  ).toContain("Petaling Jaya");
  expect(result.entries.every((item) => item.distanceKm <= 30)).toBe(true);
  expect(result.entries.some((item) => item.district === "Sabak Bernam")).toBe(
    false,
  );
});
it("excludes stale, expired and failed warning checks", () => {
  expect(
    nearbyWeatherWarnings(payload, "Klang", now + 30 * 60000).entries,
  ).toEqual([]);
  expect(
    nearbyWeatherWarnings(
      [
        {
          ...payload[0],
          selangor_warnings: [
            { ...warning, validTo: new Date(now).toISOString() },
          ],
        },
      ],
      "Klang",
      now,
    ).entries,
  ).toEqual([]);
  expect(nearbyWeatherWarnings(null, "Klang", now).status).toBe("unavailable");
});

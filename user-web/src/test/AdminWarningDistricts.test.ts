import { expect, it } from "vitest";
import { warningDistrictPolygons } from "../../../admin-web/src/features/weather/useWarningDistricts";
import boundaries from "../../../admin-web/src/features/weather/metDistrictBoundaries.json";

const now = Date.parse("2026-11-21T15:00:00+08:00");
const warning = { title: "THUNDERSTORMS WARNING", detail: "Selangor (Petaling and Klang)", issuedAt: "2026-11-21T14:30:00+08:00", validFrom: "2026-11-21T14:00:00+08:00", validTo: "2026-11-21T18:00:00+08:00" };
const cache = (entries: unknown[], time = now) => [{ warnings_fetched_at: new Date(time).toISOString(), selangor_warnings: entries }];

it("shades only districts in current rain warnings", () => {
  const expected = boundaries.features.filter((f) => ["Petaling", "Klang"].includes(f.properties.district)).reduce((sum, f) => sum + f.geometry.coordinates.length, 0);
  expect(warningDistrictPolygons(cache([warning]), now)).toHaveLength(expected);
  expect(warningDistrictPolygons(cache([]), now)).toHaveLength(0);
  expect(warningDistrictPolygons(cache([{ ...warning, title: "Heat Warning" }]), now)).toHaveLength(0);
});

it("does not shade stale, expired, future or unavailable warnings", () => {
  expect(warningDistrictPolygons(cache([warning], now - 31 * 60_000), now)).toHaveLength(0);
  expect(warningDistrictPolygons(cache([{ ...warning, validTo: "2026-11-21T14:59:00+08:00" }]), now)).toHaveLength(0);
  expect(warningDistrictPolygons(cache([{ ...warning, validFrom: "2026-11-21T16:00:00+08:00" }]), now)).toHaveLength(0);
  expect(warningDistrictPolygons(null, now)).toHaveLength(0);
});

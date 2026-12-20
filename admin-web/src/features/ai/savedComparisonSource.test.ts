import { expect, it, vi, beforeEach } from "vitest";
import { savedComparisonSource } from "./savedEvidenceComparison";
import { readPublishedMonitoring } from "../../../../user-web/src/features/monitoring-data/publishedMonitoring";
import { loadJpsRainfall } from "../../../../user-web/src/components/maps/jpsRainfall";
import { loadSelangorWaterLevels } from "../../../../user-web/src/components/maps/selangorWaterLevels";

vi.mock("../../../../user-web/src/features/monitoring-data/publishedMonitoring", () => ({ readPublishedMonitoring: vi.fn() }));
vi.mock("../../../../user-web/src/components/maps/jpsRainfall", () => ({ loadJpsRainfall: vi.fn() }));
vi.mock("../../../../user-web/src/components/maps/selangorWaterLevels", () => ({ loadSelangorWaterLevels: vi.fn() }));
vi.mock("../../../../user-web/src/pages/citizen/officialWeatherWarnings", () => ({ loadOfficialWarningCache: vi.fn().mockResolvedValue(null), selectOfficialWeatherWarnings: vi.fn() }));

beforeEach(() => vi.clearAllMocks());
it("loads readings only after a published snapshot is confirmed", async () => {
  vi.mocked(readPublishedMonitoring).mockResolvedValue({ kind: "water", revision: 1, publishedAt: "2026-12-01T00:00:00Z", payload: {} });
  const snapshot = { status: "ready" as const, records: [] };
  vi.mocked(loadJpsRainfall).mockResolvedValue(snapshot);
  vi.mocked(loadSelangorWaterLevels).mockResolvedValue(snapshot);
  const result = await savedComparisonSource(new AbortController().signal);
  expect(result.rainfall).toBe(snapshot);
  expect(result.water).toBe(snapshot);
  expect(readPublishedMonitoring).toHaveBeenCalledTimes(2);
  expect(loadJpsRainfall).toHaveBeenCalledWith(expect.any(AbortSignal), {});
  expect(loadSelangorWaterLevels).toHaveBeenCalledWith(expect.any(AbortSignal), {});
});
it("does not use bundled readings when publication is missing or fails", async () => {
  vi.mocked(readPublishedMonitoring).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error("offline"));
  const result = await savedComparisonSource(new AbortController().signal);
  expect(result.rainfall).toBeNull();
  expect(result.water).toBeNull();
  expect(loadJpsRainfall).not.toHaveBeenCalled();
  expect(loadSelangorWaterLevels).not.toHaveBeenCalled();
});

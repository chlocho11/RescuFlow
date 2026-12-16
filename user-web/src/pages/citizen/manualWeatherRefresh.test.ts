// Tests for manual Weather Refresh.
import { expect, it, vi, afterEach } from "vitest";
import { selectOfficialWeatherWarnings } from "./officialWeatherWarnings";
import {
  refreshManualWeather,
  manualWeatherSnapshot,
} from "./manualWeatherRefresh";
afterEach(() => vi.unstubAllGlobals());
it("deduplicates manual provider checks, throttles repeats and preserves a validated snapshot after failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([])),
  );
  const first = refreshManualWeather(100000);
  expect(refreshManualWeather(100000)).toBe(first);
  await first;
  expect(fetch).toHaveBeenCalledTimes(1);
  await refreshManualWeather(100001);
  expect(fetch).toHaveBeenCalledTimes(1);
  const saved = manualWeatherSnapshot().payload;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw Error("private diagnostic");
    }),
  );
  await refreshManualWeather(160001);
  expect(manualWeatherSnapshot()).toMatchObject({
    payload: saved,
    error:
      "Latest official weather check failed. Showing the last available update.",
  });
});

it("keeps deduplicated expired manual warnings after a successful empty provider refresh", async () => {
  const now = Date.parse("2026-11-22T08:00:00Z");
  const warning = {
    warning_issue: {
      title_en: "Thunderstorms Warning",
      issued: "2026-11-22T15:00:00",
    },
    text_en: "TEST ONLY Selangor (Klang)",
    valid_from: "2026-11-22T15:00:00",
    valid_to: "2026-11-22T16:01:00",
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([warning, warning])),
  );
  await refreshManualWeather(now);
  expect(
    selectOfficialWeatherWarnings(manualWeatherSnapshot().payload, "Klang", now)
      .entries,
  ).toHaveLength(1);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json([])),
  );
  await refreshManualWeather(now + 61000);
  const feed = selectOfficialWeatherWarnings(
    manualWeatherSnapshot().payload,
    "Klang",
    now + 61000,
  );
  expect(feed.entries).toHaveLength(0);
  expect(feed.previousEntries).toHaveLength(1);
  expect(feed.previousEntries![0].validTo).toBe("2026-11-22T08:01:00.000Z");
  await refreshManualWeather(now + 122000);
  expect(
    selectOfficialWeatherWarnings(
      manualWeatherSnapshot().payload,
      "Klang",
      now + 122000,
    ).previousEntries,
  ).toHaveLength(1);
});

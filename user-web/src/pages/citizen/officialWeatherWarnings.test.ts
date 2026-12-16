// Tests for official Weather Warnings.
import { afterEach, expect, it, vi } from "vitest";
import {
  loadOfficialWeatherWarnings,
  selectOfficialWeatherWarnings,
} from "./officialWeatherWarnings";

const now = Date.parse("2026-11-21T15:00:00+08:00");
const warning = {
  title: "THUNDERSTORMS WARNING",
  detail: "TEST ONLY: Selangor (Petaling and Klang) • W.P. Kuala Lumpur",
  issuedAt: "2026-11-21T14:30:00+08:00",
  validFrom: "2026-11-21T14:00:00+08:00",
  validTo: "2026-11-21T18:00:00+08:00",
  districts: ["Petaling", "Klang", "Kuala Lumpur"],
};
// Handles cache for this feature.
const cache = (entries: unknown[] = [warning], age = 0) => [
  {
    warnings_fetched_at: new Date(now - age).toISOString(),
    selangor_warnings: entries,
  },
];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("matches selected towns to their official district, and KL separately", () => {
  expect(
    selectOfficialWeatherWarnings(cache(), "Subang Jaya", now).entries,
  ).toHaveLength(1);
  expect(
    selectOfficialWeatherWarnings(cache(), "Klang", now).entries,
  ).toHaveLength(1);
  expect(
    selectOfficialWeatherWarnings(cache(), "Kuala Lumpur", now).entries,
  ).toHaveLength(1);
  expect(
    selectOfficialWeatherWarnings(cache(), "Kajang", now).entries,
  ).toHaveLength(0);
});
it("recomputes explicit statewide coverage from fresh older cache rows without guessing ambiguous prose", () => {
  expect(
    selectOfficialWeatherWarnings(
      cache([
        {
          ...warning,
          detail:
            "States of Perak (Muallim) • Selangor • W.P. Kuala Lumpur • Negeri Sembilan (Seremban)",
          districts: [],
        },
      ]),
      "Kajang",
      now,
    ).entries,
  ).toHaveLength(1);
  expect(
    selectOfficialWeatherWarnings(
      cache([
        { ...warning, detail: "Several areas in Selangor.", districts: [] },
      ]),
      "Subang Jaya",
      now,
    ).entries,
  ).toHaveLength(0);
});
it("skips stale, future-cache, expired, not-yet-valid and future-issued warnings", () => {
  expect(
    selectOfficialWeatherWarnings(
      cache([warning], 30 * 60000),
      "Subang Jaya",
      now,
    ),
  ).toMatchObject({ status: "stale", entries: [] });
  expect(
    selectOfficialWeatherWarnings(cache([warning], -1), "Subang Jaya", now),
  ).toMatchObject({ status: "unavailable", entries: [] });
  const invalid = [
    { ...warning, validTo: "2026-11-21T14:59:59+08:00" },
    { ...warning, validFrom: "2026-11-21T16:00:00+08:00" },
    { ...warning, issuedAt: "2026-11-21T15:01:00+08:00" },
  ];
  expect(
    selectOfficialWeatherWarnings(cache(invalid), "Subang Jaya", now).entries,
  ).toHaveLength(0);
});
it("keeps one stable card per warning across duplicates, equivalent UTC times and repeated refreshes", () => {
  const duplicate = {
    ...warning,
    title: " THUNDERSTORMS   WARNING ",
    issuedAt: "2026-11-21T06:30:00Z",
    validFrom: "2026-11-21T06:00:00Z",
    validTo: "2026-11-21T10:00:00Z",
  };
  const first = selectOfficialWeatherWarnings(
    cache([warning, duplicate]),
    "Subang Jaya",
    now,
  );
  const refreshed = selectOfficialWeatherWarnings(
    cache([warning]),
    "Subang Jaya",
    now + 60000,
  );
  expect(first.entries).toHaveLength(1);
  expect(refreshed.entries[0].id).toBe(first.entries[0].id);
  expect(
    selectOfficialWeatherWarnings(
      cache([warning, { ...warning, issuedAt: "2026-11-21T14:45:00+08:00" }]),
      "Subang Jaya",
      now,
    ).entries,
  ).toHaveLength(2);
});
it("distinguishes a verified empty cache from missing or malformed data", () => {
  expect(
    selectOfficialWeatherWarnings(cache([]), "Subang Jaya", now),
  ).toMatchObject({ status: "ready", entries: [] });
  for (const data of [
    [],
    {},
    cache([null]),
    cache([{ ...warning, issuedAt: "2026-02-30T14:30:00+08:00" }]),
  ]) {
    expect(
      selectOfficialWeatherWarnings(data, "Subang Jaya", now),
    ).toMatchObject({ status: "unavailable", entries: [] });
  }
});
it("reads only the existing public Supabase cache, and returns unavailable on failure", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://weather.example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(cache())),
  );
  expect(
    (
      await loadOfficialWeatherWarnings(
        "Subang Jaya",
        new AbortController().signal,
        now,
      )
    ).entries,
  ).toHaveLength(1);
  expect(fetch).toHaveBeenCalledWith(
    expect.stringContaining("/rest/v1/weather_forecasts?"),
    expect.objectContaining({ headers: { apikey: "public-test-key" } }),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 503 })),
  );
  expect(
    await loadOfficialWeatherWarnings(
      "Subang Jaya",
      new AbortController().signal,
      now,
    ),
  ).toMatchObject({ status: "unavailable", entries: [] });
});

it("keeps expired or stale warnings only as previous updates", () => {
  const expired = selectOfficialWeatherWarnings(
    cache([{ ...warning, validTo: "2026-11-21T14:59:59+08:00" }]),
    "Subang Jaya",
    now,
  );
  expect(expired.entries).toHaveLength(0);
  expect(expired.previousEntries).toHaveLength(1);
  const stale = selectOfficialWeatherWarnings(
    cache([warning], 30 * 60000),
    "Subang Jaya",
    now,
  );
  expect(stale.entries).toHaveLength(0);
  expect(stale.previousEntries).toHaveLength(1);
});

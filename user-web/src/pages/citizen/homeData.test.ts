// Tests for home Data.
import { afterEach, expect, it, vi } from "vitest";
import { homeDataSource } from "./homeData";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("shows the last successful Petaling forecast as stale without sample readings", async () => {
  vi.stubEnv("DEV", false);
  vi.setSystemTime(new Date("2026-11-09T01:00:00Z"));
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-key");
  const fetchForecast = vi.fn(async () =>
    Response.json([
      {
        fetched_at: "2026-11-09T00:00:00Z",
        forecast: [{ date: "2026-11-09", condition: "Ribut petir" }],
      },
    ]),
  );
  vi.stubGlobal("fetch", fetchForecast);
  const signal = new AbortController().signal;

  const result = await homeDataSource.load({
    area: "Subang Jaya",
    uid: null,
    signal,
  });

  expect(fetchForecast).toHaveBeenCalledWith(
    expect.stringContaining("district_id=eq.Ds057"),
    expect.objectContaining({ signal: expect.any(AbortSignal) }),
  );
  expect(result.content?.forecast).toMatchObject({
    entries: [{ time: "9 Nov", condition: "Ribut petir" }],
    timeLabel: "Petaling district · Stale",
    fetchedAt: "2026-11-09T00:00:00Z",
  });
  expect(result.content?.river).toBeUndefined();
});

it("shows only warnings that are still active and preserves their source times", async () => {
  vi.setSystemTime(new Date("2026-11-09T01:00:00Z"));
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-key");
  const active = {
    title: "Thunderstorms Warning",
    detail: "Selangor (Petaling)",
    issuedAt: "2026-11-09T08:45:00+08:00",
    validFrom: "2026-11-09T08:45:00+08:00",
    validTo: "2026-11-09T10:00:00+08:00",
  };
  vi.stubGlobal("fetch", async () =>
    Response.json([
      {
        fetched_at: "2026-11-09T00:50:00Z",
        forecast: [],
        warnings_fetched_at: "2026-11-09T00:50:00Z",
        warnings: [active, { ...active, validTo: "2026-11-09T08:59:00+08:00" }],
      },
    ]),
  );
  const result = await homeDataSource.load({
    area: "Subang Jaya",
    uid: null,
    signal: new AbortController().signal,
  });
  expect(result.content?.weatherWarnings).toEqual({
    status: "ready",
    fetchedAt: "2026-11-09T00:50:00Z",
    entries: [active],
  });
});

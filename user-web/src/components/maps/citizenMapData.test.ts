// Tests for citizen Map Data.
import { afterEach, expect, it, vi } from "vitest";
import { citizenMapSource } from "./citizenMapData";
afterEach(() => vi.unstubAllEnvs());
it("returns an unavailable production source instead of silently supplying sample records", async () => {
  vi.stubEnv("DEV", false);
  expect(
    await citizenMapSource.load({ signal: new AbortController().signal }),
  ).toEqual({ records: [], status: "unavailable" });
});
it("keeps development cases public-safe and separate from private identities", async () => {
  vi.stubEnv("DEV", true);
  const snapshot = await citizenMapSource.load({
    signal: new AbortController().signal,
  });
  const cases = snapshot.records.filter((record) => record.kind === "case");
  expect(cases.length).toBeGreaterThan(0);
  for (const item of cases) {
    expect(item.sample).toBe(true);
    expect(item.meta).toContain("Approximate area");
    expect(item).not.toHaveProperty("phone");
    expect(item).not.toHaveProperty("name");
    expect(item).not.toHaveProperty("citizenId");
    expect(item).not.toHaveProperty("detailPath");
  }
});

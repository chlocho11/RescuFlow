import { describe, expect, it } from "vitest";
import {
  rescueLocationIsExpired,
  rescueLocationIsStale,
} from "./locationFreshness";

const now = Date.parse("2026-01-01T12:00:00Z");

function fixFromAge(age: number) {
  return {
    observed_at: new Date(now - age).toISOString(),
  };
}

describe("rescue location freshness", () => {
  it("marks a fix stale at five minutes but keeps newer fixes live", () => {
    expect(rescueLocationIsStale(fixFromAge(5 * 60_000 - 1), now)).toBe(false);
    expect(rescueLocationIsStale(fixFromAge(5 * 60_000), now)).toBe(true);
  });

  it("keeps a fix visible until its one-hour expiry", () => {
    expect(rescueLocationIsExpired(fixFromAge(60 * 60_000 - 1), now)).toBe(
      false,
    );
    expect(rescueLocationIsExpired(fixFromAge(60 * 60_000), now)).toBe(true);
  });
});

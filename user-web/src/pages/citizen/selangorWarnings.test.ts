import { expect, it } from "vitest";
import { selangorWarnings } from "../../../../supabase/functions/weather-refresh/petaling-warnings";

const now = Date.parse("2026-11-10T09:00:00+08:00");
const warning = (text_en: string, valid_to = "2026-11-10T10:00:00") => ({
  warning_issue: { issued: "2026-11-10T08:30:00", title_en: "Thunderstorms Warning" },
  text_en, valid_from: "2026-11-10T08:30:00", valid_to,
});

it("keeps a multi-district warning once, without taking districts from another state", () => {
  const entry = warning("Selangor (Petaling, Klang and Hulu Langat); Negeri Sembilan (Seremban)");
  expect(selangorWarnings([entry, entry], now)).toEqual([
    expect.objectContaining({ districts: ["Petaling", "Klang", "Hulu Langat"], issuedAt: "2026-11-10T08:30:00+08:00" }),
  ]);
});

it("keeps a state mention without guessing district coverage, and omits expired or unrelated warnings", () => {
  expect(selangorWarnings([
    warning("Several areas in Selangor."),
    warning("Johor (Klang)"),
    warning("Selangor (Klang)", "2026-11-10T08:55:00"),
  ], now)).toEqual([expect.objectContaining({ districts: [] })]);
});

it("rejects a truncated feed rather than publishing a partial all-clear", () => {
  expect(() => selangorWarnings(Array(100).fill(warning("Selangor (Petaling)")), now)).toThrow();
});

// Tests for selangor Warnings.
import { expect, it } from "vitest";
import {
  selangorDistricts,
  selangorWarnings,
  warningAreas,
} from "../../../../supabase/functions/weather-refresh/petaling-warnings";

const now = Date.parse("2026-11-10T09:00:00+08:00");
// Handles warning for this feature.
const warning = (text_en: string, valid_to = "2026-11-10T10:00:00") => ({
  warning_issue: {
    issued: "2026-11-10T08:30:00",
    title_en: "Thunderstorms Warning",
  },
  text_en,
  valid_from: "2026-11-10T08:30:00",
  valid_to,
});

it("keeps a multi-district warning once, without taking districts from another state", () => {
  const entry = warning(
    "Selangor (Petaling, Klang and Hulu Langat); Negeri Sembilan (Seremban)",
  );
  expect(selangorWarnings([entry, entry], now)).toEqual([
    expect.objectContaining({
      districts: ["Petaling", "Klang", "Hulu Langat"],
      issuedAt: "2026-11-10T08:30:00+08:00",
    }),
  ]);
});

it("keeps a state mention without guessing district coverage, and omits expired or unrelated warnings", () => {
  expect(
    selangorWarnings(
      [
        warning("Several areas in Selangor."),
        warning("Johor (Klang)"),
        warning("Selangor (Klang)", "2026-11-10T08:55:00"),
      ],
      now,
    ),
  ).toEqual([expect.objectContaining({ districts: [] })]);
});

it("rejects a truncated feed rather than publishing a partial all-clear", () => {
  expect(() =>
    selangorWarnings(Array(100).fill(warning("Selangor (Petaling)")), now),
  ).toThrow();
});

it.each([
  "W.P. Kuala Lumpur",
  "WP Kuala Lumpur",
  "Wilayah Persekutuan Kuala Lumpur",
  "Federal Territory of Kuala Lumpur",
  "Kuala Lumpur",
])("matches explicit Kuala Lumpur territory wording: %s", (area) => {
  expect(selangorWarnings([warning(area)], now)).toEqual([
    expect.objectContaining({ districts: ["Kuala Lumpur"] }),
  ]);
});

it("preserves a combined Selangor/KL warning once and keeps Selangor districts separate", () => {
  const row = warning("Selangor (Petaling and Ulu Langat); W.P. Kuala Lumpur.");
  expect(selangorWarnings([row, row], now)).toEqual([
    expect.objectContaining({
      districts: ["Petaling", "Hulu Langat", "Kuala Lumpur"],
    }),
  ]);
  expect(selangorDistricts).toHaveLength(9);
  expect(selangorDistricts as readonly string[]).not.toContain("Kuala Lumpur");
});

it("recognizes a whole-state entry in the official top-level bullet area list without borrowing neighbouring districts", () => {
  const detail =
    "Thunderstorms, heavy rain and strong winds are expected over the states of Perak (Muallim, Bagan Datuk, Batang Padang and Hilir Perak) • Selangor • W.P. Kuala Lumpur • W.P. Putrajaya • Negeri Sembilan (Seremban) until 6:00 PM.";
  expect(warningAreas(detail)).toEqual([...selangorDistricts, "Kuala Lumpur"]);
  expect(selangorWarnings([warning(detail)], now)).toEqual([
    expect.objectContaining({
      districts: [...selangorDistricts, "Kuala Lumpur"],
    }),
  ]);
  expect(warningAreas("Several areas in Selangor.")).toEqual([]);
  expect(warningAreas("Selangor (Petaling)")).toEqual(["Petaling"]);
  expect(
    warningAreas(
      "Perak (Hilir Perak) • Selangor (Petaling) • W.P. Kuala Lumpur",
    ),
  ).toEqual(["Petaling", "Kuala Lumpur"]);
});

it("does not turn another state, a road reference or a parenthesised false district into a KL territory warning", () => {
  expect(
    selangorWarnings(
      [
        warning("Johor (Kuala Selangor)"),
        warning("Thunderstorms around Jalan Kuala Lumpur in Johor."),
        warning("Selangor (Kuala Lumpur)"),
      ],
      now,
    ),
  ).toEqual([expect.objectContaining({ districts: [] })]);
});

it("rejects calendar rollover and malformed provider timestamps", () => {
  const row = warning("Selangor (Petaling)");
  expect(() =>
    selangorWarnings([{ ...row, valid_from: "2026-02-29T08:30:00" }], now),
  ).toThrow();
  expect(() =>
    selangorWarnings([{ ...row, valid_to: "2026-11-31T10:00:00" }], now),
  ).toThrow();
});

it("skips future-issued warnings but retains a valid future start for consumer-side validity filtering", () => {
  const row = warning("W.P. Kuala Lumpur");
  expect(
    selangorWarnings(
      [
        {
          ...row,
          warning_issue: {
            ...row.warning_issue,
            issued: "2026-11-10T09:01:00",
          },
        },
      ],
      now,
    ),
  ).toEqual([]);
  expect(
    selangorWarnings([{ ...row, valid_from: "2026-11-10T09:30:00" }], now),
  ).toEqual([expect.objectContaining({ districts: ["Kuala Lumpur"] })]);
});

// Tests for Evidence Review.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EvidenceReview, type EvidenceCheck } from "./EvidenceReview";
import { parseEvidenceChecks } from "./assessmentData";

vi.mock("../../../../user-web/src/lib/supabase", () => ({
  supabase: { rpc: vi.fn() },
}));
const NOW = Date.parse("2026-11-30T03:00:00Z");
// Handles iso for this feature.
const iso = (offset: number) => new Date(NOW + offset).toISOString();
const kinds = ["location", "warning", "rainfall", "water_level"] as const;
// Handles check for this feature.
function check(kind: EvidenceCheck["kind"], usable = true): EvidenceCheck {
  return {
    kind,
    status: "supporting",
    detail: `TEST ${kind} finding`,
    sources: [],
    coverage: {
      usable,
      checked_at: iso(-60_000),
      valid_until: iso(60_000),
      reason: "Fresh data at assessment time.",
      sources: usable
        ? [{ name: `TEST ${kind} source`, timestamp: iso(-120_000) }]
        : [],
    },
  };
}
beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("shows submission-time results without treating their later expiry as a new result", () => {
  const rainfall = check("rainfall");
  rainfall.coverage!.checked_at = iso(-120_000);
  rainfall.coverage!.valid_until = iso(-60_000);
  rainfall.coverage!.sources[0].timestamp = iso(-180_000);
  render(<EvidenceReview checks={[rainfall]} simpleReview />);
  expect(screen.getByText("Rainfall recorded")).toBeVisible();
  expect(screen.queryByText("Stale")).toBeNull();
  expect(screen.getAllByText("Data unavailable")).toHaveLength(2);
  expect(screen.queryByText("Reported location")).toBeNull();
});

it("shows a published observation assessed at the instant of submission", () => {
  const rainfall = check("rainfall");
  rainfall.coverage!.valid_until = rainfall.coverage!.checked_at;
  rainfall.coverage!.reason = "Latest published observation selected at SOS submission; see source time.";
  render(<EvidenceReview checks={[rainfall]} simpleReview />);
  expect(screen.getByText("Rainfall recorded")).toBeVisible();
  expect(screen.getAllByText("Data unavailable")).toHaveLength(2);
});

it("labels a checked empty warning feed without presenting it as proof", () => {
  const warning = check("warning");
  warning.status = "insufficient";
  warning.detail = "No active official warning matched Klang at SOS submission.";
  render(<EvidenceReview checks={[warning]} simpleReview />);
  expect(screen.getByText("No matching warning")).toBeVisible();
});

it("marks a recorded danger threshold in the concise view", () => {
  const water = check("water_level");
  water.detail = "3 m measured nearby · danger threshold reached";
  render(<EvidenceReview checks={[water]} simpleReview />);
  expect(screen.getByText("Danger").closest("li")).toHaveAttribute("data-status", "danger");
});

it("counts usable checks and keeps the disclosure in keyboard order", async () => {
  render(
    <EvidenceReview
      checks={kinds.map((kind) => check(kind, kind !== "location"))}
    />,
  );
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "75",
  );
  expect(screen.getByText("3 of 4 checks have usable data")).toBeVisible();
  expect(screen.getByText("TEST rainfall finding")).not.toBeVisible();
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByText("Show details")).toHaveFocus();
  await user.click(screen.getByText("Show details"));
  expect(screen.getByText("TEST rainfall finding")).toBeVisible();
  await user.click(screen.getByText("Sources and dates"));
  expect(screen.getByText(/TEST rainfall source/)).toBeVisible();
});

it("keeps coverage independent of agreement and counts a fresh inconclusive reading", async () => {
  const checks = kinds.map((kind) => check(kind));
  checks[0].status = "discrepancy";
  checks[3].status = "insufficient";
  render(<EvidenceReview checks={checks} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText("Discrepancy to review")).toBeVisible();
  expect(screen.getByText("Inconclusive")).toBeVisible();
});

it("never infers coverage from legacy source text, a pin or a missing result", () => {
  const legacy: EvidenceCheck = {
    kind: "location",
    status: "supporting",
    detail: "Pin saved.",
    sources: ["A pin exists"],
  };
  const { rerender } = render(<EvidenceReview checks={[legacy]} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  rerender(<EvidenceReview />);
  expect(screen.getByText("0 of 4 checks have usable data")).toBeVisible();
});

it("retains backend-marked stale metadata while excluding it from coverage", async () => {
  const stale = check("rainfall");
  stale.coverage!.usable = false;
  stale.coverage!.valid_until = iso(-90_000);
  const parsed = parseEvidenceChecks([stale]);
  expect(parsed[0].coverage).toBeDefined();
  render(<EvidenceReview checks={parsed} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText(/Stale data/)).toBeVisible();
});

it("drops invalid metadata while preserving the finding", () => {
  const missing = check("location");
  missing.coverage!.sources = [];
  const malformed = check("rainfall");
  malformed.coverage!.checked_at = "bad";
  const parsed = parseEvidenceChecks([missing, malformed]);
  expect(parsed).toHaveLength(2);
  expect(parsed.every((item) => item.coverage === undefined)).toBe(true);
  render(<EvidenceReview checks={parsed} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
});

it("does not double count categories or count future source times", () => {
  const future = check("water_level");
  future.coverage!.sources[0].timestamp = iso(300_000);
  render(
    <EvidenceReview checks={[check("warning"), check("warning"), future]} />,
  );
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "25",
  );
});

it("updates the actual result when evidence expires", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  render(<EvidenceReview checks={[check("rainfall")]} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "25",
  );
  await act(async () => {
    vi.advanceTimersByTime(60_001);
  });
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
});

it("keeps repeated source times collapsed after opening the concise findings", async () => {
  render(<EvidenceReview checks={[check("rainfall")]} />);
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText("TEST rainfall finding")).toBeVisible();
  expect(screen.getByText(/TEST rainfall source/)).not.toBeVisible();
  await userEvent.click(screen.getByText("Sources and dates"));
  expect(screen.getByText(/TEST rainfall source/)).toBeVisible();
});

// Tests for Saved Data Comparison.
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { SavedDataComparison } from "./SavedDataComparison";
import type { SavedComparisonData } from "./savedEvidenceComparison";
import type { ReviewReport } from "./MessageReview";
import { homeAreas } from "../../../../user-web/src/pages/citizen/homeAreas";

const report: ReviewReport = {
  description: "TEST",
  people: 1,
  emergency: "",
  waterLevel: "",
  extraHelp: [],
  location: { address: "TEST", confirmed: true, point: homeAreas.Klang },
};
const data: SavedComparisonData = {
  rainfall: null,
  water: null,
  warnings: null,
};
it("shows monitoring sources without an accuracy percentage", async () => {
  render(<SavedDataComparison report={report} source={async () => data} />);
  expect(await screen.findByText(/Nearest supported town:/)).toBeVisible();
  expect(screen.getByRole("heading", { name: "Monitoring context" })).toBeVisible();
  expect(screen.queryByRole("progressbar")).toBeNull();
  await userEvent.click(screen.getByText("Sources"));
  expect(screen.getByText(/Saved confirmed report coordinates/)).toBeVisible();
});
it("shows zero while loading and supports retry after failure", async () => {
  const source = vi
    .fn()
    .mockRejectedValueOnce(new Error("TEST failure"))
    .mockResolvedValue(data);
  render(<SavedDataComparison report={report} source={source} />);
  expect(screen.getByText(/Loading monitoring data/)).toBeVisible();
  await userEvent.click(
    await screen.findByRole("button", { name: "Retry monitoring data" }),
  );
  await screen.findByText(/Nearest supported town:/);
  expect(source).toHaveBeenCalledTimes(2);
});
it("aborts and ignores late results when the report changes or unmounts", async () => {
  let finish: ((value: SavedComparisonData) => void) | undefined;
  const signals: AbortSignal[] = [];
  const source = vi.fn((signal: AbortSignal) => {
    signals.push(signal);
    return new Promise<SavedComparisonData>((resolve) => {
      finish = resolve;
    });
  });
  const view = render(<SavedDataComparison report={report} source={source} />);
  await waitFor(() => expect(signals).toHaveLength(1));
  const oldFinish = finish;
  view.rerender(
    <SavedDataComparison
      report={{ ...report, location: undefined }}
      source={source}
    />,
  );
  expect(signals[0].aborted).toBe(true);
  await act(async () => oldFinish?.(data));
  await waitFor(() => expect(signals).toHaveLength(2));
  expect(screen.getByText(/Loading monitoring data/)).toBeVisible();
  view.unmount();
  expect(signals.at(-1)?.aborted).toBe(true);
});

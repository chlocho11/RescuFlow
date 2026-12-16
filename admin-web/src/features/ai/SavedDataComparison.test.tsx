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
it("shows neutral coverage, keeps times behind one Sources disclosure and exposes keyboard details", async () => {
  render(<SavedDataComparison report={report} source={async () => data} />);
  await waitFor(() =>
    expect(
      screen.getByRole("progressbar", { name: "Evidence coverage" }),
    ).toHaveAttribute("aria-valuenow", "25"),
  );
  expect(screen.queryByText(/test comparison|app data/i)).toBeNull();
  expect(
    screen.getByRole("heading", { name: "Evidence coverage" }),
  ).toBeVisible();
  expect(
    screen.getByText("1 of 4 inputs available for comparison"),
  ).toBeVisible();
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByText("Show details")).toHaveFocus();
  await user.click(screen.getByText("Show details"));
  expect(screen.getByText(/Nearest supported town:/)).toBeVisible();
  expect(screen.getAllByText("Sources")).toHaveLength(1);
  expect(
    screen.getByText(/Saved confirmed report coordinates/),
  ).not.toBeVisible();
  await user.click(screen.getByText("Sources"));
  expect(screen.getByText(/Saved confirmed report coordinates/)).toBeVisible();
});
it("shows zero while loading and supports retry after failure", async () => {
  const source = vi
    .fn()
    .mockRejectedValueOnce(new Error("TEST failure"))
    .mockResolvedValue(data);
  render(<SavedDataComparison report={report} source={source} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await userEvent.click(
    await screen.findByRole("button", { name: "Retry monitoring data" }),
  );
  await waitFor(() =>
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "25",
    ),
  );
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
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  view.unmount();
  expect(signals.at(-1)?.aborted).toBe(true);
});

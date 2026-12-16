// Tests for Admin Weather Warnings.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AdminAlerts } from "../../../admin-web/src/pages/AdminAlerts";
const fake = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("../pages/citizen/officialWeatherWarnings", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadOfficialWarningCache: fake.load,
}));
vi.mock("../pages/citizen/openMeteoForecast", () => ({
  loadLocationForecast: async () => null,
}));
const start = Date.parse("2026-11-22T01:00:00+08:00");
const warning = {
  title: "THUNDERSTORMS WARNING",
  detail: "TEST ONLY Selangor (Petaling) • W.P. Kuala Lumpur",
  issuedAt: "2026-11-22T00:00:00+08:00",
  validFrom: "2026-11-22T00:00:00+08:00",
  validTo: "2026-11-22T03:00:00+08:00",
  districts: ["Petaling", "Kuala Lumpur"],
};
// Handles cache for this feature.
const cache = (fetched = start, entries: object[] = [warning]) => [
  {
    warnings_fetched_at: new Date(fetched).toISOString(),
    selangor_warnings: entries,
  },
];
// Handles tick for this feature.
const tick = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
// Handles visibility for this feature.
function visibility(state: string) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
  fake.load.mockReset().mockResolvedValue(cache());
  visibility("visible");
});
afterEach(() => {
  vi.useRealTimers();
  visibility("visible");
});
it("suppresses warning cards at the exact thirty-minute cache boundary without a new response", async () => {
  fake.load.mockResolvedValue(cache(start - 30 * 60000 + 1));
  render(<AdminAlerts />);
  await tick();
  expect(screen.getByRole("heading", { name: warning.title })).toBeVisible();
  await tick(1);
  expect(screen.queryByRole("heading", { name: warning.title })).toBeNull();
  expect(
    screen.getByText(/last successful warning check is stale/i),
  ).toBeVisible();
});
it("removes expired cards exactly while a refresh is unresolved", async () => {
  fake.load.mockResolvedValue(
    cache(start, [
      { ...warning, validTo: new Date(start + 1000).toISOString() },
    ]),
  );
  render(<AdminAlerts />);
  await tick();
  expect(screen.getByRole("heading", { name: warning.title })).toBeVisible();
  fake.load.mockImplementation(() => new Promise(() => {}));
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  await tick(1000);
  expect(screen.queryByRole("heading", { name: warning.title })).toBeNull();
});
for (const fetched of ["invalid", new Date(start + 1).toISOString()])
  it(`rejects ${fetched} cache timestamps`, async () => {
    fake.load.mockResolvedValue([
      { warnings_fetched_at: fetched, selangor_warnings: [warning] },
    ]);
    render(<AdminAlerts />);
    await tick();
    expect(screen.getByText("Warning feed unavailable.")).toBeVisible();
    expect(screen.queryByRole("heading", { name: warning.title })).toBeNull();
  });
it("supports Kuala Lumpur separately, deduplicates and distinguishes no-match from failure", async () => {
  fake.load.mockResolvedValue(cache(start, [warning, warning]));
  render(<AdminAlerts />);
  await tick();
  fireEvent.change(screen.getByLabelText("Warning district"), {
    target: { value: "Kuala Lumpur" },
  });
  expect(screen.getByLabelText("Forecast town")).toHaveValue("Kuala Lumpur");
  expect(screen.getAllByRole("heading", { name: warning.title })).toHaveLength(
    1,
  );
  fireEvent.change(screen.getByLabelText("Warning district"), {
    target: { value: "Sepang" },
  });
  expect(
    screen.getByText("No active warnings in the latest check."),
  ).toBeVisible();
  fake.load.mockResolvedValue(null);
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  await tick();
  expect(screen.getByText("Warning feed unavailable.")).toBeVisible();
});
it("refreshes each visible minute, pauses hidden, resumes/reconnects and cleans up", async () => {
  const view = render(<AdminAlerts />);
  await tick();
  expect(fake.load).toHaveBeenCalledTimes(1);
  await tick(60000);
  expect(fake.load).toHaveBeenCalledTimes(2);
  await act(async () => {
    visibility("hidden");
  });
  await tick(120000);
  window.dispatchEvent(new Event("online"));
  await tick();
  expect(fake.load).toHaveBeenCalledTimes(2);
  await act(async () => {
    visibility("visible");
  });
  await tick();
  expect(fake.load).toHaveBeenCalledTimes(3);
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  await tick();
  expect(fake.load).toHaveBeenCalledTimes(4);
  view.unmount();
  expect(fake.load.mock.calls[3][0].aborted).toBe(true);
  await tick(60000);
  window.dispatchEvent(new Event("online"));
  expect(fake.load).toHaveBeenCalledTimes(4);
});
it("ignores an obsolete refresh response", async () => {
  let resolve!: (value: unknown) => void;
  fake.load
    .mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    )
    .mockResolvedValue(cache(start, []));
  render(<AdminAlerts />);
  await tick();
  fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
  await tick();
  expect(
    screen.getByText("No active warnings in the latest check."),
  ).toBeVisible();
  await act(async () => {
    resolve(cache());
  });
  expect(screen.queryByRole("heading", { name: warning.title })).toBeNull();
});

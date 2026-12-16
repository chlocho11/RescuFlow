// Tests for use Location Forecast.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadLocationForecast } from "./openMeteoForecast";
import { useLocationForecast } from "./useLocationForecast";

// Pretend the network forecast loader is a fake function for these tests.
vi.mock("./openMeteoForecast", () => ({ loadLocationForecast: vi.fn() }));
const load = vi.mocked(loadLocationForecast);

// Use one fixed starting time so test results stay predictable.
const start = Date.parse("2026-11-22T00:30:00Z");

// Create a simple 24-hour weather forecast for a selected town.
// Handles forecast for this feature.
function forecast(area: "Subang Jaya" | "Kuala Lumpur" = "Subang Jaya") {
  return {
    area,
    fetchedAt: Date.now(),
    stale: false,
    hours: Array.from({ length: 24 }, (_, i) => ({
      at: new Date(start + (i + 0.5) * 3600000).toISOString(),
      temperature: 26,
      code: 61,
      probability: 80,
      rain: 1,
      showers: 0,
    })),
    days: [],
  };
}

// Set the clock and browser state before every test.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
  load.mockReset();
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
});

// Return the real timers after each test.
afterEach(() => {
  vi.useRealTimers();
});

// Wait for React and the hook to finish its pending work.
// Handles flush for this feature.
async function flush() {
  await act(async () => {
    await Promise.resolve();
  });
}

it("refreshes at cached expiry and throttles an unchanged stale endpoint response", async () => {
  // Start with a cached forecast that is almost ready to expire.
  const cached = { ...forecast(), fetchedAt: start - 14 * 60000 };
  load.mockResolvedValue(cached);

  // Load the hook for Subang Jaya.
  const { result } = renderHook(() => useLocationForecast("Subang Jaya"));
  await flush();
  expect(result.current.data?.stale).toBe(false);

  // Move one minute forward and refresh the cached forecast.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000);
  });
  expect(load).toHaveBeenCalledTimes(2);
  expect(result.current.data?.stale).toBe(true);

  // A stale response should retry after the normal waiting period.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(14 * 60000);
  });
  expect(load).toHaveBeenCalledTimes(2);

  // Move one more minute forward and allow another refresh.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000);
  });
  expect(load).toHaveBeenCalledTimes(3);
});

it("refreshes after fifteen minutes and retains stale data with a retry after failure", async () => {
  // Return good data first, then fail, then return good data again.
  load
    .mockResolvedValueOnce(forecast())
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(forecast());

  // Start the hook and let the first forecast load.
  const { result } = renderHook(() => useLocationForecast("Subang Jaya"));
  await flush();
  expect(result.current.data?.stale).toBe(false);

  // After fifteen minutes, make the forecast refresh fail.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(15 * 60000);
  });
  expect(load).toHaveBeenCalledTimes(2);
  expect(result.current.data?.stale).toBe(true);
  expect(result.current.failed).toBe(true);

  // Press retry and check that fresh data clears the failure state.
  act(() => result.current.retry());
  await flush();
  expect(result.current.failed).toBe(false);
});

it("removes elapsed hours using the clock even without a new response", async () => {
  // Load one forecast, but keep later network requests pending.
  load
    .mockResolvedValueOnce(forecast())
    .mockImplementation(() => new Promise(() => {}));
  const { result } = renderHook(() => useLocationForecast("Subang Jaya"));
  await flush();

  // Move the clock forward thirty minutes.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30 * 60000);
  });

  // Old forecast hours should be removed and the data marked stale.
  expect(result.current.data?.hours).toHaveLength(23);
  expect(result.current.data?.stale).toBe(true);
  expect(load).toHaveBeenCalledTimes(2);
});

it("pauses hidden polling and refreshes once when due on resume or reconnect", async () => {
  // Always return a forecast for this test.
  load.mockImplementation(async () => forecast());
  renderHook(() => useLocationForecast("Subang Jaya"));
  await flush();

  // Hide the page and move time forward.
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "hidden",
  });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20 * 60000);
  });

  // There should be no extra network request while the page is hidden.
  expect(load).toHaveBeenCalledTimes(1);

  // Return to the page and also report that the internet is back.
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("online"));
  });
  await flush();

  // The due forecast should refresh once after returning.
  expect(load).toHaveBeenCalledTimes(2);
});

it("aborts obsolete towns and unmounts, ignores late data, and prevents overlapping refreshes", async () => {
  // Keep the old town request open and prepare fresh Kuala Lumpur data.
  let resolveOld!: (value: ReturnType<typeof forecast>) => void;
  load
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOld = resolve;
        }),
    )
    .mockResolvedValueOnce(forecast("Kuala Lumpur"));

  // Start with Subang Jaya, then change to Kuala Lumpur.
  const { result, rerender, unmount } = renderHook(
    ({ area }) => useLocationForecast(area),
    { initialProps: { area: "Subang Jaya" as "Subang Jaya" | "Kuala Lumpur" } },
  );
  const signal = load.mock.calls[0][1];
  await act(async () => {
    await vi.advanceTimersByTimeAsync(16 * 60000);
  });
  expect(load).toHaveBeenCalledTimes(1);

  // Changing town should cancel the request for the old town.
  rerender({ area: "Kuala Lumpur" });
  await flush();
  expect(signal.aborted).toBe(true);

  // Old response data must not replace Kuala Lumpur data.
  await act(async () => {
    resolveOld(forecast());
  });
  expect(result.current.data?.area).toBe("Kuala Lumpur");

  // Leaving the page should cancel the latest town request.
  const latest = load.mock.calls[1][1];
  unmount();
  expect(latest.aborted).toBe(true);
});

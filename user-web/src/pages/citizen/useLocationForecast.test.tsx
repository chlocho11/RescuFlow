import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadLocationForecast } from "./openMeteoForecast";
import { useLocationForecast } from "./useLocationForecast";

vi.mock("./openMeteoForecast", () => ({ loadLocationForecast: vi.fn() }));
const load = vi.mocked(loadLocationForecast);
const start = Date.parse("2026-11-22T00:30:00Z");
function forecast(area: "Subang Jaya" | "Kuala Lumpur" = "Subang Jaya") {
  return { area, fetchedAt: Date.now(), stale: false,
    hours: Array.from({ length: 24 }, (_, i) => ({ at: new Date(start + (i + .5) * 3600000).toISOString(), temperature: 26, code: 61, probability: 80, rain: 1, showers: 0 })), days: [] };
}
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(start); load.mockReset(); Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); });
afterEach(() => { vi.useRealTimers(); });
async function flush() { await act(async () => { await Promise.resolve(); }); }

it("refreshes at cached expiry and throttles an unchanged stale endpoint response", async () => {
  const cached = { ...forecast(), fetchedAt: start - 14 * 60000 };
  load.mockResolvedValue(cached);
  const { result } = renderHook(() => useLocationForecast("Subang Jaya")); await flush();
  expect(result.current.data?.stale).toBe(false);
  await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
  expect(load).toHaveBeenCalledTimes(2);
  expect(result.current.data?.stale).toBe(true);
  await act(async () => { await vi.advanceTimersByTimeAsync(14 * 60000); });
  expect(load).toHaveBeenCalledTimes(2);
  await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
  expect(load).toHaveBeenCalledTimes(3);
});

it("refreshes after fifteen minutes and retains stale data with a retry after failure", async () => {
  load.mockResolvedValueOnce(forecast()).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(forecast());
  const { result } = renderHook(() => useLocationForecast("Subang Jaya"));
  await flush();
  expect(result.current.data?.stale).toBe(false);
  await act(async () => { await vi.advanceTimersByTimeAsync(15 * 60000); });
  expect(load).toHaveBeenCalledTimes(2);
  expect(result.current.data?.stale).toBe(true);
  expect(result.current.failed).toBe(true);
  act(() => result.current.retry()); await flush();
  expect(result.current.failed).toBe(false);
});

it("removes elapsed hours using the clock even without a new response", async () => {
  load.mockResolvedValueOnce(forecast()).mockImplementation(() => new Promise(() => {}));
  const { result } = renderHook(() => useLocationForecast("Subang Jaya")); await flush();
  await act(async () => { await vi.advanceTimersByTimeAsync(30 * 60000); });
  expect(result.current.data?.hours).toHaveLength(23);
  expect(result.current.data?.stale).toBe(true);
  expect(load).toHaveBeenCalledTimes(2);
});

it("pauses hidden polling and refreshes once when due on resume or reconnect", async () => {
  load.mockImplementation(async () => forecast());
  renderHook(() => useLocationForecast("Subang Jaya")); await flush();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => { await vi.advanceTimersByTimeAsync(20 * 60000); });
  expect(load).toHaveBeenCalledTimes(1);
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  act(() => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("online")); });
  await flush(); expect(load).toHaveBeenCalledTimes(2);
});

it("aborts obsolete towns and unmounts, ignores late data, and prevents overlapping refreshes", async () => {
  let resolveOld!: (value: ReturnType<typeof forecast>) => void;
  load.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; })).mockResolvedValueOnce(forecast("Kuala Lumpur"));
  const { result, rerender, unmount } = renderHook(({ area }) => useLocationForecast(area), { initialProps: { area: "Subang Jaya" as "Subang Jaya" | "Kuala Lumpur" } });
  const signal = load.mock.calls[0][1];
  await act(async () => { await vi.advanceTimersByTimeAsync(16 * 60000); });
  expect(load).toHaveBeenCalledTimes(1);
  rerender({ area: "Kuala Lumpur" }); await flush();
  expect(signal.aborted).toBe(true);
  await act(async () => { resolveOld(forecast()); });
  expect(result.current.data?.area).toBe("Kuala Lumpur");
  const latest = load.mock.calls[1][1]; unmount(); expect(latest.aborted).toBe(true);
});

// Tests for Live Ops Updates.
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { LiveSos } from "../../../admin-web/src/pages/LiveSos";

const fake = vi.hoisted(() => ({
  rows: [] as object[],
  request: vi.fn(),
  broadcast: undefined as (() => void) | undefined,
}));

vi.mock("../lib/supabase", () => ({
  supabase: {
    rpc: () => ({ abortSignal: async () => ({ data: true, error: null }) }),
    from: fake.request,
    realtime: { setAuth: async () => {} },
    channel: () => ({
      on(_type: string, _filter: object, callback: () => void) {
        fake.broadcast = callback;
        return this;
      },
      subscribe() {
        return this;
      },
    }),
    removeChannel: vi.fn(),
  },
}));
vi.mock("../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => null,
}));

afterEach(() => vi.useRealTimers());

it("updates the open case list for incoming reports and progress changes without refreshing", async () => {
  vi.useFakeTimers();
  fake.rows = [];
  fake.request.mockImplementation(() => ({
    select() {
      return this;
    },
    not() {
      return this;
    },
    order() {
      return this;
    },
    limit() {
      return this;
    },
    async abortSignal() {
      return { data: fake.rows, error: null };
    },
  }));
  render(
    <MemoryRouter>
      <LiveSos mode="operations" />
    </MemoryRouter>,
  );
  await act(async () => {});
  expect(screen.getByText("No active cases.")).toBeVisible();

  const fixture = {
    reference: "disposable",
    status: "under_review",
    original: {
      emergency: "Disposable SOS",
      location: { address: "Test location" },
      people: 1,
    },
  };
  fake.rows = [fixture];
  await act(async () => {
    await vi.advanceTimersByTimeAsync(15_000);
  });
  expect(screen.getByText("Disposable SOS")).toBeVisible();
  expect(screen.getByText("Under review")).toBeVisible();

  fake.rows = [{ ...fixture, status: "en_route" }];
  await act(async () => {
    await vi.advanceTimersByTimeAsync(15_000);
  });
  expect(screen.getByText("En route")).toBeVisible();
  expect(screen.queryByText("Under review")).toBeNull();

  fake.rows = [];
  await act(async () => {
    expect(fake.broadcast).toBeTypeOf("function");
    fake.broadcast?.();
    await vi.advanceTimersByTimeAsync(200);
  });
  expect(screen.getByText("No active cases.")).toBeVisible();
});

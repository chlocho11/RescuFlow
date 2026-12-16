// Tests for Volunteer Cases Map.
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { VolunteerCasesMap } from "./VolunteerCasesMap";
import { acceptMapMission, loadCaseMap } from "./volunteerCaseMapData";
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: "test-volunteer" } }),
}));
vi.mock("./volunteerCaseMapData", async (original) => ({
  ...(await original<typeof import("./volunteerCaseMapData")>()),
  loadCaseMap: vi.fn(),
  acceptMapMission: vi.fn(),
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: (props: {
    items: { id: string; title: string }[];
    publicMarkers: boolean;
    onSelect(id: string): void;
  }) => (
    <div>
      Map markers: {props.items.length} {props.publicMarkers ? "custom" : ""}
      {props.items.map((item) => (
        <button key={item.id} onClick={() => props.onSelect(item.id)}>
          {item.title}
        </button>
      ))}
    </div>
  ),
}));
const row = {
  reference: "TEST-1",
  receivedAt: "2026-11-22T00:00:00Z",
  status: "en_route" as const,
  emergency: "Flood help",
  people: 2,
  position: null,
  isOwnAssignment: false,
  approximate: true,
};
beforeEach(() => vi.clearAllMocks());
it("keeps missing locations in the list and other assignments read only", async () => {
  vi.mocked(loadCaseMap).mockResolvedValue({
    records: [row],
    total: 1,
    limit: 200,
    offset: 0,
  });
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Flood help")).toBeVisible();
  expect(screen.getByText(/Location unavailable/)).toBeVisible();
  expect(screen.getByText("Map markers: 0 custom")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: /View case/ }));
  expect(screen.getByRole("dialog")).toHaveTextContent("On the way");
  expect(
    screen.queryByRole("link", { name: /mission/i }),
  ).not.toBeInTheDocument();
});

it("shows workflow statuses as colored status pills", async () => {
  vi.mocked(loadCaseMap).mockResolvedValue({
    records: [
      {
        ...row,
        reference: "AVAILABLE",
        emergency: "Available case",
        status: "approved",
      },
      {
        ...row,
        reference: "ASSIGNED",
        emergency: "Assigned case",
        status: "assigned",
        isOwnAssignment: true,
        approximate: false,
      },
    ],
    total: 2,
    limit: 200,
    offset: 0,
  });
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );

  const availableCard = await screen.findByRole("heading", {
    name: "Available case",
  });
  const availableStatus = availableCard
    .closest("li")
    ?.querySelector(".case-map-status");
  expect(availableStatus).toHaveAttribute("data-status", "approved");
  expect(availableStatus).toHaveTextContent("Available");

  const assignedCard = screen.getByRole("heading", { name: "Assigned case" });
  const assignedStatus = assignedCard
    .closest("li")
    ?.querySelector(".case-map-status");
  expect(assignedStatus).toHaveAttribute("data-status", "assigned");
  expect(assignedStatus).toHaveTextContent("Assigned · Your mission");
});

it("shows unavailable on failure without old pins", async () => {
  vi.mocked(loadCaseMap).mockRejectedValue(new Error("failed"));
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Cases are unavailable",
    ),
  );
  expect(screen.getByRole("button", { name: "Retry cases" })).toBeVisible();
});

it("links own and available cases to the canonical mission workspace", async () => {
  vi.mocked(loadCaseMap).mockResolvedValue({
    records: [
      { ...row, reference: "OWN", isOwnAssignment: true, approximate: false },
      { ...row, reference: "AVAILABLE", status: "approved" },
    ],
    total: 2,
    limit: 200,
    offset: 0,
  });
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  const links = await screen.findAllByRole("link", { name: "Open mission" });
  expect(links[0]).toHaveAttribute(
    "href",
    "/volunteer/missions?tab=active&case=OWN",
  );
  expect(links[1]).toHaveAttribute(
    "href",
    "/volunteer/missions?tab=available&case=AVAILABLE",
  );
});
it("loads further pages and presents confirmed counts", async () => {
  const first = Array.from({ length: 200 }, (_, n) => ({
    ...row,
    reference: `TEST-${n}`,
  }));
  vi.mocked(loadCaseMap).mockImplementation(async (_uid, _signal, offset) => ({
    records: offset === 200 ? [{ ...row, reference: "LAST" }] : first,
    total: 201,
    limit: 200,
    offset: offset ?? 0,
  }));
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Showing 200 of 201 cases")).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "Load more cases" }),
  );
  expect(await screen.findByText("Showing 201 of 201 cases")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Load more cases" }),
  ).not.toBeInTheDocument();
  expect(loadCaseMap).toHaveBeenCalledWith(
    "test-volunteer",
    expect.any(AbortSignal),
    200,
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it("refreshes only while visible, does not overlap, and aborts stalled requests", async () => {
  vi.useFakeTimers();
  let visibility: DocumentVisibilityState = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(
    () => visibility,
  );
  let signal: AbortSignal | undefined;
  let settle:
    | ((value: {
        records: (typeof row)[];
        total: number;
        limit: number;
        offset: number;
      }) => void)
    | undefined;
  vi.mocked(loadCaseMap).mockImplementation((_uid, current) => {
    signal = current;
    return new Promise((resolve) => {
      settle = resolve;
    });
  });
  const { unmount } = render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  expect(loadCaseMap).toHaveBeenCalledTimes(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10000);
  });
  expect(loadCaseMap).toHaveBeenCalledTimes(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(signal?.aborted).toBe(true);
  await act(async () => {
    settle?.({ records: [row], total: 1, limit: 200, offset: 0 });
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Cases are unavailable");
  visibility = "hidden";
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10000);
  });
  expect(loadCaseMap).toHaveBeenCalledTimes(1);
  visibility = "visible";
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(loadCaseMap).toHaveBeenCalledTimes(2);
  await act(async () => {
    settle?.({ records: [row], total: 1, limit: 200, offset: 0 });
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(loadCaseMap).toHaveBeenCalledTimes(3);
  unmount();
  expect(signal?.aborted).toBe(true);
});

it("keeps the stale acceptance result at the selected map pin", async () => {
  const located = {
    ...row,
    status: "approved" as const,
    position: { lat: 3.1, lng: 101.6 },
  };
  vi.mocked(loadCaseMap).mockResolvedValue({
    records: [located],
    total: 1,
    limit: 200,
    offset: 0,
  });
  let finish!: (value: "unavailable") => void;
  vi.mocked(acceptMapMission).mockImplementation(
    () =>
      new Promise<"unavailable">((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <MemoryRouter>
      <VolunteerCasesMap area="Klang" />
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Available: Flood help" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Accept mission" }));
  expect(
    screen.getByRole("button", { name: "Accepting mission…" }),
  ).toBeDisabled();
  await act(async () => finish("unavailable"));
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "This case is no longer available",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Return to available cases" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});

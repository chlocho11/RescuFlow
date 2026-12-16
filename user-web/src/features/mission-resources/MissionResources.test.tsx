// Tests for Mission Resources.
import { StrictMode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { MissionResources } from "./MissionResources";
import type {
  MissionResourceSnapshot,
  MissionResourceSource,
} from "./resourceData";

const actor = vi.hoisted(() => ({ uid: "TEST-volunteer" }));
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: actor.uid, role: "volunteer" } }),
}));
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: null } }));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));
const reference = "00000000-0000-4000-8000-000000000024";
// Handles guidance for this feature.
const guidance = (): MissionResourceSnapshot => ({
  state: "reviewed",
  assessmentId: "00000000-0000-4000-8000-000000000025",
  reviewedAt: "2026-11-23T16:01:00Z",
  generatedAt: "2026-11-23T16:00:00Z",
  stale: false,
  resources: [
    {
      resource: "Mobility assistance",
      reason: "TEST ONLY: limited mobility reported.",
      confirmationNeeded: true,
    },
  ],
  limitations: ["TEST ONLY: availability has not been verified."],
});
// Handles source With for this feature.
const sourceWith = (snapshot: MissionResourceSnapshot) => ({
  load: vi.fn<MissionResourceSource["load"]>().mockResolvedValue(snapshot),
});
// Handles settle for this feature.
const settle = () =>
  act(async () => {
    await Promise.resolve();
  });
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  actor.uid = "TEST-volunteer";
});

it("shows the reviewed preparation, reason, confirmation needs and MYT timestamps", async () => {
  const source = sourceWith(guidance());
  render(<MissionResources reference={reference} source={source} />);
  expect(
    await screen.findByRole("heading", { name: "Preparation" }),
  ).toBeVisible();
  expect(await screen.findByText("Mobility assistance")).toBeVisible();
  expect(
    screen.getByText("TEST ONLY: limited mobility reported."),
  ).toBeVisible();
  expect(screen.getByText("Admin reviewed")).toBeVisible();
  expect(
    screen.getByText(/Confirm suitability and availability with Admin/),
  ).toBeVisible();
  await userEvent.click(screen.getByText("Guidance limitations"));
  expect(
    screen.getByText(/TEST ONLY: availability has not been verified/),
  ).toBeVisible();
  expect(screen.getAllByText(/MYT/).length).toBeGreaterThan(0);
  expect(source.load).toHaveBeenCalledWith(
    reference,
    expect.objectContaining({ actorUid: "TEST-volunteer" }),
  );
});

it("does not invent resources when no Admin-reviewed result exists", async () => {
  render(
    <MissionResources
      reference={reference}
      source={sourceWith({ state: "unavailable" })}
    />,
  );
  expect(
    await screen.findByText(/No Admin-reviewed recommendations yet/),
  ).toBeVisible();
  expect(screen.queryByText("Mobility assistance")).toBeNull();
  expect(screen.queryByText("Admin reviewed")).toBeNull();
});

it("shows an unavailable state on failure and retries through an explicit action", async () => {
  const source = sourceWith(guidance());
  source.load.mockRejectedValueOnce(new Error("denied"));
  render(<MissionResources reference={reference} source={source} />);
  expect(
    await screen.findByText(/Preparation guidance unavailable/),
  ).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Mobility assistance")).toBeVisible();
});

it("replaces a reviewed version automatically and removes old guidance after denial", async () => {
  vi.useFakeTimers();
  const next = guidance();
  if (next.state !== "reviewed") throw Error();
  next.assessmentId = "00000000-0000-4000-8000-000000000026";
  next.resources = [
    {
      resource: "Medical support",
      reason: "TEST ONLY: reviewed new version.",
      confirmationNeeded: true,
    },
  ];
  const source = sourceWith(guidance());
  source.load
    .mockResolvedValueOnce(guidance())
    .mockResolvedValueOnce(next)
    .mockRejectedValue(new Error("access changed"));
  render(<MissionResources reference={reference} source={source} />);
  await settle();
  expect(screen.getByText("Mobility assistance")).toBeVisible();
  await act(() => vi.advanceTimersByTimeAsync(15_000));
  expect(screen.getByText("Medical support")).toBeVisible();
  expect(screen.queryByText("Mobility assistance")).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(15_000));
  expect(screen.queryByText("Medical support")).toBeNull();
  expect(screen.getByText(/Preparation guidance unavailable/)).toBeVisible();
});

it("does not overlap reads and refreshes on visibility and reconnect", async () => {
  vi.useFakeTimers();
  const visible = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("visible");
  let finish!: (data: MissionResourceSnapshot) => void;
  const source = sourceWith(guidance());
  source.load.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  render(<MissionResources reference={reference} source={source} />);
  await settle();
  fireEvent(window, new Event("online"));
  await act(() => vi.advanceTimersByTimeAsync(45_000));
  expect(source.load).toHaveBeenCalledTimes(1);
  await act(async () => finish(guidance()));
  visible.mockReturnValue("hidden");
  fireEvent(document, new Event("visibilitychange"));
  await act(() => vi.advanceTimersByTimeAsync(45_000));
  expect(source.load).toHaveBeenCalledTimes(1);
  visible.mockReturnValue("visible");
  fireEvent(document, new Event("visibilitychange"));
  await settle();
  expect(source.load).toHaveBeenCalledTimes(2);
  fireEvent(window, new Event("online"));
  await settle();
  expect(source.load).toHaveBeenCalledTimes(3);
});

it("clears the prior mission/account immediately and ignores late old responses", async () => {
  let finish!: (data: MissionResourceSnapshot) => void;
  const source = sourceWith({ state: "unavailable" });
  source.load.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = render(
    <MissionResources reference={reference} source={source} />,
  );
  actor.uid = "OTHER-volunteer";
  view.rerender(
    <MissionResources
      reference="00000000-0000-4000-8000-000000000027"
      source={source}
    />,
  );
  expect(
    await screen.findByText(/No Admin-reviewed recommendations yet/),
  ).toBeVisible();
  await act(async () => finish(guidance()));
  expect(screen.queryByText("Mobility assistance")).toBeNull();
});

it("clears already displayed recommendations on sign-out", async () => {
  const source = sourceWith(guidance());
  const view = render(
    <MissionResources reference={reference} source={source} />,
  );
  expect(await screen.findByText("Mobility assistance")).toBeVisible();
  actor.uid = "";
  view.rerender(<MissionResources reference={reference} source={source} />);
  expect(screen.queryByText("Mobility assistance")).toBeNull();
  expect(source.load).toHaveBeenCalledTimes(1);
});

it("labels stale guidance as previous recommendations and completed guidance as history", async () => {
  const stale = guidance();
  if (stale.state !== "reviewed") throw Error();
  stale.stale = true;
  const view = render(
    <MissionResources reference={reference} source={sourceWith(stale)} />,
  );
  expect(await screen.findByText("Previous recommendations")).toBeVisible();
  expect(screen.getByText(/Evidence is no longer current/)).toBeVisible();
  view.rerender(
    <MissionResources
      reference={reference}
      completed
      source={sourceWith(guidance())}
    />,
  );
  expect(
    await screen.findByRole("heading", { name: "Preparation record" }),
  ).toBeVisible();
  expect(screen.getByText(/Mission completed/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: /accept|update|complete/i }),
  ).toBeNull();
});

it("distinguishes an empty reviewed result from an unreviewed case", async () => {
  const empty = guidance();
  if (empty.state !== "reviewed") throw Error();
  empty.resources = [];
  render(<MissionResources reference={reference} source={sourceWith(empty)} />);
  expect(
    await screen.findByText(
      /Admin reviewed this case without resource recommendations/,
    ),
  ).toBeVisible();
  expect(screen.getByText("Admin reviewed")).toBeVisible();
});

it("recovers through StrictMode and cancels reads on unmount", async () => {
  const source = sourceWith(guidance());
  const view = render(
    <StrictMode>
      <MissionResources reference={reference} source={source} />
    </StrictMode>,
  );
  expect(await screen.findByText("Mobility assistance")).toBeVisible();
  const signal = source.load.mock.calls.at(-1)![1].signal;
  view.unmount();
  expect(signal.aborted).toBe(true);
});

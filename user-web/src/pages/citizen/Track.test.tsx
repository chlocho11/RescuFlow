import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { Track } from "./Track";
import type { TrackingSnapshot, TrackingSource } from "./trackingData";
const identity = vi.hoisted(() => ({ uid: "A" }));
vi.mock("../../app/context", () => ({ useSession: () => ({ session: { uid: identity.uid } }) }));
it("clears the previous person's records as soon as the UID changes", async () => {
  const resolve = new Map<string, (value: TrackingSnapshot) => void>();
  const source: TrackingSource = { load: ({ actorUid }) => new Promise(next => resolve.set(actorUid!, next)), cancel: vi.fn() };
  const view = render(<MemoryRouter><Track dataSource={source} /></MemoryRouter>);
  await act(async () => resolve.get("A")!({ status: "ready", records: [{ reference: "A-only", title: "First account request", area: "Example", submittedAt: "2026-10-25T00:00:00Z", status: "Under review", original: { people: 1, emergency: "Evacuation", waterLevel: "Not sure", extraHelp: [], description: "Simulated" }, history: [] }] }));
  expect(screen.getByText("First account request")).toBeInTheDocument();
  identity.uid = "B";
  view.rerender(<MemoryRouter><Track dataSource={source} /></MemoryRouter>);
  expect(screen.queryByText("First account request")).not.toBeInTheDocument();
  await act(async () => resolve.get("B")!({ status: "ready", records: [] }));
  expect(screen.getByText("No active request")).toBeInTheDocument();
});

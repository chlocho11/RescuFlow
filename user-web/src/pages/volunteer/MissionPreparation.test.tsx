// Tests for Mission Preparation.
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { LiveMissions } from "./LiveMissions";

const reference = "00000000-0000-4000-8000-000000000024";
const controlled = vi.hoisted(() => ({
  accepted: true,
  completed: false,
  reviewed: true,
  rpc: vi.fn(),
}));
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: "TEST-volunteer", role: "volunteer" } }),
}));
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "TEST-volunteer", emailVerified: true } },
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: controlled.rpc } }));
vi.mock("../../features/rescue-communication/RescueCommunication", () => ({
  RescueCommunication: ({ completed }: { completed: boolean }) => (
    <section aria-label="Assigned communication">
      {completed ? "Read-only conversation" : "Message and phone"}
    </section>
  ),
}));
// Handles result for this feature.
const result = (data: unknown) => ({
  abortSignal: () => Promise.resolve({ data, error: null }),
});
beforeEach(() => {
  controlled.accepted = true;
  controlled.completed = false;
  controlled.reviewed = true;
  controlled.rpc.mockReset();
  controlled.rpc.mockImplementation((command: string) => {
    if (command === "accept_sos_mission") {
      controlled.accepted = true;
      return Promise.resolve({ error: null });
    }
    if (command === "get_mission_ai_resources")
      return result(
        controlled.reviewed
          ? {
              state: "succeeded",
              assessment_id: "00000000-0000-4000-8000-000000000025",
              reviewed_at: "2026-11-23T16:01:00Z",
              generated_at: "2026-11-23T16:00:00Z",
              evidence_stale: false,
              resources: [
                {
                  resource: "Mobility assistance",
                  reason: "TEST ONLY reviewed limited mobility report.",
                  evidence_ids: ["report:description"],
                  excerpts: ["limited mobility"],
                  confirmation_needed: true,
                },
              ],
              limitations: [],
            }
          : {
              state: "unavailable",
              assessment_id: null,
              reviewed_at: null,
              generated_at: null,
              resources: [],
              limitations: [],
              evidence_stale: false,
            },
      );
    return result([
      {
        reference,
        emergency: "TEST ONLY rescue",
        people: 2,
        status: controlled.completed
          ? "completed"
          : controlled.accepted
            ? "assigned"
            : "approved",
        ...(controlled.accepted
          ? {
              location: {
                point: { lat: 3.04, lng: 101.44 },
                address: "TEST ONLY Klang",
              },
            }
          : {}),
      },
    ]);
  });
});
// Handles open for this feature.
function open(tab = "active") {
  return render(
    <MemoryRouter
      initialEntries={[`/volunteer/missions?tab=${tab}&case=${reference}`]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
}
it("shows only the reviewed preparation inside the assigned mission sheet while retaining route, progress and chat", async () => {
  open();
  const dialog = await screen.findByRole("dialog", {
    name: "TEST ONLY rescue",
  });
  expect(
    await within(dialog).findByRole("heading", { name: "Preparation" }),
  ).toBeVisible();
  expect(
    await within(dialog).findByText(
      "TEST ONLY reviewed limited mobility report.",
    ),
  ).toBeVisible();
  expect(
    within(dialog).getByRole("button", { name: "Mark on the way" }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole("region", { name: "Assigned communication" }),
  ).toBeVisible();
  expect(
    within(dialog).getByRole("heading", {
      name: "Route to submitted SOS location",
    }),
  ).toBeVisible();
  expect(controlled.rpc).toHaveBeenCalledWith("get_mission_ai_resources", {
    p_reference: reference,
  });
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) =>
        name === "get_sos_ai_assessment" || name === "review_sos_ai_resources",
    ),
  ).toBe(false);
});
it("does not request or show preparation before acceptance, then shows it in the same sheet", async () => {
  controlled.accepted = false;
  open("available");
  const dialog = await screen.findByRole("dialog", {
    name: "TEST ONLY rescue",
  });
  expect(
    within(dialog).queryByRole("heading", { name: "Preparation" }),
  ).toBeNull();
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) => name === "get_mission_ai_resources",
    ),
  ).toBe(false);
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Accept mission" }),
  );
  expect(await within(dialog).findByText("Mobility assistance")).toBeVisible();
});
it("keeps an unreviewed case honest and displays completed preparation as a read-only record", async () => {
  controlled.reviewed = false;
  const view = open();
  expect(
    await screen.findByText(/No Admin-reviewed recommendations yet/),
  ).toBeVisible();
  view.unmount();
  controlled.reviewed = true;
  controlled.completed = true;
  open("completed");
  const dialog = await screen.findByRole("dialog", {
    name: "TEST ONLY rescue",
  });
  expect(
    await within(dialog).findByRole("heading", { name: "Preparation record" }),
  ).toBeVisible();
  expect(await within(dialog).findByText("Mobility assistance")).toBeVisible();
  expect(
    within(dialog).queryByRole("button", { name: "Complete mission" }),
  ).toBeNull();
  expect(within(dialog).queryByRole("link", { name: /Navigate/ })).toBeNull();
});
it("refreshes the assigned guidance after the mission workspace refreshes", async () => {
  controlled.reviewed = false;
  open();
  expect(
    await screen.findByText(/No Admin-reviewed recommendations yet/),
  ).toBeVisible();
  controlled.reviewed = true;
  fireEvent.click(screen.getByRole("button", { name: "Refresh missions" }));
  expect(await screen.findByText("Mobility assistance")).toBeVisible();
});

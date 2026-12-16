// Tests for Admin Ai Route.
import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import savedAssessment from "../../../dev-mocks/first-01-saved-message.json";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { LiveSos } from "../../../admin-web/src/pages/LiveSos";

const reference = "00000000-0000-4000-8000-000000000024";
const controlled = vi.hoisted(() => ({
  rpc: vi.fn(),
  abortSignal: vi.fn(),
  channel: vi.fn(),
  select: vi.fn(),
}));
vi.mock("../lib/supabase", () => ({
  supabase: {
    rpc: controlled.rpc,
    from: () => ({
      select: (fields: string) => {
        controlled.select(fields);
        const query = { eq: () => query, abortSignal: controlled.abortSignal };
        return query;
      },
    }),
    realtime: { setAuth: () => Promise.resolve() },
    channel: () => {
      const channel = { on: () => channel, subscribe: () => channel };
      return channel;
    },
    removeChannel: () => Promise.resolve(),
  },
}));
vi.mock("../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => null,
}));
vi.mock("../components/maps/useRainRadar", () => ({
  useRainRadar: () => ({}),
}));

beforeEach(() => {
  vi.clearAllMocks();
  controlled.abortSignal.mockResolvedValue({
    error: null,
    data: [
      {
        reference,
        received_at: "2026-11-23T16:00:00Z",
        priority_level: "high",
        priority_reason: "People reported trapped by floodwater.",
        assigned_at: null,
        review_note: null,
        status: "under_review",
        citizen_sos_photos: [],
        original: {
          emergency: "TEST ONLY evacuation",
          description: "TEST ONLY original report is preserved.",
          people: 2,
          waterLevel: "Not sure",
          extraHelp: [],
          reportedUrgency: "",
          location: { address: "TEST ONLY Klang", confirmed: true },
        },
      },
    ],
  });
  controlled.rpc.mockImplementation((name: string) =>
    name === "can_review_citizen_sos"
      ? { abortSignal: () => Promise.resolve({ error: null, data: true }) }
      : name === "get_sos_ai_assessment"
        ? {
            abortSignal: () =>
              Promise.resolve({ error: null, data: { state: "unavailable" } }),
          }
        : Promise.resolve({ error: null, data: null }),
  );
});

it("shows AI unavailable beside the original normal-route report and keeps manual SOS approval separate", async () => {
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByText("View original message"));
  expect(
    await screen.findByText("TEST ONLY original report is preserved."),
  ).toBeVisible();
  expect(
    await screen.findByText(
      "AI assessment unavailable. Continue reviewing the original report.",
    ),
  ).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "Approve request" }),
  );
  await waitFor(() =>
    expect(controlled.rpc).toHaveBeenCalledWith(
      "review_citizen_sos_with_priority",
      expect.objectContaining({
        p_reference: reference,
        p_decision: "approved",
      }),
    ),
  );
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) => name === "review_sos_ai_resources",
    ),
  ).toBe(false);
});

it("shows the proposal and submits a separate private reason only with an explicit override", async () => {
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("People reported trapped by floodwater."),
  ).toBeVisible();
  await userEvent.selectOptions(
    screen.getByLabelText("Priority decision"),
    "medium",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Approve request" }),
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Enter a reason for changing priority.",
  );
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) => name === "review_citizen_sos_with_priority",
    ),
  ).toBe(false);
  await userEvent.type(
    screen.getByRole("textbox", { name: /Reason for changing priority/ }),
    "Group reached a safe waiting point.",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Approve request" }),
  );
  await waitFor(() =>
    expect(controlled.rpc).toHaveBeenCalledWith(
      "review_citizen_sos_with_priority",
      {
        p_reference: reference,
        p_decision: "approved",
        p_note: "",
        p_priority: "medium",
        p_priority_reason: "Group reached a safe waiting point.",
      },
    ),
  );
});

it("keeps approval available at zero evidence coverage and shows only the confirmed priority decision", async () => {
  const initial = await controlled.abortSignal();
  const row = { ...initial.data[0], original: savedAssessment.original };
  let confirmed = false;
  let confirm: (() => void) | undefined;
  controlled.abortSignal.mockImplementation(async () => ({
    error: null,
    data: [
      {
        ...row,
        status: confirmed ? "approved" : "under_review",
        priority_level: confirmed ? "medium" : "high",
        priority_reason: confirmed
          ? "TEST ONLY confirmed safe waiting point."
          : row.priority_reason,
      },
    ],
  }));
  const fallback = controlled.rpc.getMockImplementation()!;
  controlled.rpc.mockImplementation((name: string, ...args: unknown[]) => {
    if (name === "get_sos_ai_assessment")
      return {
        abortSignal: async () => ({
          error: null,
          data: {
            ...savedAssessment.assessment,
            evidence_bundle: {
              items: [],
              checks: [],
              limitations: ["TEST ONLY missing monitoring"],
            },
          },
        }),
      };
    if (name === "review_citizen_sos_with_priority")
      return new Promise((resolve) => {
        confirm = () => {
          confirmed = true;
          resolve({ error: null, data: null });
        };
      });
    return fallback(name, ...args);
  });
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("progressbar", { name: "Evidence coverage" }),
  ).toHaveAttribute("aria-valuenow", "0");
  expect(
    within(screen.getByRole("region", { name: "Case priorities" })).getByText(
      "High",
    ),
  ).toBeVisible();
  await userEvent.selectOptions(
    screen.getByLabelText("Priority decision"),
    "medium",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: /Reason for changing priority/ }),
    "TEST ONLY confirmed safe waiting point.",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Approve request" }),
  );
  expect(
    screen.getByRole("button", { name: "Approve request" }),
  ).toBeDisabled();
  expect(
    screen.queryByRole("heading", { name: "Confirmed priority" }),
  ).toBeNull();
  confirm!();
  expect(
    await screen.findByRole("heading", { name: "Confirmed priority" }),
  ).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Case priorities" })).getByText(
      "Medium",
    ),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "Approve request" })).toBeNull();
});

it.each(["queue", "missions"] as const)(
  "loads confirmed priority for %s detail without inventing a before-approval prompt",
  async (mode) => {
    const initial = await controlled.abortSignal();
    controlled.abortSignal.mockResolvedValue({
      error: null,
      data: [{ ...initial.data[0], status: "assigned" }],
    });
    render(
      <MemoryRouter initialEntries={[`/sos/${reference}`]}>
        <Routes>
          <Route path="/sos/:id" element={<LiveSos mode={mode} />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Confirmed priority" }),
    ).toBeVisible();
    expect(
      screen.getByText("People reported trapped by floodwater."),
    ).toBeVisible();
    expect(controlled.select).toHaveBeenCalledWith(
      expect.stringContaining("priority_level,priority_reason"),
    );
    expect(
      screen.queryByText(
        "Review the original report and choose a priority before approval.",
      ),
    ).toBeNull();
  },
);

it("puts Back before the case heading and saves a suggested Citizen note only after confirmation", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  const heading = await screen.findByRole("heading", {
    name: "TEST ONLY evacuation",
  });
  expect(
    screen
      .getByRole("link", { name: "Back" })
      .compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  const input = screen.getByRole("textbox", { name: "Decision note" });
  await user.click(input);
  await user.tab();
  expect(input).toHaveValue(
    "Your rescue request has been reviewed. Check Track for the latest status and Volunteer assignment updates.",
  );
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) => name === "review_citizen_sos_with_priority",
    ),
  ).toBe(false);
  await user.click(screen.getByRole("button", { name: "Approve request" }));
  await waitFor(() =>
    expect(controlled.rpc).toHaveBeenCalledWith(
      "review_citizen_sos_with_priority",
      expect.objectContaining({ p_note: input.getAttribute("placeholder") }),
    ),
  );
});

it("requires a specific rejection reason after inserting the generic Citizen update", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  await user.click(
    await screen.findByRole("button", { name: "Use suggestion" }),
  );
  await user.click(screen.getByRole("button", { name: /^Reject$/ }));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Enter a reason the Citizen can see.",
  );
  expect(
    controlled.rpc.mock.calls.some(
      ([name]) => name === "review_citizen_sos_with_priority",
    ),
  ).toBe(false);
});

it("keeps priority outside the scrollable case content and decision controls in the right region", async () => {
  render(
    <MemoryRouter initialEntries={[`/sos/${reference}`]}>
      <Routes>
        <Route path="/sos/:id" element={<LiveSos mode="queue" />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: "TEST ONLY evacuation" });
  const content = screen.getByRole("region", { name: "Case review content" });
  const decision = screen.getByRole("complementary", { name: "Case decision" });
  expect(
    within(content).getByRole("heading", { name: "Case details" }),
  ).toBeVisible();
  expect(
    within(content).queryByRole("heading", { name: "Citizen priority" }),
  ).toBeNull();
  expect(
    within(decision).getByRole("button", { name: "Approve request" }),
  ).toBeVisible();
  expect(
    within(content).queryByRole("button", { name: "Approve request" }),
  ).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Refresh assessment" }),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: "App data test" })).toBeNull();
});

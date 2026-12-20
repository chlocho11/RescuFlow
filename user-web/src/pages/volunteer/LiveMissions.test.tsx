// Tests for Live Missions.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation, Link } from "react-router";
import { expect, it, vi } from "vitest";
import { LegacyMissionRedirect, LiveMissions } from "./LiveMissions";

vi.mock("../../features/rescue-communication/RescueCommunication", () => ({
  RescueCommunication: ({
    reference,
    completed,
  }: {
    reference: string;
    completed?: boolean;
  }) => (
    <section aria-label="Assigned communication" data-reference={reference}>
      {completed ? "Read-only conversation" : "Message and phone"}
    </section>
  ),
}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: "volunteer" } }),
}));
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "volunteer" } },
}));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));

it("shows the confirmed rescue pin and SOS facts before a Volunteer accepts", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: [
        {
          reference: "case-preview",
          emergency: "Trapped by floodwater",
          people: 4,
          priority: "high",
          status: "approved",
          location: {
            address: "Jalan Meru, Klang",
            point: { lat: 3.05, lng: 101.45 },
          },
          waterLevel: "Knee to waist",
          reportedUrgency: "High",
          extraHelp: ["Child", "Older person"],
          description: "Four people need help near the shop.",
        },
      ],
      error: null,
    }),
  }));
  render(
    <MemoryRouter initialEntries={["/volunteer/missions?case=case-preview"]}>
      <LiveMissions />
    </MemoryRouter>,
  );
  const sheet = await screen.findByRole("dialog", {
    name: "Trapped by floodwater",
  });
  expect(
    within(sheet).getByLabelText("Citizen confirmed rescue location"),
  ).toBeInTheDocument();
  expect(within(sheet).getByText("Jalan Meru, Klang")).toBeVisible();
  expect(within(sheet).getByText("High priority")).toBeVisible();
  expect(within(sheet).getByText("Knee to waist")).toBeVisible();
  expect(within(sheet).getByText("Child, Older person")).toBeVisible();
  expect(
    within(sheet).getByText("Four people need help near the shop."),
  ).toBeVisible();
  expect(
    within(sheet).getByRole("button", { name: "Accept mission" }),
  ).toBeEnabled();
  const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  const position = vi.fn((resolve: PositionCallback) =>
    resolve({
      coords: { latitude: 3.06, longitude: 101.45, accuracy: 12 },
      timestamp: Date.now(),
    } as GeolocationPosition),
  );
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: { getCurrentPosition: position },
  });
  try {
    expect(position).not.toHaveBeenCalled();
    fireEvent.click(
      within(sheet).getByRole("button", { name: "Check distance from me" }),
    );
    expect(within(sheet).getByText("1.1 km")).toBeVisible();
    expect(within(sheet).getByText(/straight-line distance/)).toBeVisible();
    expect(rpc).toHaveBeenCalledWith(
      "volunteer_sos_missions",
      expect.anything(),
    );
  } finally {
    if (original) Object.defineProperty(navigator, "geolocation", original);
    else Reflect.deleteProperty(navigator, "geolocation");
  }
});

it("keeps the case sheet open after acceptance and shows live routing", async () => {
  let accepted = false;
  const request = {
    reference: "case-1",
    emergency: "Trapped at home",
    people: 3,
  };
  rpc.mockImplementation((command: string) => {
    if (command === "accept_sos_mission") {
      accepted = true;
      return Promise.resolve({ error: null });
    }
    return {
      abortSignal: async () => ({
        data: [
          accepted
            ? {
                ...request,
                status: "assigned",
                location: {
                  address: "Subang Jaya",
                  point: { lat: 3.04, lng: 101.58 },
                },
              }
            : { ...request, status: "approved" },
        ],
        error: null,
      }),
    };
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <LiveMissions embedded />
    </MemoryRouter>,
  );
  await user.click(
    await screen.findByRole("button", { name: /open mission/i }),
  );
  const sheet = screen.getByRole("dialog", { name: "Trapped at home" });
  expect(
    within(sheet).queryByRole("link", { name: /google maps/i }),
  ).not.toBeInTheDocument();
  await user.click(
    within(sheet).getByRole("button", { name: "Accept mission" }),
  );
  expect(rpc).toHaveBeenCalledWith("accept_sos_mission", {
    p_reference: "case-1",
  });
  expect(
    await within(sheet).findByRole("heading", {
      name: "Route to submitted SOS location",
    }),
  ).toBeVisible();
  expect(
    within(sheet).getByRole("link", { name: /open in google maps/i }),
  ).toHaveAttribute(
    "href",
    expect.stringContaining("destination=3.04%2C101.58"),
  );
  expect(
    within(sheet).getByRole("button", { name: "Mark on the way" }),
  ).toBeVisible();
  expect(
    within(sheet).getByRole("region", { name: "Assigned communication" }),
  ).toHaveAttribute("data-reference", "case-1");
});

it("uses one Missions workspace with Available, Active and Completed views", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: [
        {
          reference: "available",
          emergency: "Available rescue",
          people: 1,
          status: "approved",
        },
        {
          reference: "active",
          emergency: "Active rescue",
          people: 2,
          status: "en_route",
        },
        {
          reference: "done",
          emergency: "Completed rescue",
          people: 1,
          status: "completed",
        },
      ],
      error: null,
    }),
  }));
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/volunteer/missions"]}>
      <LiveMissions />
    </MemoryRouter>,
  );
  expect(await screen.findByText("Available rescue")).toBeVisible();
  expect(screen.queryByText("Active rescue")).toBeNull();
  await user.click(screen.getByRole("button", { name: /^Ongoing$/ }));
  expect(screen.getByText("Active rescue")).toBeVisible();
  expect(screen.queryByText("Available rescue")).toBeNull();
  await user.click(screen.getByRole("button", { name: /^Completed$/ }));
  expect(screen.getByText("Completed rescue")).toBeVisible();
  expect(screen.queryByText("Active rescue")).toBeNull();
});

it("shows a lost claim in the open sheet and returns to available cases", async () => {
  let taken = false;
  rpc.mockImplementation((command: string) => {
    if (command === "accept_sos_mission") {
      taken = true;
      return Promise.resolve({ error: { code: "PT409" } });
    }
    return {
      abortSignal: async () => ({
        data: taken
          ? []
          : [
              {
                reference: "race",
                emergency: "Test rescue",
                status: "approved",
                people: 1,
              },
            ],
      }),
    };
  });
  render(
    <MemoryRouter initialEntries={["/volunteer/missions?case=race"]}>
      <LiveMissions />
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Accept mission" }),
  );
  const sheet = within(screen.getByRole("dialog"));
  expect(sheet.getByRole("alert")).toHaveTextContent(
    "This mission is no longer available.",
  );
  await userEvent.click(
    sheet.getByRole("button", { name: "Back to available cases" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  const filters = within(
    screen.getByRole("group", { name: "Mission filters" }),
  );
  for (const tab of ["Waiting", "Ongoing", "Completed"]) {
    await userEvent.click(filters.getByRole("button", { name: tab }));
    expect(filters.getByRole("button", { name: tab })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByRole("button", { name: /Open mission/ })).toBeNull();
    expect(
      screen.queryByText(/^No (approved|active|completed) missions/),
    ).toBeNull();
  }
});

it("opens a selected case inside the canonical workspace and keeps it open after accepting", async () => {
  let accepted = false;
  rpc.mockImplementation((command: string) => {
    if (command === "accept_sos_mission") {
      accepted = true;
      return Promise.resolve({ error: null });
    }
    return {
      abortSignal: async () => ({
        data: [
          {
            reference: "selected",
            emergency: "Selected rescue",
            people: 2,
            status: accepted ? "assigned" : "approved",
            ...(accepted ? { location: { point: { lat: 3, lng: 101 } } } : {}),
          },
        ],
        error: null,
      }),
    };
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=available&case=selected"]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
  const dialog = await screen.findByRole("dialog", { name: "Selected rescue" });
  expect(screen.getByRole("heading", { name: "Missions" })).toBeVisible();
  await user.click(
    within(dialog).getByRole("button", { name: "Accept mission" }),
  );
  expect(
    await within(dialog).findByRole("button", { name: "Mark on the way" }),
  ).toBeVisible();
  expect(within(dialog).queryByRole("button",{name:"Accept mission"})).toBeNull();
  expect(rpc.mock.calls.filter(([command])=>command==="accept_sos_mission")).toHaveLength(1);
  expect(screen.getByRole("button", { name: /^Ongoing$/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Back" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("Selected rescue")).toBeVisible();
});

it.each([
  ["/volunteer/activity", "/volunteer/missions?tab=active", true],
  [
    "/volunteer/missions/legacy-ref",
    "/volunteer/missions?case=legacy-ref",
    false,
  ],
] as const)(
  "redirects legacy %s with return context preserved",
  async (from, to, activity) => {
    // Handles Destination for this feature.
    function Destination() {
      const location = useLocation();
      return (
        <>
          <output aria-label="URL">
            {location.pathname + location.search}
          </output>
          <output aria-label="Return context">
            {JSON.stringify(location.state)}
          </output>
        </>
      );
    }
    const state = {
      returnTo: "/volunteer/home",
      returnKey: "origin",
      returnLabel: "Home",
    };
    render(
      <MemoryRouter initialEntries={[{ pathname: from, state }]}>
        <Routes>
          <Route
            path={activity ? "/volunteer/activity" : "/volunteer/missions/:id"}
            element={<LegacyMissionRedirect activity={activity} />}
          />
          <Route path="/volunteer/missions" element={<Destination />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByLabelText("URL")).toHaveTextContent(to);
    expect(screen.getByLabelText("Return context")).toHaveTextContent(
      JSON.stringify(state),
    );
  },
);

it("leaves an unowned or missing selected case unavailable instead of exposing another mission", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: [], error: null }),
  }));
  render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=active&case=unowned"]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("This mission is no longer available."),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "Accept mission" })).toBeNull();
  expect(screen.queryByRole("link", { name: /Navigate/ })).toBeNull();
});

it("does not rewrite navigation when an accepted command finishes after leaving Missions", async () => {
  let finish!: (result: { error: null }) => void;
  rpc.mockImplementation((command: string) =>
    command === "accept_sos_mission"
      ? new Promise((resolve) => {
          finish = resolve;
        })
      : {
          abortSignal: async () => ({
            data: [
              {
                reference: "late",
                emergency: "Late test",
                people: 1,
                status: "approved",
              },
            ],
            error: null,
          }),
        },
  );
  // Handles Workspace for this feature.
  function Workspace({ show }: { show: boolean }) {
    const location = useLocation();
    return (
      <>
        <output aria-label="Current URL">
          {location.pathname + location.search}
        </output>
        {show && <LiveMissions />}
      </>
    );
  }
  const view = render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=available&case=late"]}
    >
      <Workspace show />
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Accept mission" }),
  );
  view.rerender(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=available&case=late"]}
    >
      <Workspace show={false} />
    </MemoryRouter>,
  );
  await act(async () => finish({ error: null }));
  expect(screen.getByLabelText("Current URL")).toHaveTextContent(
    "/volunteer/missions?tab=available&case=late",
  );
});

it("loads an older selected mission independently of the latest 100 missions", async () => {
  rpc.mockImplementation(
    (_command: string, args: { p_reference: string | null }) => ({
      abortSignal: async () => ({
        data:
          args.p_reference === "older"
            ? [
                {
                  reference: "older",
                  emergency: "Older assigned rescue",
                  people: 1,
                  status: "assigned",
                  location: { point: { lat: 3.04, lng: 101.44 } },
                },
              ]
            : Array.from({ length: 100 }, (_, index) => ({
                reference: `new-${index}`,
                emergency: `New rescue ${index}`,
                people: 1,
                status: "approved",
              })),
        error: null,
      }),
    }),
  );
  render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=active&case=older"]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
  const sheet = await screen.findByRole("dialog", {
    name: "Older assigned rescue",
  });
  expect(
    within(sheet).getByRole("button", { name: "Mark on the way" }),
  ).toBeVisible();
  expect(
    within(sheet).getByRole("heading", {
      name: "Route to submitted SOS location",
    }),
  ).toBeVisible();
  expect(rpc).toHaveBeenCalledWith("volunteer_sos_missions", {
    p_reference: "older",
  });
});

it("does not expose an unrelated row returned by a selected mission lookup", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: [
        {
          reference: "other",
          emergency: "Private unrelated rescue",
          people: 1,
          status: "assigned",
        },
      ],
      error: null,
    }),
  }));
  render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=completed&case=missing"]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText("This mission is no longer available."),
  ).toBeVisible();
  expect(
    within(screen.getByRole("dialog")).queryByText("Private unrelated rescue"),
  ).toBeNull();
});

it("clears the previous selection and ignores its late result after changing cases", async () => {
  let finishOld!: (result: unknown) => void;
  rpc.mockImplementation(
    (_command: string, args: { p_reference: string | null }) => ({
      abortSignal: () =>
        args.p_reference === "old"
          ? new Promise((resolve) => {
              finishOld = resolve;
            })
          : Promise.resolve({
              data:
                args.p_reference === "new"
                  ? [
                      {
                        reference: "new",
                        emergency: "Current rescue",
                        people: 1,
                        status: "assigned",
                      },
                    ]
                  : [],
              error: null,
            }),
    }),
  );
  render(
    <MemoryRouter initialEntries={["/volunteer/missions?case=old"]}>
      <Link to="/volunteer/missions?case=new">Change case</Link>
      <LiveMissions />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("link", { name: "Change case" }));
  expect(
    await screen.findByRole("dialog", { name: "Current rescue" }),
  ).toBeVisible();
  await act(async () =>
    finishOld({
      data: [
        {
          reference: "old",
          emergency: "Late private rescue",
          people: 1,
          status: "assigned",
        },
      ],
      error: null,
    }),
  );
  expect(screen.getByRole("dialog", { name: "Current rescue" })).toBeVisible();
  expect(screen.queryByText("Late private rescue")).toBeNull();
});

it("keeps targeted denial private even if the capped list contains a matching mission", async () => {
  rpc.mockImplementation(
    (_command: string, args: { p_reference: string | null }) => ({
      abortSignal: async () =>
        args.p_reference
          ? { data: null, error: { code: "42501" } }
          : {
              data: [
                {
                  reference: "denied",
                  emergency: "Previously visible rescue",
                  people: 1,
                  status: "assigned",
                },
              ],
              error: null,
            },
    }),
  );
  render(
    <MemoryRouter
      initialEntries={["/volunteer/missions?tab=active&case=denied"]}
    >
      <LiveMissions />
    </MemoryRouter>,
  );
  const sheet = screen.getByRole("dialog");
  expect(await within(sheet).findByRole("alert")).toHaveTextContent(
    "An approved Volunteer application is required.",
  );
  expect(
    within(sheet).queryByRole("button", { name: "Mark on the way" }),
  ).toBeNull();
  expect(
    within(sheet).queryByRole("region", { name: "Assigned communication" }),
  ).toBeNull();
});

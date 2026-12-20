// Tests for Admin Monitoring.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { MonitoringWorkspace } from "../../../../admin-web/src/features/monitoring/AdminMonitoring";
import {
  MonitoringCommandError,
  type Draft,
  type MonitoringAdminSource,
} from "../../../../admin-web/src/features/monitoring/monitoringAdminData";
import stations from "../../components/maps/selangorJpsStations.json";
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: null } }));
vi.mock("../../lib/firebaseAccess", () => ({
  firebaseAccessToken: async () => null,
}));
vi.mock("../../lib/supabase", () => ({ supabase: {} }));
const id = "80000000-0000-4000-8000-000000000001";
// Handles scenario for this feature.
function scenario() {
  const draft: Draft = {
    id,
    kind: "water",
    payload: {
      schemaVersion: 1,
      retrievedAt: new Date().toISOString(),
      stations: [
        {
          historyKey: stations[0].historyKey,
          gaugeId: stations[0].gaugeId,
          levelM: 12,
          sourceStatus: "read",
          observedAt: new Date().toISOString(),
          thresholds: { alertM: 10, warningM: 11, dangerM: 13 },
        },
      ],
    },
    report: { available: 1, unavailable: 66, retained: 0 },
    preparedAt: new Date().toISOString(),
    baseRevision: 0,
  };
  const source: MonitoringAdminSource = {
    load: vi.fn(async () => ({ published: [], drafts: [] })),
    prepare: vi.fn(async () => draft),
    publish: vi.fn(async () => ({
      kind: "water" as const,
      revision: 1,
      publishedAt: new Date().toISOString(),
      report: { ingestion: { eventsCreated: 1 } },
      alreadyPublished: false,
    })),
  };
  return { source, draft };
}
it("previews every station and publishes only after explicit confirmation", async () => {
  const user = userEvent.setup();
  const { source } = scenario();
  render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await user.click(
    await screen.findByRole("button", { name: "Refresh from source" }),
  );
  await screen.findByText("Unpublished preview");
  expect(source.publish).not.toHaveBeenCalled();
  expect(
    screen.queryByText(`${stations.length} stations`),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter stations" }), {
    target: { value: stations[0].name },
  });
  await user.click(
    screen.getByRole("button", { name: "Search monitoring data" }),
  );
  expect(screen.getByText("12.00 m")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Publish preview" }));
  expect(screen.getByRole("dialog")).toBeVisible();
  expect(source.publish).not.toHaveBeenCalled();
  await user.click(
    await screen.findByRole("button", { name: "Confirm publish" }),
  );
  await screen.findByText(/Published revision 1/);
  expect(source.publish).toHaveBeenCalledTimes(1);
});
it("keeps the preview after ambiguous failure and reuses the publication command on retry", async () => {
  const user = userEvent.setup();
  const { source } = scenario();
  vi.mocked(source.publish).mockRejectedValueOnce(
    Error("Connection lost. Retry to confirm."),
  );
  render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await user.click(
    await screen.findByRole("button", { name: "Refresh from source" }),
  );
  await screen.findByText("Unpublished preview");
  await user.click(screen.getByRole("button", { name: "Publish preview" }));
  await user.click(
    await screen.findByRole("button", { name: "Confirm publish" }),
  );
  await screen.findByRole("alert");
  expect(screen.getByText("Unpublished preview")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Confirm publish" }));
  await screen.findByText(/Published revision 1/);
  const calls = vi.mocked(source.publish).mock.calls;
  expect(calls[0][2]).toBe(calls[1][2]);
});
it("removes JSON import and withdraws previous account data on sign-out", async () => {
  const { source } = scenario();
  const view = render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await screen.findByRole("button", { name: "Refresh from source" });
  expect(
    screen.queryByRole("button", { name: "Import JSON" }),
  ).not.toBeInTheDocument();
  expect(source.prepare).not.toHaveBeenCalled();
  view.rerender(
    <MemoryRouter>
      <MonitoringWorkspace source={source} />
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Refresh from source" }),
    ).toBeDisabled(),
  );
});
it("keeps old PPS occupancy visible without presenting it as a current Full status", async () => {
  const user = userEvent.setup();
  const { source } = scenario();
  vi.mocked(source.load).mockResolvedValue({
    drafts: [],
    published: [
      {
        kind: "pps",
        revision: 1,
        publishedAt: new Date().toISOString(),
        payload: {
          schemaVersion: 1,
          shelters: [
            {
              id: "TEST-ONLY",
              name: "TEST ONLY old PPS",
              district: "Klang",
              occupancyPercent: 100,
              sourceUpdatedAt: "2020-01-01T00:00:00Z",
            },
          ],
        },
      },
    ],
  });
  render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole("button", { name: "Shelter" }));
  await screen.findByText("100% occupied");
  expect(screen.getByText("—", { selector: ".am-status" })).toHaveAttribute("data-tone", "unknown");
  expect(screen.queryByText("Full")).not.toBeInTheDocument();
  expect(screen.getByText(/^Published /)).toHaveTextContent("MYT");
  expect(screen.queryByText(/revision 1/)).not.toBeInTheDocument();
  expect(screen.queryByText(/^\d+ (stations|centres)$/)).not.toBeInTheDocument();
});

it("keeps a dataset cooldown across tab switches without blocking other datasets", async () => {
  const { source } = scenario();
  vi.mocked(source.prepare).mockRejectedValueOnce(
    new MonitoringCommandError("Wait", 429, 2),
  );
  render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Refresh from source" }),
    ).toBeEnabled(),
  );
  fireEvent.click(screen.getByRole("button", { name: "Refresh from source" }));
  await screen.findByRole("button", { name: /Refresh in 2s/ });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.queryByText(/Manual capture only/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Rainfall" }));
  expect(screen.getByRole("button", { name: "Refresh from source" })).toBeEnabled();
  expect(screen.queryByRole("button", { name: "Import JSON" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Water level" }));
  expect(screen.getByRole("button", { name: /Refresh in/ })).toBeDisabled();
  await waitFor(
    () =>
      expect(
        screen.getByRole("button", { name: "Refresh from source" }),
      ).toBeEnabled(),
    { timeout: 3500 },
  );
  fireEvent.click(screen.getByRole("button", { name: "Water level" }));
  fireEvent.click(screen.getByRole("button", { name: "Refresh from source" }));
  await screen.findByText("Unpublished preview");
  expect(source.prepare).toHaveBeenCalledTimes(2);
});

it("filters all three datasets with counted district buttons and independent refresh waits", async () => {
 const user=userEvent.setup();const {source,draft}=scenario();
 source.load=vi.fn(async()=>({published:[],drafts:[{...draft,kind:"pps" as const,payload:{shelters:[{id:"s1",name:"Test shelter",district:"Klang",occupancyPercent:20,sourceUpdatedAt:new Date().toISOString()}]}}]}));
 source.prepare=vi.fn(async(_uid,kind)=>({...draft,kind}));
 render(<MemoryRouter><MonitoringWorkspace uid="admin" source={source}/></MemoryRouter>);
 await screen.findByRole("button",{name:/All areas/});
 const district=screen.getByRole("button",{name:new RegExp(`^${stations[0].district} `)});
 await user.click(district);expect(district).toHaveAttribute("aria-pressed","true");
 await user.type(screen.getByRole("searchbox",{name:"Filter stations"}),"not-a-real-station");
 await user.click(screen.getByRole("button",{name:"Search monitoring data"}));
 expect(screen.getByText("No matching stations.")).toBeVisible();
 await user.clear(screen.getByRole("searchbox",{name:"Filter stations"}));
 await user.click(screen.getByRole("button",{name:"Search monitoring data"}));
 await user.click(screen.getByRole("button",{name:"Refresh from source"}));
 expect(await screen.findByRole("button",{name:/Refresh in/})).toBeDisabled();
 await user.click(screen.getByRole("button",{name:"Rainfall"}));
 expect(screen.getByRole("button",{name:"Refresh from source"})).toBeEnabled();
 expect(screen.getByRole("group",{name:"Filter monitoring district"})).toBeVisible();
 await user.click(screen.getByRole("button",{name:"Refresh from source"}));
 await screen.findByRole("button",{name:/Refresh in/});
 await user.click(screen.getByRole("button",{name:"Shelter"}));
 expect(screen.getByRole("button",{name:"Refresh from source"})).toBeEnabled();
 expect(screen.getByRole("button",{name:"Klang 1"})).toBeVisible();
 await user.click(screen.getByRole("button",{name:"Water level"}));
 expect(screen.getByRole("button",{name:/Refresh in/})).toBeDisabled();
});

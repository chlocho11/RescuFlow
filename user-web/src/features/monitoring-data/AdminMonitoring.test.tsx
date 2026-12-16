// Tests for Admin Monitoring.
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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
  expect(screen.getByText("67 stations")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Filter stations" }), {
    target: { value: stations[0].name },
  });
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
it("withdraws previous account data and rejects oversized imports before the server call", async () => {
  const { source } = scenario();
  const view = render(
    <MemoryRouter>
      <MonitoringWorkspace uid="admin" source={source} />
    </MemoryRouter>,
  );
  await screen.findByRole("button", { name: "Refresh from source" });
  const file = new File(["x".repeat(1048577)], "oversized.json", {
    type: "application/json",
  });
  await act(async () =>
    fireEvent.change(screen.getByLabelText("Import snapshot JSON"), {
      target: { files: [file] },
    }),
  );
  await screen.findByText("Maximum import size is 1 MB.");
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
  await user.click(screen.getByRole("button", { name: "PPS" }));
  await screen.findByText("100% occupied");
  expect(screen.getByText("Stale")).toHaveAttribute("data-tone", "unknown");
  expect(screen.queryByText("Full")).not.toBeInTheDocument();
});

it("shows a shared cooldown instead of an error and prevents repeated source calls across tabs", async () => {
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
  expect(screen.getByRole("button", { name: /Refresh in/ })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Import JSON" })).toBeDisabled();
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

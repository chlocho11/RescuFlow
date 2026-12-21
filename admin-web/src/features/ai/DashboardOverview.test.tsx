import { cleanup, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { DashboardOverview } from "../../pages/DashboardOverview";
import type { DashboardCase } from "../../pages/OperationsDashboard";

vi.mock("../../../../user-web/src/features/flood-risk/useLocalFloodRisk", () => ({ useLocalFloodRisk: () => ({ status: "ready", data: { area: "Subang Jaya", level: "high", observedAt: "2026-12-20T01:00:00Z" } }) }));
vi.mock("../../pages/dashboardWarnings", () => ({ loadDashboardWarnings: async () => ({ water: [], rainfall: null, waterValidUntil: Date.now() + 60000, rainfallValidUntil: null }) }));
vi.mock("react-router", () => ({ useNavigate: () => vi.fn(), Link: ({ to, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a> }));
afterEach(cleanup);
const row = (reference: string, status: string, priority: DashboardCase["priority_level"] = null): DashboardCase => ({ reference, status, priority_level: priority, received_at: "2026-12-20T01:00:00Z", assigned_at: null, original: { emergency: reference, people: 1, location: { address: "Klang" } } });

it("counts rescue stages and shows separately labelled warning data", async () => {
  render(<DashboardOverview revision={0} sampleStations={[]} rows={[row("Medium request", "under_review", "medium"), row("Urgent request", "under_review", "high"), row("Waiting case", "approved"), row("On the way", "en_route"), row("Assisting", "assistance_in_progress"), row("Finished", "completed")]} />);
  expect(screen.getByRole("link", { name: /Pending SOS/ })).toHaveTextContent("2");
  expect(screen.getByRole("link", { name: /Awaiting volunteer/ })).toHaveTextContent("1");
  expect(screen.getByRole("link", { name: /Active missions/ })).toHaveTextContent("2");
  expect(screen.getByRole("link", { name: /Completed/ })).toHaveTextContent("1");
  const tableRows = within(screen.getByRole("table")).getAllByRole("row");
  expect(tableRows[1]).toHaveTextContent("Urgent request");
  expect(tableRows[2]).toHaveTextContent("Medium request");
  expect(screen.getByText("High flood risk · Subang Jaya")).toBeVisible();
  expect(screen.queryByText("Subang Jaya pilot")).toBeNull();
  expect(await screen.findByText("No current warnings.")).toBeVisible();
  expect(screen.getByText("Recent data unavailable.")).toBeVisible();
});

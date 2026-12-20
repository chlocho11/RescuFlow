import { cleanup, render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { DashboardOverview } from "../../pages/DashboardOverview";
import type { DashboardCase } from "../../pages/OperationsDashboard";

vi.mock("react-router", () => ({ Link: ({ to, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a> }));
afterEach(cleanup);
const row = (reference: string, status: string, priority: DashboardCase["priority_level"] = null): DashboardCase => ({ reference, status, priority_level: priority, received_at: "2026-12-20T01:00:00Z", assigned_at: null, original: { emergency: reference, people: 1, location: { address: "Klang" } } });

it("counts the rescue stages and puts high priority pending reports first", () => {
  render(<DashboardOverview revision={0} sampleStations={[]} rows={[row("Medium request", "under_review", "medium"), row("Urgent request", "under_review", "high"), row("Waiting case", "approved"), row("On the way", "en_route"), row("Assisting", "assistance_in_progress"), row("Finished", "completed")]} />);
  expect(screen.getByRole("link", { name: /Pending SOS/ })).toHaveTextContent("2");
  expect(screen.getByRole("link", { name: /Awaiting volunteer/ })).toHaveTextContent("1");
  expect(screen.getByRole("link", { name: /Active missions/ })).toHaveTextContent("2");
  expect(screen.getByRole("link", { name: /Completed/ })).toHaveTextContent("1");
  const tableRows = within(screen.getByRole("table")).getAllByRole("row");
  expect(tableRows[1]).toHaveTextContent("Urgent request");
  expect(tableRows[2]).toHaveTextContent("Medium request");
  expect(screen.getByText("No recent classified water readings.")).toBeVisible();
});

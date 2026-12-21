import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { MissionReviewList } from "../../pages/MissionReviewList";

const query = vi.hoisted(() => { const q: Record<string, ReturnType<typeof vi.fn>> = {}; for (const name of ["select", "in", "order", "limit"]) q[name] = vi.fn(() => q); q.abortSignal = vi.fn(); return q; });
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { from: () => query } }));
vi.mock("../../pages/useMissionVolunteerNames", () => ({ useMissionVolunteerNames: () => ({ "case-1": "Volunteer Test" }) }));
vi.mock("react-router", () => ({ Link: ({ to, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it("shows the selected mission and filters ongoing and completed cases", async () => {
  query.abortSignal.mockResolvedValue({ data: [{ reference: "case-1", received_at: "2026-12-01T02:00:00Z", status: "en_route", original: { emergency: "Flooded house", location: { address: "Klang" } } }], error: null });
  render(<MissionReviewList selected="case-1" status="en_route" revision={0} />);
  expect(await screen.findByRole("link", { name: /Flooded house/ })).toHaveAttribute("aria-current", "page");
  expect(screen.getByText("Volunteer: Volunteer Test")).toBeVisible();
  expect(query.in).toHaveBeenCalledWith("sos_status", ["assigned", "en_route", "assistance_in_progress"]);
  await userEvent.click(screen.getByRole("button", { name: "Completed" }));
  await waitFor(() => expect(query.in).toHaveBeenCalledWith("sos_status", ["completed"]));
});
it("shows an unavailable state on failure", async () => {
  query.abortSignal.mockResolvedValue({ error: { message: "unavailable" } });
  render(<MissionReviewList selected="case-1" status="completed" revision={0} />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Missions unavailable");
});

import { render, screen, cleanup } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { SosReviewQueue } from "../../pages/SosReviewQueue";

const query = vi.hoisted(() => ({ abortSignal: vi.fn() }));
const chain = vi.hoisted(() => {
  const q: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const name of ["select", "eq", "order", "limit"]) q[name] = vi.fn(() => q);
  return q;
});
vi.mock("../../../../user-web/src/lib/supabase", () => ({
  supabase: { from: () => ({ ...chain, abortSignal: query.abortSignal }) },
}));
vi.mock("react-router", () => ({ Link: ({ to, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => <a href={to} {...props}>{children}</a> }));
// Chain methods return the same builder, including abortSignal.
Object.assign(chain, { abortSignal: query.abortSignal });
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const view = () => render(<SosReviewQueue selected="case-2" revision={0} unreadReferences={new Set(["case-1", "case-2"])} />);

it("shows pending cases and marks the selected case", async () => {
  query.abortSignal.mockResolvedValue({ data: [
    { reference: "case-1", received_at: "2026-12-01T02:00:00Z", original: { emergency: "Flooded house", location: { address: "Klang" } } },
    { reference: "case-2", received_at: "2026-12-01T01:00:00Z", original: { emergency: "Trapped", location: { address: "Subang" } } },
  ], error: null });
  view();
  const selected = await screen.findByRole("link", { name: /Trapped/ });
  expect(selected).toHaveAttribute("aria-current", "page");
  expect(selected).toHaveAttribute("href", "/sos/case-2");
  expect(selected).not.toHaveClass("is-unread");
  expect(screen.getByRole("link", { name: /Flooded house/ })).toHaveClass("is-unread");
  expect(screen.getByText("Klang")).toBeVisible();
  expect(chain.eq).toHaveBeenCalledWith("sos_status", "under_review");
});

it("shows loading until the request completes", () => {
  query.abortSignal.mockReturnValue(new Promise(() => {}));
  view();
  expect(screen.getByRole("status")).toHaveTextContent("Loading queue");
});

it("shows an unavailable state on failure", async () => {
  query.abortSignal.mockResolvedValue({ data: null, error: { message: "unavailable" } });
  view();
  expect(await screen.findByRole("alert")).toHaveTextContent("Queue unavailable");
});

it("shows an empty state when no requests are pending", async () => {
  query.abortSignal.mockResolvedValue({ data: [], error: null });
  view();
  expect(await screen.findByText("No pending requests.")).toBeVisible();
});

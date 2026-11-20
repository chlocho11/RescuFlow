import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { LiveMissions } from "./LiveMissions";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../app/context", () => ({ useSession: () => ({ session: { uid: "volunteer" } }) }));
vi.mock("../../lib/firebase", () => ({ auth: { currentUser: { uid: "volunteer" } } }));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc } }));

it("keeps the case sheet open after acceptance and routes to the assigned rescue coordinates", async () => {
  let accepted = false;
  const request = { reference: "case-1", emergency: "Trapped at home", people: 3 };
  rpc.mockImplementation((command: string) => {
    if (command === "accept_sos_mission") {
      accepted = true;
      return Promise.resolve({ error: null });
    }
    return { abortSignal: async () => ({ data: [accepted
      ? { ...request, status: "assigned", location: { address: "Subang Jaya", point: { lat: 3.04, lng: 101.58 } } }
      : { ...request, status: "approved" }], error: null }) };
  });
  const user = userEvent.setup();
  render(<MemoryRouter><LiveMissions embedded /></MemoryRouter>);
  await user.click(await screen.findByRole("button", { name: /open mission/i }));
  const sheet = screen.getByRole("dialog", { name: "Trapped at home" });
  expect(within(sheet).queryByRole("link", { name: /google maps/i })).not.toBeInTheDocument();
  await user.click(within(sheet).getByRole("button", { name: "Accept mission" }));
  expect(rpc).toHaveBeenCalledWith("accept_sos_mission", { p_reference: "case-1" });
  const link = await within(sheet).findByRole("link", { name: /navigate with google maps/i });
  const directions = new URL(link.getAttribute("href")!);
  expect(directions.origin + directions.pathname).toBe("https://www.google.com/maps/dir/");
  expect(directions.searchParams.get("destination")).toBe("3.04,101.58");
  expect(within(sheet).getByRole("button", { name: "Mark on the way" })).toBeVisible();
});

// Tests for Chat Access.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import { SessionContext, type SessionValue } from "./context";
import { Protected } from "./Protected";
import { Chat } from "../pages/common/Chat";
import { RescueCommunication } from "../features/rescue-communication/RescueCommunication";
const ref = "00000000-0000-4000-8000-000000000001";
const state = vi.hoisted(() => ({
  role: "citizen" as "citizen" | "volunteer",
  approved: true,
}));
const load = vi.hoisted(() => vi.fn());
vi.mock("../pages/auth/onboardingService", () => ({
  hasVolunteerWorkspaceAccess: async () => state.approved,
}));
vi.mock("../features/rescue-communication/conversationData", () => ({
  conversationSource: { load, send: vi.fn() },
  phoneHref: () => null,
}));
beforeEach(() => {
  state.role = "citizen";
  state.approved = true;
  load.mockReset();
  load.mockImplementation(async () => ({
    reference: ref,
    status: "assigned",
    actorRole: state.role,
    canSend: true,
    partner: { name: "TEST partner", phone: null },
    messages: [],
    hasOlder: false,
  }));
});
// Handles Session for this feature.
function Session({ children }: { children: React.ReactNode }) {
  const value: SessionValue = {
    session: { uid: "TEST-account", role: state.role, name: "TEST" },
    authReady: true,
    signIn: () => {},
    signOut: () => {},
    run: async () => true,
    error: "",
    notice: "",
    clear: () => {},
    draft: null,
    saveDraft: () => {},
  };
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
// Handles Destination for this feature.
function Destination() {
  const location = useLocation();
  return (
    <>
      <p>Returned to rescue</p>
      <output>
        {JSON.stringify({ search: location.search, state: location.state })}
      </output>
      <RescueCommunication reference={ref} />
    </>
  );
}
// Handles open for this feature.
function open(path: string, volunteer = false) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Session>
        <Routes>
          <Route
            element={
              <Protected volunteer={volunteer} operational={volunteer} />
            }
          >
            <Route
              path={volunteer ? "/volunteer/chat/:id" : "/chat/:id"}
              element={<Chat role={volunteer ? "volunteer" : "citizen"} />}
            />
          </Route>
          <Route path="/track" element={<Destination />} />
          <Route path="/volunteer/missions" element={<Destination />} />
          <Route
            path="/volunteer/application-status"
            element={<p>Pending approval</p>}
          />
        </Routes>
      </Session>
    </MemoryRouter>,
  );
}
it("opens a signed-in Citizen chat and returns to the selected request", async () => {
  open("/track");
  await userEvent.click(await screen.findByRole("link", { name: "Message" }));
  expect(
    await screen.findByRole("heading", { name: "TEST partner" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: "Back to Track" }));
  expect(await screen.findByText("Returned to rescue")).toBeInTheDocument();
  expect(screen.getByRole("status").textContent).toContain(ref);
});
it("opens approved Volunteer chat and returns to its selected mission and filter", async () => {
  state.role = "volunteer";
  open(`/volunteer/missions?tab=completed&case=${ref}`, true);
  await userEvent.click(await screen.findByRole("link", { name: "Message" }));
  expect(
    await screen.findByRole("heading", { name: "TEST partner" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: "Back to Missions" }));
  expect(await screen.findByText("Returned to rescue")).toBeInTheDocument();
  expect(screen.getByRole("status").textContent).toContain(
    `?tab=completed&case=${ref}`,
  );
});
it("keeps unapproved Volunteers out of the dedicated chat", async () => {
  state.role = "volunteer";
  state.approved = false;
  open(`/volunteer/chat/${ref}`, true);
  expect(await screen.findByText("Pending approval")).toBeInTheDocument();
  expect(load).not.toHaveBeenCalled();
});
it("allows approved Volunteers to open a direct chat URL through the eligibility gate", async () => {
  state.role = "volunteer";
  open(`/volunteer/chat/${ref}`, true);
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "TEST partner" }),
    ).toBeInTheDocument(),
  );
});

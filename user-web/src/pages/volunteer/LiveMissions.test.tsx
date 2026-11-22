import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { expect, it, vi } from "vitest";
import { LegacyMissionRedirect, LiveMissions } from "./LiveMissions";

vi.mock('../../features/rescue-communication/RescueCommunication', () => ({ RescueCommunication: ({reference,completed}:{reference:string;completed?:boolean}) => <section aria-label="Assigned communication" data-reference={reference}>{completed ? 'Read-only conversation' : 'Message and phone'}</section> }));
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
  expect(within(sheet).getByRole('region', {name: 'Assigned communication'})).toHaveAttribute('data-reference','case-1');
});

it('uses one Missions workspace with Available, Active and Completed views', async () => {
  rpc.mockImplementation(() => ({ abortSignal: async () => ({ data: [
    { reference: 'available', emergency: 'Available rescue', people: 1, status: 'approved' },
    { reference: 'active', emergency: 'Active rescue', people: 2, status: 'en_route' },
    { reference: 'done', emergency: 'Completed rescue', people: 1, status: 'completed' },
  ], error: null }) }));
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={['/volunteer/missions']}><LiveMissions /></MemoryRouter>);
  expect(await screen.findByText('Available rescue')).toBeVisible();
  expect(screen.queryByText('Active rescue')).toBeNull();
  await user.click(screen.getByRole('button', { name: /^Active$/ }));
  expect(screen.getByText('Active rescue')).toBeVisible();
  expect(screen.queryByText('Available rescue')).toBeNull();
  await user.click(screen.getByRole('button', { name: /^Completed$/ }));
  expect(screen.getByText('Completed rescue')).toBeVisible();
  expect(screen.queryByText('Active rescue')).toBeNull();
});

it('opens a selected case inside the canonical workspace and keeps it open after accepting', async () => {
  let accepted = false;
  rpc.mockImplementation((command: string) => {
    if (command === 'accept_sos_mission') { accepted = true; return Promise.resolve({ error: null }); }
    return { abortSignal: async () => ({ data: [{ reference: 'selected', emergency: 'Selected rescue', people: 2,
      status: accepted ? 'assigned' : 'approved', ...(accepted ? { location: { point: { lat: 3, lng: 101 } } } : {}) }], error: null }) };
  });
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={['/volunteer/missions?tab=available&case=selected']}><LiveMissions /></MemoryRouter>);
  const dialog = await screen.findByRole('dialog', { name: 'Selected rescue' });
  expect(screen.getByRole('heading', { name: 'Missions' })).toBeVisible();
  await user.click(within(dialog).getByRole('button', { name: 'Accept mission' }));
  expect(await within(dialog).findByRole('button', { name: 'Mark on the way' })).toBeVisible();
  expect(screen.getByRole('button', { name: /^Active$/ })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Selected rescue')).toBeVisible();
});

it.each([
  ['/volunteer/activity', '/volunteer/missions?tab=active', true],
  ['/volunteer/missions/legacy-ref', '/volunteer/missions?case=legacy-ref', false],
] as const)('redirects legacy %s with return context preserved', async (from, to, activity) => {
  function Destination() { const location = useLocation(); return <><output aria-label="URL">{location.pathname + location.search}</output><output aria-label="Return context">{JSON.stringify(location.state)}</output></>; }
  const state = { returnTo: '/volunteer/home', returnKey: 'origin', returnLabel: 'Home' };
  render(<MemoryRouter initialEntries={[{ pathname: from, state }]}><Routes>
    <Route path={activity ? '/volunteer/activity' : '/volunteer/missions/:id'} element={<LegacyMissionRedirect activity={activity} />} />
    <Route path="/volunteer/missions" element={<Destination />} />
  </Routes></MemoryRouter>);
  expect(await screen.findByLabelText('URL')).toHaveTextContent(to);
  expect(screen.getByLabelText('Return context')).toHaveTextContent(JSON.stringify(state));
});

it('leaves an unowned or missing selected case unavailable instead of exposing another mission', async () => {
  rpc.mockImplementation(() => ({ abortSignal: async () => ({ data: [], error: null }) }));
  render(<MemoryRouter initialEntries={['/volunteer/missions?tab=active&case=unowned']}><LiveMissions /></MemoryRouter>);
  expect(await screen.findByText('This mission is no longer available.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Accept mission' })).toBeNull();
  expect(screen.queryByRole('link', { name: /Navigate/ })).toBeNull();
});

it('does not rewrite navigation when an accepted command finishes after leaving Missions', async () => {
 let finish!: (result: {error:null}) => void;
 rpc.mockImplementation((command:string) => command === 'accept_sos_mission' ? new Promise(resolve => { finish=resolve; }) : { abortSignal: async () => ({data:[{reference:'late',emergency:'Late test',people:1,status:'approved'}],error:null}) });
 function Workspace({show}:{show:boolean}) { const location=useLocation(); return <><output aria-label="Current URL">{location.pathname+location.search}</output>{show && <LiveMissions />}</>; }
 const view=render(<MemoryRouter initialEntries={['/volunteer/missions?tab=available&case=late']}><Workspace show /></MemoryRouter>);
 await userEvent.click(await screen.findByRole('button',{name:'Accept mission'}));
 view.rerender(<MemoryRouter initialEntries={['/volunteer/missions?tab=available&case=late']}><Workspace show={false} /></MemoryRouter>);
 await act(async()=>finish({error:null}));
 expect(screen.getByLabelText('Current URL')).toHaveTextContent('/volunteer/missions?tab=available&case=late');
});

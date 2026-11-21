import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { HomeHeader } from "./HomeHeader";
import { locateForecastTown } from '../../pages/citizen/locateForecastTown';
vi.mock('../../pages/citizen/locateForecastTown', () => ({ locateForecastTown: vi.fn() }));
afterEach(() => { localStorage.clear(); vi.resetAllMocks(); });

function CurrentQuery() {
  return <output>{useLocation().search}</output>;
}

it("lists all verified places in A–Z order and updates the selected area from search", async () => {
  const user = userEvent.setup();
  render(<StrictMode><MemoryRouter initialEntries={["/?area=Subang+Jaya&from=map"]}>
    <HomeHeader onMenu={vi.fn()} expanded={false} menuRef={{ current: null }} />
    <CurrentQuery />
  </MemoryRouter></StrictMode>);

  await user.click(screen.getByRole("button", { name: /select location.*Subang Jaya/i }));
  const dialog = screen.getByRole("dialog", { name: "Select location" });
  const list = within(dialog).getByRole("list");
  const places = within(list).getAllByRole("button");
  expect(places).toHaveLength(92);
  const names = places.map(place => place.querySelector("strong")?.textContent);
  expect(names).toEqual([...names].sort((a, b) => a!.localeCompare(b!, "en-MY", { numeric: true })));
  expect(within(list).getByRole("button", { name: /Subang Jaya Petaling/i })).toHaveAttribute("aria-current", "true");

  const search = within(dialog).getByRole("searchbox", { name: "Search locations" });
  expect(search).toHaveFocus();
  await user.type(search, "no such place");
  expect(within(dialog).getByText("No matching locations.")).toBeVisible();
  await user.clear(search);
  await user.type(search, "kubu bharu");
  await user.click(within(dialog).getByRole("button", { name: /Kuala Kubu Baharu Hulu Selangor/i }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /select location.*Kuala Kubu Baharu/i })).toHaveFocus();
  expect(screen.getByText("?area=Kuala+Kubu+Baharu&from=map")).toBeInTheDocument();
});
it('selects the resolved current town and keeps the previous selection on failure', async () => {
  localStorage.setItem('rescuflow:forecast-area', 'Klang');
  vi.mocked(locateForecastTown).mockResolvedValueOnce({ area: 'Petaling Jaya', point: { lat: 3.1, lng: 101.6 }, accuracy: 25, observedAt: new Date().toISOString() });
  const user = userEvent.setup(); render(<MemoryRouter><HomeHeader onMenu={vi.fn()} expanded={false} menuRef={{ current: null }} /></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: /Select location/ }));
  await user.click(screen.getByRole('button', { name: 'Use current location' }));
  expect(await screen.findByRole('button', { name: /Current location Petaling Jaya/ })).toBeVisible();
  expect(localStorage.getItem('rescuflow:forecast-area')).toBe('Petaling Jaya');
  vi.mocked(locateForecastTown).mockRejectedValueOnce(new Error('Location permission denied.'));
  await user.click(screen.getByRole('button', { name: /Select location/ }));
  await user.click(screen.getByRole('button', { name: 'Use current location' }));
  expect(await screen.findByText('Location permission denied.')).toBeVisible();
  expect(localStorage.getItem('rescuflow:forecast-area')).toBe('Petaling Jaya');
});
it('does not let late GPS override a manual town choice', async () => {
  localStorage.setItem('rescuflow:forecast-area', 'Klang');
  let resolveGps!: (value: Awaited<ReturnType<typeof locateForecastTown>>) => void;
  vi.mocked(locateForecastTown).mockImplementationOnce(() => new Promise(resolve => { resolveGps = resolve; }));
  const user = userEvent.setup(); render(<MemoryRouter><HomeHeader onMenu={vi.fn()} expanded={false} menuRef={{ current: null }} /></MemoryRouter>);
  await user.click(screen.getByRole('button', { name: /Select location/ }));
  await user.click(screen.getByRole('button', { name: 'Use current location' }));
  await user.type(screen.getByRole('searchbox'), 'Shah Alam');
  await user.click(screen.getByRole('button', { name: 'Shah Alam Petaling' }));
  resolveGps({ area: 'Petaling Jaya', point: { lat: 3.1, lng: 101.6 }, accuracy: 25, observedAt: new Date().toISOString() });
  expect(localStorage.getItem('rescuflow:forecast-area')).toBe('Shah Alam');
});

// Tests for Home Origin.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { expect, it, vi } from "vitest";
import { CitizenHome } from "../citizen/CitizenHome";
import { VolunteerHome } from "../volunteer/VolunteerHome";

vi.mock("../../app/context", () => ({
  useSession: () => ({ session: { uid: "TEST-owner" } }),
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Map boundary</div>,
}));
vi.mock("../citizen/LocationForecast", () => ({
  LocationForecast: () => <h2>Forecast</h2>,
  LocationForecastPanel: () => <h2>Forecast</h2>,
}));
vi.mock("../citizen/NearbyTownReadings", () => ({
  useTownObservations: () => undefined,
}));
const awareness = {
  load: async () => ({
    awareness: { status: "unavailable" as const },
    request: { status: "empty" as const },
  }),
};
const missions = {
  load: async () => ({
    status: "ready" as const,
    available: null,
    activeMission: null,
  }),
  setAvailability: vi.fn(),
};
// Handles Destination for this feature.
function Destination() {
  const { state } = useLocation();
  return <p>Source entry: {state?.returnKey ?? "missing"}</p>;
}
it.each([
  [false, /^SOS$/],
  [false, /^Alarm/],
  [false, /^Map$/],
  [false, /^Preparedness/],
  [true, /^Safety Guide$/],
  [true, /^My Missions$/],
  [true, /^View All Cases$/],
  [true, /^View live map$/],
] as const)(
  "carries the originating Home entry on volunteer=%s link %s",
  async (volunteer, name) => {
    const path = volunteer ? "/volunteer/home" : "/";
    render(
      <MemoryRouter initialEntries={[{ pathname: path, key: "home-entry" }]}>
        <Routes>
          <Route
            path={path}
            element={
              volunteer ? (
                <VolunteerHome
                  dataSource={missions}
                  awarenessSource={awareness}
                />
              ) : (
                <CitizenHome dataSource={awareness} />
              )
            }
          />
          <Route path="*" element={<Destination />} />
        </Routes>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("link", { name }));
    expect(await screen.findByText("Source entry: home-entry")).toBeVisible();
  },
);

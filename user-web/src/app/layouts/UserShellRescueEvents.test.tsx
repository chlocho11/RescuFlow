// Tests for User Shell Rescue Events.
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { UserShell } from "./UserShell";
import {
  trackingSource,
  type TrackingSnapshot,
} from "../../pages/citizen/trackingData";
const identity = vi.hoisted(() => ({ uid: "citizen", role: "citizen" }));
vi.mock("../context", () => ({
  useSession: () => ({ session: identity, clear: () => {}, signOut: vi.fn() }),
}));
vi.mock("../homeScroll", () => ({ useHomeScroll: () => {} }));
vi.mock("../../lib/firebase", () => ({
  auth: { currentUser: { uid: "citizen" } },
}));
vi.mock("../../pages/citizen/trackingData", () => ({
  trackingSource: { load: vi.fn() },
  trackingUpdateIntervalMs: 5000,
}));

vi.mock("../../components/navigation/SideNavigation", () => ({
  SideNavigation: () => null,
}));
vi.mock("../../pages/citizen/WeatherWarningNotice", () => ({
  WeatherWarningNotice: () => null,
}));
vi.mock("../../lib/WeatherPushPreferenceSync", () => ({
  WeatherPushPreferenceSync: () => null,
}));
vi.mock("../../lib/weatherPreferenceSyncState", () => ({
  useWeatherSyncState: () => undefined,
  retryWeatherPreferenceSync: vi.fn(),
}));
vi.mock("../../components/ui", () => ({ Feedback: () => null }));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});
it("keeps public Home available to a Volunteer without starting Citizen tracking", async () => {
  identity.role = "volunteer";
  try {
    vi.mocked(trackingSource.load).mockClear();
    render(
      <MemoryRouter>
        <Routes>
          <Route element={<UserShell />}>
            <Route index element={<p>Public conditions</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Public conditions")).toBeVisible();
    expect(screen.getByRole("link", { name: "Alerts" })).toHaveAttribute(
      "href",
      "/volunteer/alerts",
    );
    expect(screen.queryByRole("link", { name: "SOS" })).toBeNull();
    expect(trackingSource.load).not.toHaveBeenCalled();
  } finally {
    identity.role = "citizen";
  }
});
it("announces a new SOS event and updates both navigation counts while Track is absent", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  const play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockRejectedValue(new DOMException("Autoplay blocked", "NotAllowedError"));
  // Handles ready for this feature.
  const ready = (labels: string[]): TrackingSnapshot => ({
    status: "ready",
    records: [
      {
        reference: "TEST-ONLY",
        status: "Assigned",
        title: "Test",
        area: "Test",
        submittedAt: "2026-11-22T00:00:00Z",
        original: {
          people: 1,
          emergency: "Test",
          waterLevel: "",
          extraHelp: [],
          description: "",
        },
        history: labels.map((label, i) => ({
          label,
          at: `2026-11-22T00:0${i}:00Z`,
        })),
      },
    ],
  });
  vi.mocked(trackingSource.load)
    .mockResolvedValueOnce(ready(["Approved"]))
    .mockResolvedValue(ready(["Approved", "Assigned"]));
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<UserShell />}>
          <Route index element={<p>Home content; Track closed</p>} />
          <Route path="alerts/:id" element={<p>Alert details</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  await act(async () => {});
  expect(screen.queryByRole("status", { name: "New SOS update" })).toBeNull();
  expect(
    screen.getByRole("link", { name: "Alerts, 1 unread updates" }),
  ).toBeInTheDocument();
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  expect(
    screen.getByRole("status", { name: "New SOS update" }),
  ).toHaveTextContent("A Volunteer accepted your SOS.");
  expect(play).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("link", { name: "Alerts, 2 unread updates" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Track, 1 updated requests" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Home content; Track closed")).toBeInTheDocument();
});

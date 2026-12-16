// Tests for Official Weather Warnings.
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { OfficialWeatherWarnings } from "./OfficialWarningAlerts";
import { useOfficialWeatherWarnings } from "./useOfficialWeatherWarnings";
import { Alerts } from "./Alerts";
import { saveForecastArea } from "./selectedForecastArea";
import type { HomeArea } from "./homeAreas";

vi.mock("../../app/context", () => ({
  useSession: () => ({ session: null }),
  useScenario: () => ({ notifications: [], requests: [] }),
}));
vi.mock("./RainAdvisories", () => ({
  useRainAdvisories: () => [],
  RainAdvisories: () => null,
}));
vi.mock("./notificationData", async (original) => ({
  ...(await original<typeof import("./notificationData")>()),
  notificationSource: {
    load: async () => ({
      status: "ready",
      records: [
        {
          id: "test-sos",
          kind: "rescue",
          title: "TEST ONLY SOS approved",
          detail: "Controlled test",
          at: "2026-11-21T06:45:00Z",
          read: false,
        },
        {
          id: "sample-warning",
          kind: "warning",
          title: "Old sample weather",
          sample: true,
          at: "2026-10-26T00:00:00Z",
        },
      ],
    }),
    markRead: vi.fn(),
  },
}));
const now = Date.parse("2026-11-21T15:00:00+08:00");
const warning = {
  title: "THUNDERSTORMS WARNING",
  detail: "TEST ONLY: Selangor (Petaling)",
  issuedAt: "2026-11-21T14:30:00+08:00",
  validFrom: "2026-11-21T14:00:00+08:00",
  validTo: "2026-11-21T18:00:00+08:00",
};
it("opens real warnings from Volunteer Nearby without loading Citizen or scenario SOS updates", async () => {
  setup();
  render(
    <MemoryRouter initialEntries={["/volunteer/alerts?area=Subang%20Jaya"]}>
      <Alerts />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  expect(screen.queryByText("Old sample weather")).toBeNull();
  expect(screen.queryByText("TEST ONLY SOS approved")).toBeNull();
});
// Handles setup for this feature.
function setup() {
  vi.setSystemTime(now);
  vi.stubEnv("VITE_SUPABASE_URL", "https://weather.example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
  const fetcher = vi.fn(async () =>
    Response.json([
      {
        warnings_fetched_at: new Date(now).toISOString(),
        selangor_warnings: [warning, warning],
      },
    ]),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
// Handles Feed for this feature.
function Feed({ area }: { area: HomeArea }) {
  const result = useOfficialWeatherWarnings(area);
  return (
    <OfficialWeatherWarnings
      area={area}
      feed={result.feed}
      onRetry={result.retry}
    />
  );
}
it("shows one official card with a compact update time and MYT validity, then removes it on district change", async () => {
  setup();
  const { rerender } = render(<Feed area="Subang Jaya" />);
  expect(
    await screen.findByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  expect(
    screen.getAllByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toHaveLength(1);
  expect(screen.getByText(/Valid until.*6:00 pm/)).toBeVisible();
  expect(screen.getByText(/Last updated:/)).toBeVisible();
  expect(screen.queryByRole("link", { name: /MET Malaysia/ })).toBeNull();
  expect(screen.queryByText(/MET Malaysia|data\.gov\.my/)).toBeNull();
  rerender(<Feed area="Kajang" />);
  expect(
    screen.queryByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeNull();
  expect(await screen.findByText("No active official warnings.")).toBeVisible();
});
it("expires displayed warnings at the validity boundary without needing another request", async () => {
  const fetcher = setup();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  fetcher.mockImplementation(async () =>
    Response.json([
      {
        warnings_fetched_at: new Date(now).toISOString(),
        selangor_warnings: [
          { ...warning, validTo: new Date(now + 1000).toISOString() },
        ],
      },
    ]),
  );
  await act(async () => {
    render(<Feed area="Subang Jaya" />);
  });
  expect(
    screen.getByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1001);
  });
  expect(
    screen.queryByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeNull();
  expect(fetcher).toHaveBeenCalledOnce();
});
it("suppresses stale warnings and shows an unavailable check without fabricating an all-clear", async () => {
  const fetcher = setup();
  fetcher.mockImplementation(async () =>
    Response.json([
      {
        warnings_fetched_at: new Date(now - 30 * 60000).toISOString(),
        selangor_warnings: [warning],
      },
    ]),
  );
  const { unmount } = render(<Feed area="Subang Jaya" />);
  expect(await screen.findByText(/out of date/)).toBeVisible();
  expect(
    screen.queryByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeNull();
  unmount();
  fetcher.mockImplementation(async () => new Response(null, { status: 503 }));
  render(<Feed area="Subang Jaya" />);
  expect(await screen.findByText(/warning check is unavailable/)).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Retry official warnings" }),
  ).toBeVisible();
});
it("shows official warnings alongside SOS updates and excludes development weather samples", async () => {
  setup();
  render(
    <MemoryRouter initialEntries={["/alerts?area=Subang%20Jaya"]}>
      <Alerts />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  expect(
    await screen.findByRole("heading", { name: "TEST ONLY SOS approved" }),
  ).toBeVisible();
  expect(screen.queryByText("Old sample weather")).toBeNull();
  await waitFor(() =>
    expect(screen.queryByText("No notifications yet")).toBeNull(),
  );
});
it("replaces the same warning during polling rather than appending duplicate cards", async () => {
  const fetcher = setup();
  vi.useFakeTimers();
  vi.setSystemTime(now);
  await act(async () => {
    render(<Feed area="Subang Jaya" />);
  });
  expect(
    screen.getAllByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toHaveLength(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(60000);
  });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(
    screen.getAllByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toHaveLength(1);
});
it("ignores a late response for the previous town after switching districts", async () => {
  const fetcher = setup();
  let resolveFirst!: (response: Response) => void;
  fetcher.mockImplementationOnce(
    () =>
      new Promise<Response>((resolve) => {
        resolveFirst = resolve;
      }),
  );
  const { rerender } = render(<Feed area="Subang Jaya" />);
  rerender(<Feed area="Kajang" />);
  await screen.findByText("No active official warnings.");
  await act(async () => {
    resolveFirst(
      Response.json([
        {
          warnings_fetched_at: new Date(now).toISOString(),
          selangor_warnings: [warning],
        },
      ]),
    );
  });
  expect(
    screen.queryByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeNull();
});

it("refreshes all mounted warning consumers from one public provider request without clearing the current card", async () => {
  const fetcher = setup();
  render(
    <>
      <Feed area="Subang Jaya" />
      <Feed area="Klang" />
    </>,
  );
  expect(
    await screen.findByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  let resolve!: (value: Response) => void;
  fetcher.mockImplementationOnce(
    () =>
      new Promise<Response>((done) => {
        resolve = done;
      }),
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Refresh latest" })[0]);
  expect(
    screen.getByRole("heading", { name: "THUNDERSTORMS WARNING" }),
  ).toBeVisible();
  expect(screen.getAllByRole("button", { name: "Refreshing…" })).toHaveLength(
    2,
  );
  await act(async () =>
    resolve(
      Response.json([
        {
          warning_issue: {
            title_en: "Thunderstorms Warning",
            issued: "2026-11-21T14:30:00",
          },
          text_en: "TEST ONLY Selangor (Klang)",
          valid_from: "2026-11-21T14:00:00",
          valid_to: "2026-11-21T18:00:00",
        },
      ]),
    ),
  );
  expect(fetcher).toHaveBeenCalledWith(
    "https://api.data.gov.my/weather/warning/?limit=100",
    expect.objectContaining({ cache: "no-store" }),
  );
  expect(
    await screen.findByRole("heading", { name: "Thunderstorms Warning" }),
  ).toBeVisible();
  expect(
    screen.getAllByRole("button", { name: "Refresh latest" }),
  ).toHaveLength(2);
});

it("shows only current warnings after expiry and an empty manual refresh", async () => {
  const fetcher = setup();
  const initial = now + 86400000;
  vi.setSystemTime(initial);
  const cachedWarning = {
    ...warning,
    title: "THUNDERSTORMS WARNING · TEST ONLY cached",
    validTo: new Date(initial + 1000).toISOString(),
  };
  fetcher.mockResolvedValueOnce(
    Response.json([
      {
        warnings_fetched_at: new Date(initial).toISOString(),
        selangor_warnings: [cachedWarning, cachedWarning],
      },
    ]),
  );
  render(<Feed area="Subang Jaya" />);
  expect(
    await screen.findByRole("heading", { name: cachedWarning.title }),
  ).toBeVisible();
  vi.setSystemTime(initial + 61000);
  fetcher.mockResolvedValueOnce(Response.json([]));
  fireEvent.click(screen.getByRole("button", { name: "Refresh latest" }));
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Refresh latest" }),
    ).toBeEnabled(),
  );
  expect(
    screen.queryByRole("heading", { name: cachedWarning.title }),
  ).toBeNull();
  expect(screen.getByText("No active official warnings.")).toBeVisible();
  expect(screen.queryByText("Previous warnings")).toBeNull();
  expect(screen.queryByText(cachedWarning.title)).toBeNull();
});

it("puts official danger and severe headlines ahead of unranked warnings", () => {
  const titles = [
    "Thunderstorms warning",
    "Continuous rain (Buruk)",
    "Continuous rain (Danger)",
  ];
  const entries = titles.map((title) => ({ ...warning, id: title, title }));
  render(
    <OfficialWeatherWarnings
      area="Klang"
      feed={{ status: "ready", entries }}
      onRetry={() => {}}
    />,
  );
  const active = screen.getByRole("list", {
    name: "Active official weather warnings",
  });
  expect(
    Array.from(active.querySelectorAll("h3"), (heading) => heading.textContent),
  ).toEqual([titles[2], titles[1], titles[0]]);
});

it("shows active warnings for the town chosen on Home and skips archived warnings", async () => {
  const fetcher = setup();
  const ended = "2026-11-21T06:55:00.000Z";
  fetcher.mockImplementation(async () =>
    Response.json([
      {
        warnings_fetched_at: new Date(now).toISOString(),
        selangor_warnings: [warning],
        previous_selangor_warnings: [
          { ...warning, validTo: ended },
          {
            ...warning,
            title: "CONTINUOUS RAIN WARNING",
            detail: "Selangor (Klang)",
            validTo: ended,
          },
        ],
      },
    ]),
  );
  saveForecastArea("Subang Jaya");
  try {
    render(
      <MemoryRouter>
        <Alerts />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: warning.title }),
    ).toBeVisible();
    expect(screen.queryByText("Previous warnings")).toBeNull();
    act(() => saveForecastArea("Klang"));
    expect(
      await screen.findByText("No active official warnings."),
    ).toBeVisible();
    expect(screen.queryByText("Previous warnings")).toBeNull();
    expect(screen.queryByText(/continuous rain warning/i)).toBeNull();
  } finally {
    localStorage.removeItem("rescuflow:forecast-area");
  }
});

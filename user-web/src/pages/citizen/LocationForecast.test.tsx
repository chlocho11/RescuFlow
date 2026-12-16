// Tests for Location Forecast.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { HomeHeader } from "../../components/navigation/HomeHeader";
import { CitizenHome } from "./CitizenHome";
import { LocationForecast } from "./LocationForecast";

vi.mock("../../app/context", () => ({ useSession: () => ({ session: null }) }));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => null,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("shows the actual remaining hours, retained-data failure and retry after an elapsed refresh", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-22T00:30:00Z"));
  vi.stubEnv("VITE_SUPABASE_URL", "https://forecast.example.test");
  const response = {
    area: "Subang Jaya",
    stale: false,
    fetchedAt: Date.now(),
    days: [],
    hours: Array.from({ length: 24 }, (_, i) => ({
      at: new Date(Date.UTC(2026, 10, 22, 1 + i)).toISOString(),
      temperature: 26,
      code: 61,
      probability: 80,
      rain: 1,
      showers: 0,
    })),
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(response))
      .mockRejectedValue(new Error("offline")),
  );
  render(<LocationForecast area="Subang Jaya" />);
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByText(/Next 24 hours/)).toBeVisible();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30 * 60000);
  });
  expect(screen.getByText(/Next 23 hours/)).toBeVisible();
  expect(screen.getByText(/Forecast refresh failed/)).toBeVisible();
  expect(screen.getByText(/It may be out of date/)).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Try forecast again" }),
  ).toBeEnabled();
});

it("shows 24 hours, rain chances and seven days for each location selected on Citizen Home", async () => {
  vi.setSystemTime(new Date("2026-11-09T06:30:00Z"));
  vi.stubEnv("DEV", false);
  vi.stubEnv("VITE_SUPABASE_URL", "https://forecast.example.test");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-key");
  const hours = Array.from({ length: 25 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 9, 14 + i)).toISOString().slice(0, 16),
  );
  const days = Array.from(
    { length: 7 },
    (_, i) => `2026-11-${9 + i < 10 ? "0" : ""}${9 + i}`,
  );
  const forecast = vi.fn(async (url: string) => {
    const request = new URL(url);
    if (request.pathname.startsWith("/rest/"))
      return Response.json([
        {
          forecast: [],
          warnings_fetched_at: "2026-11-09T06:29:00Z",
          selangor_warnings: [
            {
              title: "Thunderstorms Warning",
              detail: "Selangor (Petaling)",
              districts: ["Petaling"],
              issuedAt: "2026-11-09T14:00:00+08:00",
              validFrom: "2026-11-09T14:00:00+08:00",
              validTo: "2026-11-09T17:00:00+08:00",
            },
          ],
        },
      ]);
    expect(request.origin).toBe("https://forecast.example.test");
    expect(request.pathname).toBe("/functions/v1/location-forecast");
    const area = request.searchParams.get("area");
    expect(area === "Subang Jaya" || area === "Kuala Lumpur").toBe(true);
    const kl = area === "Kuala Lumpur";
    return Response.json({
      area,
      stale: false,
      fetchedAt: Date.now(),
      hours: hours.slice(1).map((at, index) => ({
        at: `${at}+08:00`,
        temperature: kl ? 26 : 29,
        code: [61, 65, 95][index % 3],
        probability: kl ? 72 : 45,
        rain: 1,
        showers: 0.5,
      })),
      days: days.map((date, index) => ({
        date,
        low: 24,
        high: 31,
        code: [80, 82, 97][index % 3],
      })),
    });
  });
  vi.stubGlobal("fetch", forecast);
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <HomeHeader
        onMenu={vi.fn()}
        expanded={false}
        menuRef={{ current: null }}
      />
      <CitizenHome />
    </MemoryRouter>,
  );
  expect(await screen.findByText(/Next 24 hours.*Subang Jaya/)).toBeVisible();
  expect(
    within(
      await screen.findByRole("list", { name: "Hourly forecast" }),
    ).getAllByRole("listitem"),
  ).toHaveLength(24);
  const hourly = within(screen.getByRole("list", { name: "Hourly forecast" }));
  expect(hourly.getAllByRole("img", { name: "Rain" })[0]).toHaveAttribute(
    "src",
    expect.stringContaining("/weather-icons/rain.png"),
  );
  expect(hourly.getAllByRole("img", { name: "Heavy rain" })[0]).toHaveAttribute(
    "src",
    expect.stringContaining("/weather-icons/heavy-rain.png"),
  );
  expect(
    hourly.getAllByRole("img", { name: "Thunderstorm" })[0],
  ).toHaveAttribute("src", expect.stringContaining("/weather-icons/storm.png"));
  expect(
    within(screen.getByRole("list", { name: "Hourly forecast" })).getAllByText(
      "1.5 mm",
    ),
  ).toHaveLength(24);
  expect(
    await screen.findByRole("heading", { name: "Weather warnings" }),
  ).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Warnings" })).getByText(
      /MET Malaysia/,
    ),
  ).toBeVisible();
  expect(
    within(
      screen.getByRole("list", { name: "Chance of rain by hour" }),
    ).getAllByText("45%"),
  ).toHaveLength(24);
  await user.click(screen.getByText("7-day forecast"));
  expect(
    within(screen.getByRole("list", { name: "Daily forecast" })).getAllByRole(
      "listitem",
    ),
  ).toHaveLength(4);
  const daily = within(screen.getByRole("list", { name: "Daily forecast" }));
  for (const name of ["rain", "heavy-rain", "storm"]) {
    expect(
      daily
        .getAllByRole("listitem")
        .some((row) =>
          row
            .querySelector("img")
            ?.getAttribute("src")
            ?.endsWith(`/weather-icons/${name}.png`),
        ),
    ).toBe(true);
  }
  await user.click(screen.getByRole("button", { name: "Show more" }));
  expect(
    within(screen.getByRole("list", { name: "Daily forecast" })).getAllByRole(
      "listitem",
    ),
  ).toHaveLength(7);

  await user.type(screen.getByRole("searchbox"), "Kuala Lumpur");
  await user.click(
    screen.getByRole("button", { name: /Kuala Lumpur.*Federal Territory/i }),
  );
  expect(await screen.findByText(/Next 24 hours.*Kuala Lumpur/)).toBeVisible();
  expect(await screen.findAllByText("26°C")).toHaveLength(24);
  expect(
    within(
      screen.getByRole("list", { name: "Chance of rain by hour" }),
    ).getAllByText("72%"),
  ).toHaveLength(24);
  expect(await screen.findByText("No active official warnings.")).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Warnings" })).queryByText(
      "Thunderstorms Warning",
    ),
  ).not.toBeInTheDocument();
  expect(
    forecast.mock.calls.filter(([url]) => url.includes("/functions/")),
  ).toHaveLength(2);
});

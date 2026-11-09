import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { HomeHeader } from "../../components/navigation/HomeHeader";
import { CitizenHome } from "./CitizenHome";
import { homeAreas } from "./homeAreas";

vi.mock("../../app/context", () => ({ useSession: () => ({ session: null }) }));
vi.mock("../../components/maps/GoogleBasemap", () => ({ GoogleBasemap: () => null }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("shows 24 hours, rain chances and seven days for each location selected on Citizen Home", async () => {
  vi.setSystemTime(new Date("2026-11-09T06:30:00Z"));
  vi.stubEnv("DEV", false);
  vi.stubEnv("VITE_SUPABASE_URL", "");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
  const hours = Array.from({ length: 25 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 9, 14 + i)).toISOString().slice(0, 16));
  const days = Array.from({ length: 7 }, (_, i) => `2026-11-${9 + i < 10 ? "0" : ""}${9 + i}`);
  const forecast = vi.fn(async (url: string) => {
    const params = new URL(url).searchParams;
    expect(params.get("timezone")).toBe("Asia/Kuala_Lumpur");
    expect(params.get("forecast_hours")).toBe("25");
    const kl = params.get("latitude") === String(homeAreas["Kuala Lumpur"].lat);
    const fill = (value: number) => hours.map(() => value);
    return Response.json({
      timezone: "Asia/Kuala_Lumpur", utc_offset_seconds: 28800,
      hourly: { time: hours, temperature_2m: fill(kl ? 26 : 29), weather_code: fill(61), precipitation_probability: fill(kl ? 72 : 45), rain: fill(1), showers: fill(0.5) },
      daily: { time: days, temperature_2m_min: days.map(() => 24), temperature_2m_max: days.map(() => 31), weather_code: days.map(() => 80) },
    });
  });
  vi.stubGlobal("fetch", forecast);
  const user = userEvent.setup();
  render(<MemoryRouter>
    <HomeHeader onMenu={vi.fn()} expanded={false} menuRef={{ current: null }} />
    <CitizenHome />
  </MemoryRouter>);
  expect(await screen.findByText(/Next 24 hours.*Subang Jaya/)).toBeVisible();
  expect(within(await screen.findByRole("list", { name: "Hourly forecast" })).getAllByRole("listitem")).toHaveLength(24);
  expect(within(screen.getByRole("list", { name: "Chance of rain by hour" })).getAllByText("45%")).toHaveLength(24);
  await user.click(screen.getByText("7-day forecast"));
  expect(within(screen.getByRole("list", { name: "Daily forecast" })).getAllByRole("listitem")).toHaveLength(7);

  await user.click(screen.getByRole("button", { name: /select location.*Subang Jaya/i }));
  await user.type(screen.getByRole("searchbox"), "Kuala Lumpur");
  await user.click(screen.getByRole("button", { name: /Kuala Lumpur Federal Territory/i }));
  expect(await screen.findByText(/Next 24 hours.*Kuala Lumpur/)).toBeVisible();
  expect(await screen.findAllByText("26°C")).toHaveLength(24);
  expect(within(screen.getByRole("list", { name: "Chance of rain by hour" })).getAllByText("72%")).toHaveLength(24);
  expect(forecast).toHaveBeenCalledTimes(2);
});

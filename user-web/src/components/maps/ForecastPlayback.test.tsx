// Tests for Forecast Playback.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ForecastPlayback } from "./ForecastPlayback";
import type { RainForecastState } from "./rainForecast";

const ready: RainForecastState = {
  status: "ready",
  times: ["2026-11-21T07:00:00Z", "2026-11-21T08:00:00Z"],
  index: 0,
  playing: false,
  loadingTiles: false,
  runAt: "2026-11-21T00:00:00Z",
  updatedAt: "2026-11-21T06:00:00Z",
  reading: { lat: 3.1, lng: 101.6, value: 0 },
};
// Handles handlers for this feature.
const handlers = () => ({
  onHour: vi.fn(),
  onPlaying: vi.fn(),
  onRetry: vi.fn(),
  onClose: vi.fn(),
});

it("labels forecast times in MYT, keeps zero rainfall and separates the forecast source from radar", () => {
  render(<ForecastPlayback state={ready} {...handlers()} />);
  expect(
    screen.getByRole("region", { name: "Rain forecast playback" }),
  ).toHaveTextContent(/forecast/i);
  expect(screen.getByRole("slider", { name: "Forecast hour" })).toHaveAttribute(
    "aria-valuetext",
    expect.stringContaining("3:00 pm"),
  );
  expect(screen.getByText(/0\.00 mm\/h/)).toBeVisible();
  expect(screen.getByRole("link", { name: /Open-Meteo/ })).toHaveAttribute(
    "href",
    "https://open-meteo.com/",
  );
  expect(screen.queryByText(/RainViewer/)).toBeNull();
});
it("sends hourly selection and reload actions to the controller", () => {
  const actions = handlers();
  render(<ForecastPlayback state={ready} {...actions} />);
  fireEvent.change(screen.getByRole("slider", { name: "Forecast hour" }), {
    target: { value: "1" },
  });
  expect(actions.onHour).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByRole("button", { name: "Reload forecast" }));
  expect(actions.onRetry).toHaveBeenCalledOnce();
});
it("distinguishes loading, missing readings, stale data and source failure", () => {
  const actions = handlers();
  const { rerender } = render(<ForecastPlayback state={null} {...actions} />);
  expect(screen.getByRole("status")).toHaveTextContent("Loading");
  expect(screen.getByRole("slider", { name: "Forecast hour" })).toBeDisabled();
  rerender(
    <ForecastPlayback
      state={{
        ...ready,
        stale: true,
        reading: { lat: 3, lng: 101, value: null },
      }}
      {...actions}
    />,
  );
  expect(screen.getByText(/Rainfall unavailable at this point/)).toBeVisible();
  expect(screen.getByText(/out of date/i)).toBeVisible();
  rerender(
    <ForecastPlayback
      state={{
        ...ready,
        status: "error",
        error: "Forecast service unavailable",
      }}
      {...actions}
    />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Forecast service unavailable",
  );
  fireEvent.click(screen.getByRole("button", { name: "Retry forecast" }));
  expect(actions.onRetry).toHaveBeenCalledOnce();
});

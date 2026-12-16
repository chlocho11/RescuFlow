// Tests for Emergency Alarm.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { EmergencyAlarm } from "./EmergencyAlarm";
it("does not play until tapped and stops when leaving the page", async () => {
  const player = { start: vi.fn().mockResolvedValue(true), stop: vi.fn() };
  const { unmount } = render(
    <MemoryRouter>
      <EmergencyAlarm player={player} />
    </MemoryRouter>,
  );
  expect(player.start).not.toHaveBeenCalled();
  expect(screen.getByText(/Does not send an SOS/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Sound alarm" }));
  expect(
    await screen.findByRole("button", { name: "Stop alarm" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Stop alarm" }));
  expect(player.stop).toHaveBeenCalledOnce();
  unmount();
  expect(player.stop).toHaveBeenCalledTimes(2);
});
it("keeps Stop available during audio startup and ignores late playback results", async () => {
  let resolve!: (value: boolean) => void;
  const player = {
    start: vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        }),
    ),
    stop: vi.fn(),
  };
  render(
    <MemoryRouter>
      <EmergencyAlarm player={player} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Sound alarm" }));
  await userEvent.click(screen.getByRole("button", { name: "Stop alarm" }));
  await act(async () => resolve(true));
  expect(
    screen.getByRole("button", { name: "Sound alarm" }),
  ).toBeInTheDocument();
});
it("shows playback failure without claiming the alarm is sounding", async () => {
  const player = {
    start: vi.fn().mockRejectedValue(new Error("blocked")),
    stop: vi.fn(),
  };
  render(
    <MemoryRouter>
      <EmergencyAlarm player={player} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Sound alarm" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not play");
  expect(screen.queryByText("Alarm is sounding")).not.toBeInTheDocument();
});
it("stops on pagehide", async () => {
  const player = { start: vi.fn().mockResolvedValue(true), stop: vi.fn() };
  render(
    <MemoryRouter>
      <EmergencyAlarm player={player} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Sound alarm" }));
  fireEvent(window, new Event("pagehide"));
  expect(player.stop).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("button", { name: "Sound alarm" }),
  ).toBeInTheDocument();
});

it("stops audio when the tab becomes hidden", async () => {
  const player = { start: vi.fn().mockResolvedValue(true), stop: vi.fn() };
  render(
    <MemoryRouter>
      <EmergencyAlarm player={player} />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Sound alarm" }));
  const visibility = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  expect(player.stop).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("button", { name: "Sound alarm" }),
  ).toBeInTheDocument();
  visibility.mockRestore();
});

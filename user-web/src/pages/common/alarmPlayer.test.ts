// Tests for alarm Player.
import { expect, it, vi } from "vitest";
import { createAlarmPlayer } from "./alarmPlayer";
it("does not start an oscillator when stopped during an outstanding resume", async () => {
  let resumed!: () => void;
  const oscillator = {
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
    connect: vi.fn(),
    frequency: { setValueAtTime: vi.fn() },
  };
  const context = {
    state: "running",
    currentTime: 0,
    destination: {},
    resume: () =>
      new Promise<void>((done) => {
        resumed = done;
      }),
    close: vi.fn().mockResolvedValue(undefined),
    createOscillator: vi.fn(() => oscillator),
    createGain: () => ({
      gain: { value: 0 },
      connect: vi.fn(),
      disconnect: vi.fn(),
    }),
  };
  const player = createAlarmPlayer(() => context as unknown as AudioContext);
  const started = player.start();
  player.stop();
  resumed();
  expect(await started).toBe(false);
  expect(oscillator.start).not.toHaveBeenCalled();
  expect(context.close).toHaveBeenCalled();
});
it("rejects unsupported browser audio", async () => {
  const player = createAlarmPlayer(() => {
    throw new Error("Unsupported");
  });
  await expect(player.start()).rejects.toThrow("Unsupported");
});

it("releases the audio nodes and tone timer on Stop", async () => {
  vi.useFakeTimers();
  const oscillator = {
    start: vi.fn(),
    stop: vi.fn(),
    disconnect: vi.fn(),
    connect: vi.fn(),
    frequency: { setValueAtTime: vi.fn() },
  };
  const gain = { gain: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() };
  const context = {
    state: "running",
    currentTime: 0,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
    createOscillator: () => oscillator,
    createGain: () => gain,
  };
  try {
    const player = createAlarmPlayer(() => context as unknown as AudioContext);
    expect(await player.start()).toBe(true);
    vi.advanceTimersByTime(500);
    expect(oscillator.frequency.setValueAtTime).toHaveBeenLastCalledWith(
      880,
      0,
    );
    player.stop();
    const calls = oscillator.frequency.setValueAtTime.mock.calls.length;
    vi.advanceTimersByTime(1000);
    expect(oscillator.frequency.setValueAtTime).toHaveBeenCalledTimes(calls);
    expect(oscillator.stop).toHaveBeenCalledOnce();
    expect(gain.disconnect).toHaveBeenCalledOnce();
    expect(context.close).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

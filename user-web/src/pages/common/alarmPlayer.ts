// Logic and data helpers for alarm Player.
// Local audio only: no SOS, backend command, volume override or background guarantee.
export interface AlarmPlayer {
  start(onInterrupted?: () => void): Promise<boolean>;
  stop(): void;
}
// Handles create Alarm Player for this feature.
export function createAlarmPlayer(
  makeContext: () => AudioContext = () => {
    if (!window.AudioContext) throw new Error("Browser audio is unavailable.");
    return new window.AudioContext();
  },
): AlarmPlayer {
  let context: AudioContext | undefined,
    oscillator: OscillatorNode | undefined,
    gain: GainNode | undefined;
  let timer: ReturnType<typeof setInterval> | undefined,
    version = 0,
    playing = false;
  // Handles stop for this feature.
  function stop() {
    version++;
    playing = false;
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
    const oldContext = context;
    context = undefined;
    if (oldContext) oldContext.onstatechange = null;
    if (oscillator) {
      try {
        oscillator.stop();
      } catch {
        /* Already stopped. */
      }
      oscillator.disconnect();
    }
    oscillator = undefined;
    gain?.disconnect();
    gain = undefined;
    if (oldContext) void oldContext.close().catch(() => {});
  }
  return {
    stop,
    async start(onInterrupted) {
      stop();
      const currentVersion = version;
      const next = makeContext();
      context = next;
      try {
        // Resume is called directly from the user's Sound alarm action.
        await next.resume();
        if (currentVersion !== version) return false;
        if (next.state !== "running") throw new Error("Audio could not start.");
        oscillator = next.createOscillator();
        gain = next.createGain();
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(660, next.currentTime);
        gain.gain.value = 0.16;
        oscillator.connect(gain);
        gain.connect(next.destination);
        oscillator.start();
        playing = true;
        let high = false;
        timer = setInterval(() => {
          high = !high;
          if (context === next && oscillator)
            oscillator.frequency.setValueAtTime(
              high ? 880 : 660,
              next.currentTime,
            );
        }, 500);
        next.onstatechange = () => {
          if (context === next && playing && next.state !== "running") {
            stop();
            onInterrupted?.();
          }
        };
        return true;
      } catch (error) {
        if (currentVersion === version) stop();
        throw error;
      }
    },
  };
}

// UI component for Emergency Alarm.
import { pageReturn, appBackState } from "../../app/navigation";
import { ArrowLeft, Info, Megaphone, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { createAlarmPlayer } from "./alarmPlayer";
import type { AlarmPlayer } from "./alarmPlayer";
// Handles Emergency Alarm for this feature.
export function EmergencyAlarm({
  player: providedPlayer,
}: {
  player?: AlarmPlayer;
}) {
  const location = useLocation();
  const back = pageReturn(
    location.state,
    location.pathname.startsWith("/volunteer/") ? "/volunteer/home" : "/",
    "Home",
  );
  const [localPlayer] = useState(() => createAlarmPlayer());
  const player = providedPlayer || localPlayer;
  const [status, setStatus] = useState<"idle" | "starting" | "playing">("idle");
  const [error, setError] = useState(""),
    [information, setInformation] = useState(false);
  const version = useRef(0);
  useEffect(() => {
    // Handles invalidate for this feature.
    function invalidate() {
      version.current++;
      player.stop();
    }
    // Handles pause for this feature.
    function pause() {
      invalidate();
      setStatus("idle");
    }
    // Handles visibility for this feature.
    function visibility() {
      if (document.hidden) pause();
    }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    return () => {
      invalidate();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
    };
  }, [player]);
  // Handles stop for this feature.
  function stop() {
    version.current++;
    player.stop();
    setStatus("idle");
  }
  // Handles start for this feature.
  async function start() {
    const attempt = ++version.current;
    setError("");
    setStatus("starting");
    try {
      const started = await player.start(() => {
        if (attempt === version.current) {
          version.current++;
          setStatus("idle");
          setError("Audio was interrupted. Tap to try again.");
        }
      });
      if (attempt !== version.current) return;
      setStatus(started ? "playing" : "idle");
    } catch {
      if (attempt === version.current) {
        setStatus("idle");
        setError(
          "Could not play the alarm. Check your device volume and browser sound settings, then try again.",
        );
      }
    }
  }
  const active = status !== "idle";
  return (
    <section className="emergency-alarm-page">
      <header>
        <Link
          to={back.to}
          state={appBackState(location.state)}
          aria-label={`Back to ${back.label}`}
        >
          <ArrowLeft size={22} />
          <span>Home</span>
        </Link>
        <button
          type="button"
          aria-label="About the emergency alarm"
          aria-expanded={information}
          aria-controls="alarm-information"
          onClick={() => setInformation((value) => !value)}
        >
          <Info size={22} />
        </button>
      </header>
      <h1>Emergency alarm</h1>
      <p className="alarm-intro">Sound an alarm to attract nearby attention.</p>
      <button
        type="button"
        className={`alarm-sound-control${active ? " is-playing" : ""}`}
        aria-label={active ? "Stop alarm" : "Sound alarm"}
        onClick={() => (active ? stop() : void start())}
      >
        {active ? (
          <Square size={62} aria-hidden="true" />
        ) : (
          <Megaphone size={84} strokeWidth={1.5} aria-hidden="true" />
        )}
        <span>{active ? "Stop alarm" : "Tap to sound alarm"}</span>
      </button>
      <p className="alarm-playback-status" role="status">
        {status === "starting"
          ? "Starting alarm…"
          : status === "playing"
            ? "Alarm is sounding"
            : "Alarm off"}
      </p>
      {error && (
        <p className="alarm-playback-error" role="alert">
          {error}
        </p>
      )}
      <div className="alarm-guidance">
        <p>Plays on this device. Does not send an SOS.</p>
        <p>
          Check your volume and sound output. Keep this page open; sound stops
          when you leave or hide it.
        </p>
      </div>
      {information && (
        <div id="alarm-information" className="alarm-information">
          <h2>About this alarm</h2>
          <p>
            Sound depends on your device volume, connected headphones and
            browser settings. Silent mode and locked-screen playback are not
            guaranteed.
          </p>
          <p>Use Request rescue to send your emergency details.</p>
        </div>
      )}
    </section>
  );
}

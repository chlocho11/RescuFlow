import { useEffect, useState } from "react";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import "./ShareRescueLocation.css";

export type RescueParticipant = "citizen" | "volunteer";
const sampleInterval = 10_000;

function readPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true, maximumAge: 0, timeout: 8_000,
    });
  });
}

export function ShareRescueLocation({ reference, participant, uid }: {
  reference: string; participant: RescueParticipant; uid: string;
}) {
  const [session, setSession] = useState<string>();
  const [status, setStatus] = useState("");
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    if (!session) return;
    const id = session;
    let disposed = false;
    let timer: number | undefined;
    let busy = false;
    let started = false;
    let startAttempted = false;
    let previousFix = 0;
    let lastWrite = 0;
    let write: Promise<{ data: unknown; error: { code?: string } | null }> | undefined;
    const current = () => !disposed && auth.currentUser?.uid === uid;
    const foreground = () => document.visibilityState === "visible" && navigator.onLine;
    const command = { p_reference: reference, p_participant: participant, p_session: id };

    async function save() {
      if (busy || !current() || !foreground()) return;
      window.clearTimeout(timer);
      busy = true;
      try {
        let fix: GeolocationPosition;
        try {
          fix = await readPosition();
        } catch (issue) {
          if (!current()) return;
          if ((issue as GeolocationPositionError).code === 1) {
            setStatus("Location permission is blocked. Allow it in your browser and try again.");
            setSession(undefined);
          } else {
            setStatus("Waiting for a GPS fix. Keep this screen open.");
          }
          return;
        }
        if (!current() || !foreground()) return;
        if (!Number.isFinite(fix.timestamp) || fix.timestamp <= previousFix || Date.now() - fix.timestamp > 20_000) {
          setStatus("Waiting for a fresh GPS fix.");
          return;
        }
        startAttempted = true;
        lastWrite = Date.now();
        write = Promise.resolve(supabase.rpc("share_sos_live_location", {
          ...command, p_action: started ? "update" : "start",
          p_latitude: fix.coords.latitude, p_longitude: fix.coords.longitude,
          p_accuracy: fix.coords.accuracy, p_observed_at: new Date(fix.timestamp).toISOString(),
        }).abortSignal(AbortSignal.timeout(8_000)));
        const result = await write;
        if (!current()) return;
        if (result.error?.code === "42501" || (!result.error && result.data !== true)) {
          setStatus("Sharing ended. Refresh this case before starting again.");
          setSession(undefined);
        } else if (result.error) {
          setStatus("Location update could not be confirmed. Retrying while this screen is open.");
        } else {
          started = true;
          previousFix = fix.timestamp;
          if (foreground()) setStatus("Location shared with the rescue team.");
        }
      } catch {
        if (current()) setStatus("Location update could not be confirmed. Retrying while this screen is open.");
      } finally {
        busy = false;
        if (current() && foreground()) timer = window.setTimeout(() => void save(), sampleInterval);
      }
    }

    function resume() {
      if (!current()) return;
      window.clearTimeout(timer);
      if (!foreground()) setStatus("Location updates are paused. Keep this screen open and connected.");
      else if (Date.now() - lastWrite >= sampleInterval) void save();
      else timer = window.setTimeout(() => void save(), sampleInterval - (Date.now() - lastWrite));
    }
    resume();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", resume);
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
      void Promise.resolve(write).catch(() => undefined).then(async () => {
        if (!startAttempted) return true;
        if (auth.currentUser?.uid !== uid) return false;
        const result = await supabase.rpc("share_sos_live_location", { ...command, p_action: "stop" })
          .abortSignal(AbortSignal.timeout(8_000));
        return !result.error && result.data === true;
      }).catch(() => false).then(confirmed => {
        setStopping(false);
        if (!confirmed) setStatus("GPS stopped on this device. The last fix will expire automatically.");
        else setStatus(previous => previous === "Stopping location sharing…" ? "Location sharing stopped." : previous);
      });
    };
  }, [session, reference, participant, uid]);

  function toggle() {
    if (session) {
      setStopping(true);
      setStatus("Stopping location sharing…");
      setSession(undefined);
      return;
    }
    if (!window.isSecureContext || !navigator.geolocation || !window.crypto?.randomUUID) {
      setStatus("Location sharing requires a supported browser and a secure connection.");
      return;
    }
    setStatus("Waiting for your location…");
    setSession(crypto.randomUUID());
  }

  return <section className="rf-live-location" aria-label="Live location sharing">
    <h3>Share live location</h3>
    <p>Let the rescue team see your position for this case. Keep this screen open for updates.</p>
    <button type="button" onClick={toggle} disabled={stopping}>{session ? "Stop sharing" : "Share my location"}</button>
    {status && <small role="status">{status}</small>}
  </section>;
}

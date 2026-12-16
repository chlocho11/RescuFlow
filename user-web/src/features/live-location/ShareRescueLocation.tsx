// UI component for Share Rescue Location.
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import "./ShareRescueLocation.css";

export type RescueParticipant = "citizen" | "volunteer";
type LocationTarget = { reference: string; participant: RescueParticipant };
type SharingSession = LocationTarget & { id: string };
const sampleInterval = 10_000;

// Handles read Position for this feature.

function readPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 0,
      timeout: 8_000,
    });
  });
}

// Handles use Rescue Location Session for this feature.

function useRescueLocationSession(uid?: string) {
  const [session, setSession] = useState<SharingSession>();
  const [lastTarget, setLastTarget] = useState<LocationTarget>();
  const [status, setStatus] = useState("");
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    if (!session) return;
    const { id, reference, participant } = session;
    let disposed = false;
    let timer: number | undefined;
    let busy = false;
    let started = false;
    let startAttempted = false;
    let previousFix = 0;
    let lastWrite = 0;
    let write:
      | Promise<{ data: unknown; error: { code?: string } | null }>
      | undefined;
    // Handles current for this feature.
    const current = () => !disposed && auth.currentUser?.uid === uid;
    // Handles foreground for this feature.
    const foreground = () =>
      document.visibilityState === "visible" && navigator.onLine;
    const command = {
      p_reference: reference,
      p_participant: participant,
      p_session: id,
    };

    // Handles save for this feature.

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
            setStatus(
              "Location permission is blocked. Allow it in your browser and try again.",
            );
            setSession(undefined);
          } else {
            setStatus("Waiting for a GPS fix. Keep RescuFlow open.");
          }
          return;
        }
        if (!current() || !foreground()) return;
        if (
          !Number.isFinite(fix.timestamp) ||
          fix.timestamp <= previousFix ||
          Date.now() - fix.timestamp > 20_000
        ) {
          setStatus("Waiting for a fresh GPS fix.");
          return;
        }
        startAttempted = true;
        lastWrite = Date.now();
        write = Promise.resolve(
          supabase
            .rpc("share_sos_live_location", {
              ...command,
              p_action: started ? "update" : "start",
              p_latitude: fix.coords.latitude,
              p_longitude: fix.coords.longitude,
              p_accuracy: fix.coords.accuracy,
              p_observed_at: new Date(fix.timestamp).toISOString(),
            })
            .abortSignal(AbortSignal.timeout(8_000)),
        );
        const result = await write;
        if (!current()) return;
        if (
          result.error?.code === "42501" ||
          (!result.error && result.data !== true)
        ) {
          setStatus("Sharing ended. Refresh this case before starting again.");
          setSession(undefined);
        } else if (result.error) {
          setStatus(
            "Location update could not be confirmed. Retrying while RescuFlow is open.",
          );
        } else {
          started = true;
          previousFix = fix.timestamp;
          if (foreground()) setStatus("Location shared with the rescue team.");
        }
      } catch {
        if (current())
          setStatus(
            "Location update could not be confirmed. Retrying while RescuFlow is open.",
          );
      } finally {
        busy = false;
        if (current() && foreground())
          timer = window.setTimeout(() => void save(), sampleInterval);
      }
    }

    // Handles resume for this feature.

    function resume() {
      if (!current()) return;
      window.clearTimeout(timer);
      if (!foreground())
        setStatus(
          "Location updates are paused. Keep RescuFlow open and connected.",
        );
      else if (Date.now() - lastWrite >= sampleInterval) void save();
      else
        timer = window.setTimeout(
          () => void save(),
          sampleInterval - (Date.now() - lastWrite),
        );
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
      void Promise.resolve(write)
        .catch(() => undefined)
        .then(async () => {
          if (!startAttempted) return true;
          if (auth.currentUser?.uid !== uid) return false;
          const result = await supabase
            .rpc("share_sos_live_location", { ...command, p_action: "stop" })
            .abortSignal(AbortSignal.timeout(8_000));
          return !result.error && result.data === true;
        })
        .catch(() => false)
        .then((confirmed) => {
          setStopping(false);
          setStatus((previous) => {
            if (previous !== "Stopping location sharing…") return previous;
            return confirmed
              ? "Location sharing stopped."
              : "GPS stopped on this device. The last fix will expire automatically.";
          });
        });
    };
  }, [session, uid]);

  // Handles stop for this feature.

  function stop() {
    if (!session) return;
    setStopping(true);
    setStatus("Stopping location sharing…");
    setSession(undefined);
  }
  // Handles start for this feature.
  function start(target: LocationTarget) {
    if (!uid || auth.currentUser?.uid !== uid || session || stopping) return;
    setLastTarget(target);
    if (
      !window.isSecureContext ||
      !navigator.geolocation ||
      !window.crypto?.randomUUID
    ) {
      setStatus(
        "Location sharing requires a supported browser and a secure connection.",
      );
      return;
    }
    setStatus("Waiting for your location…");
    setSession({ ...target, id: crypto.randomUUID() });
  }
  return { uid, session, status, lastTarget, stopping, start, stop };
}

const RescueLocationContext = createContext<ReturnType<
  typeof useRescueLocationSession
> | null>(null);

// Handles Rescue Location Sharing Provider for this feature.
export function RescueLocationSharingProvider({
  uid,
  children,
}: {
  uid?: string;
  children: ReactNode;
}) {
  const sharing = useRescueLocationSession(uid);
  return (
    <RescueLocationContext.Provider value={sharing}>
      {children}
    </RescueLocationContext.Provider>
  );
}

// Handles Active Rescue Location Notice for this feature.
export function ActiveRescueLocationNotice() {
  const sharing = useContext(RescueLocationContext);
  if (!sharing?.session && !sharing?.stopping) return null;
  return (
    <aside className="rf-sharing-notice" aria-label="Active location sharing">
      <span role="status">{sharing.status}</span>
      <button
        type="button"
        className="rf-button"
        disabled={sharing.stopping}
        onClick={sharing.stop}
      >
        Stop sharing GPS
      </button>
    </aside>
  );
}

// Handles same Case for this feature.

function sameCase(target: LocationTarget, current?: LocationTarget) {
  return (
    current?.reference === target.reference &&
    current.participant === target.participant
  );
}

// Handles Location Sharing Controls for this feature.

function LocationSharingControls({
  target,
  sharing,
}: {
  target: LocationTarget;
  sharing: ReturnType<typeof useRescueLocationSession>;
}) {
  const active = sameCase(target, sharing.session);
  const sharingOtherCase = !!sharing.session && !active;
  const message = sharingOtherCase
    ? "Location is being shared for another rescue."
    : sameCase(target, sharing.lastTarget)
      ? sharing.status
      : "";
  return (
    <section className="rf-live-location" aria-label="Live location sharing">
      <h3>Share live location</h3>
      <p>
        Let the rescue team see your position for this case while RescuFlow is
        open.
      </p>
      <button
        type="button"
        onClick={() => (active ? sharing.stop() : sharing.start(target))}
        disabled={sharing.stopping || sharingOtherCase}
      >
        {active ? "Stop sharing" : "Share my location"}
      </button>
      {message && <small role="status">{message}</small>}
    </section>
  );
}

// Handles Local Location Sharing for this feature.

function LocalLocationSharing({
  target,
  uid,
}: {
  target: LocationTarget;
  uid: string;
}) {
  const sharing = useRescueLocationSession(uid);
  return <LocationSharingControls target={target} sharing={sharing} />;
}

// Handles Share Rescue Location for this feature.
export function ShareRescueLocation({
  reference,
  participant,
  uid,
}: LocationTarget & { uid: string }) {
  const sharing = useContext(RescueLocationContext);
  const target = { reference, participant };
  return sharing?.uid === uid ? (
    <LocationSharingControls target={target} sharing={sharing} />
  ) : (
    <LocalLocationSharing
      key={`${uid}:${reference}:${participant}`}
      target={target}
      uid={uid}
    />
  );
}

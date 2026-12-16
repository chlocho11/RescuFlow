// UI component for Mission Resources.
import { useEffect, useRef, useState } from "react";
import { useSession } from "../../app/context";
import { resourceSource } from "./resourceData";
import type {
  MissionResourceSnapshot,
  MissionResourceSource,
} from "./resourceData";
import { floodSafetyReminders, type SafetyContext } from "./safetyGuidance";
import "./MissionResources.css";

const clock = new Intl.DateTimeFormat("en-MY", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
// Handles Mission Resources for this feature.
export function MissionResources({
  reference,
  completed = false,
  source = resourceSource,
  safetyContext,
}: {
  reference: string;
  completed?: boolean;
  source?: MissionResourceSource;
  safetyContext?: SafetyContext;
}) {
  const { session } = useSession();
  const uid = session?.uid;
  return uid ? (
    <Preparation
      key={`${uid}:${reference}`}
      uid={uid}
      reference={reference}
      completed={completed}
      source={source}
      safetyContext={safetyContext}
    />
  ) : (
    <section className="mission-preparation" aria-label="Preparation">
      <h3>Preparation</h3>
      <p>Sign in as the assigned Volunteer to view reviewed guidance.</p>
    </section>
  );
}
// Handles Preparation for this feature.
function Preparation({
  uid,
  reference,
  completed,
  source,
  safetyContext,
}: {
  uid: string;
  reference: string;
  completed: boolean;
  source: MissionResourceSource;
  safetyContext?: SafetyContext;
}) {
  const [state, setState] = useState<
    MissionResourceSnapshot | { state: "loading" | "failed" }
  >({ state: "loading" });
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    const controller = new AbortController();
    let pending = false,
      timer: number | undefined;
    // Handles visible for this feature.
    const visible = () => document.visibilityState !== "hidden";
    // Handles load for this feature.
    async function load() {
      if (pending || controller.signal.aborted || !visible()) return;
      pending = true;
      window.clearTimeout(timer);
      try {
        const data = await source.load(reference, {
          actorUid: uid,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setState(data);
      } catch {
        // Withdraw prior guidance on denied/failed reads; never leave the old
        // assignment's preparation looking confirmed after an access change.
        if (!controller.signal.aborted) setState({ state: "failed" });
      } finally {
        pending = false;
        if (!controller.signal.aborted && visible())
          timer = window.setTimeout(() => void load(), 15_000);
      }
    }
    // Handles resume for this feature.
    const resume = () => {
      window.clearTimeout(timer);
      if (visible()) void load();
    };
    retry.current = () => void load();
    void load();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      retry.current = () => {};
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
    };
  }, [uid, reference, source]);
  const reviewed = state.state === "reviewed" ? state : undefined;
  return (
    <section
      className="mission-preparation"
      aria-label={completed ? "Preparation record" : "Preparation"}
    >
      <header>
        <h3>{completed ? "Preparation record" : "Preparation"}</h3>
        {reviewed && (
          <span className="mission-preparation-status">
            {reviewed.stale ? "Previous recommendations" : "Admin reviewed"}
          </span>
        )}
      </header>
      <div className="mission-safety-reminders">
        <h4>Flood safety reminders</h4>
        <ul>
          {floodSafetyReminders(
            state.state === "failed" || state.state === "loading"
              ? undefined
              : safetyContext,
          ).map((reminder) => (
            <li key={reminder}>{reminder}</li>
          ))}
        </ul>
        <p className="mission-preparation-note">
          General safety guidance. Follow Admin instructions for this mission.
        </p>
        <a
          href="https://www.cdc.gov/natural-disasters/psa-toolkit/floodwater-safety.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          Floodwater safety guidance
        </a>
      </div>
      {completed && (
        <p className="mission-preparation-note">
          Mission completed. Reviewed recommendations are kept for reference.
        </p>
      )}
      {state.state === "loading" && (
        <p role="status">Checking preparation guidance…</p>
      )}
      {state.state === "failed" && (
        <div role="status">
          <p>
            Preparation guidance unavailable. Try again to check for reviewed
            recommendations.
          </p>
          <button type="button" onClick={() => retry.current()}>
            Try again
          </button>
        </div>
      )}
      {reviewed && (
        <>
          {reviewed.stale && (
            <p className="mission-preparation-caution" role="status">
              Evidence is no longer current. These are previous recommendations;
              ask Admin to review current requirements before using them.
            </p>
          )}
          {reviewed.resources.length ? (
            <>
              <p className="mission-preparation-note">
                Confirm suitability and availability with Admin before
                responding.
              </p>
              <ul className="mission-preparation-list">
                {reviewed.resources.map((item, index) => (
                  <li key={`${item.resource}:${index}`}>
                    <h4>{item.resource}</h4>
                    <p>{item.reason}</p>
                    <span className="mission-preparation-note">
                      Confirmation required
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>Admin reviewed this case without resource recommendations.</p>
          )}
          <dl className="mission-preparation-times">
            <div>
              <dt>Reviewed</dt>
              <dd>
                <time dateTime={reviewed.reviewedAt}>
                  {clock.format(new Date(reviewed.reviewedAt))} MYT
                </time>
              </dd>
            </div>
            <div>
              <dt>Generated</dt>
              <dd>
                <time dateTime={reviewed.generatedAt}>
                  {clock.format(new Date(reviewed.generatedAt))} MYT
                </time>
              </dd>
            </div>
          </dl>
          {reviewed.limitations.length > 0 && (
            <details>
              <summary>Guidance limitations</summary>
              <ul>
                {reviewed.limitations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}

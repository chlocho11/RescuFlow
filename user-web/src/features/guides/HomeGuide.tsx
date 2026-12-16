// UI component for Home Guide.
import { useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import "./HomeGuide.css";

type Role = "guest" | "citizen" | "volunteer";
const content = {
  location: ["Choose your town", "Home and Map use the town you select here."],
  map: [
    "Explore the flood map",
    "Open Map to check nearby rainfall and water-level stations.",
  ],
  sos: [
    "Request rescue",
    "Confirm your location and submit your flood rescue request here.",
  ],
  track: ["Track your request", "Follow the confirmed progress of your SOS."],
  missions: [
    "Your missions",
    "See waiting cases, continue an ongoing mission or revisit a completed rescue.",
  ],
  alerts: [
    "Review alerts",
    "Check weather warnings for your town first, then review recent updates.",
  ],
};
const guides: Record<Role, (keyof typeof content)[]> = {
  guest: ["location", "map"],
  citizen: ["location", "sos", "track", "map", "alerts"],
  volunteer: ["location", "missions", "map", "alerts"],
};

// Handles Home Guide for this feature.
export function HomeGuide({ role, uid }: { role: Role; uid?: string }) {
  const key = `rescuflow:home-guide:1:${role}:${uid || "guest"}`;
  const [params, setParams] = useSearchParams();
  const replay = params.get("guide") === "replay";
  const [offered, setOffered] = useState(() => {
    try {
      return replay || !localStorage.getItem(key);
    } catch {
      return true;
    }
  });
  const [step, setStep] = useState<number | null>(replay ? 0 : null);
  const [rect, setRect] = useState<DOMRect>();
  const [intro, setIntro] = useState<number | null>(
    offered && !replay ? 0 : null,
  );
  const introDialog = useRef<HTMLDialogElement>(null);
  const introContent = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  const dialog = useRef<HTMLDialogElement>(null);
  const steps = guides[role];
  useLayoutEffect(() => {
    if (intro === null) return;
    try {
      localStorage.setItem(key, "seen");
    } catch {
      /* Storage may be unavailable. */
    }
    if (!introDialog.current?.open) introDialog.current?.showModal();
    const element = introContent.current;
    if (!element) return;
    // Handles measure for this feature.
    const measure = () => setHeight(element.getBoundingClientRect().height);
    measure();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : undefined;
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [intro, key]);
  // Handles finish for this feature.
  function finish() {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      /* Storage may be unavailable. */
    }
    setStep(null);
    setOffered(false);
    if (params.has("guide")) {
      const next = new URLSearchParams(params);
      next.delete("guide");
      setParams(next, { replace: true });
    }
  }
  useLayoutEffect(() => {
    if (step === null) return;
    const element = document.querySelector<HTMLElement>(
      `[data-guide="${steps[step]}"]`,
    );
    if (!element) return;
    element.scrollIntoView?.({ block: "nearest", behavior: "instant" });
    const measure = () => setRect(element.getBoundingClientRect());
    measure();
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : undefined;
    observer?.observe(element);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, steps]);
  const active = step !== null;
  useLayoutEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal();
  }, [active]);
  if (!offered) return null;
  return (
    <>
      {intro !== null && (
        <dialog
          className="guide-intro"
          ref={introDialog}
          aria-labelledby="guide-intro-heading"
          onCancel={(event) => {
            event.preventDefault();
            finish();
          }}
        >
          <div className="guide-intro-height" style={{ height }}>
            <div ref={introContent} className="guide-intro-content">
              <button type="button" className="guide-close" onClick={finish}>
                Close
              </button>
              <div key={intro} className="guide-intro-copy">
                <h2 id="guide-intro-heading">
                  {intro === 0
                    ? "Welcome to RescuFlow"
                    : role === "volunteer"
                      ? "Find your next mission"
                      : role === "citizen"
                        ? "Get help during a flood"
                        : "Explore local conditions"}
                </h2>
                <p>
                  {intro === 0
                    ? "Start with your town to see flood observations and forecasts."
                    : role === "volunteer"
                      ? "Open available cases and follow your assigned rescue through My missions."
                      : role === "citizen"
                        ? "Send an SOS with your confirmed location and follow its progress in Track."
                        : "Open Map to explore rainfall, water levels and shelters nearby. Sign in when you need to request rescue."}
                </p>
              </div>
              <div className="guide-intro-actions">
                {intro === 1 && (
                  <button onClick={() => setIntro(0)}>Back</button>
                )}
                <button
                  onClick={() => {
                    if (intro === 0) setIntro(1);
                    else {
                      setIntro(null);
                      setStep(0);
                    }
                  }}
                >
                  {intro === 0 ? "Continue" : "Show me around"}
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}
      {step !== null && (
        <dialog
          ref={dialog}
          className="home-guide"
          aria-labelledby="home-guide-title"
          onCancel={(event) => {
            event.preventDefault();
            finish();
          }}
        >
          {rect && (
            <div
              aria-hidden="true"
              className="home-guide-highlight"
              style={{
                left: rect.left - 3,
                top: rect.top - 3,
                width: rect.width + 6,
                height: rect.height + 6,
              }}
            />
          )}
          <section
            className="home-guide-card"
            data-above={rect && rect.top > window.innerHeight / 2}
          >
            <small>
              Step {step + 1} of {steps.length}
            </small>
            <h2 id="home-guide-title" aria-live="polite">
              {content[steps[step]][0]}
            </h2>
            <p>{content[steps[step]][1]}</p>
            <div>
              <button disabled={step === 0} onClick={() => setStep(step - 1)}>
                Back
              </button>
              <button onClick={finish}>Skip</button>
              <button
                onClick={() =>
                  step + 1 === steps.length ? finish() : setStep(step + 1)
                }
              >
                {step + 1 === steps.length ? "Done" : "Next"}
              </button>
            </div>
          </section>
        </dialog>
      )}
    </>
  );
}

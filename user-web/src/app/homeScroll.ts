// Logic and data helpers for home Scroll.
import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

type ScrollPort = { read: () => number; write: (y: number) => void };
/** Bounded retries accommodate an asynchronously expanding Home without fighting input. */
// Handles restore Home Scroll for this feature.
export function restoreHomeScroll(y: number, port: ScrollPort): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  let attempts = 0;
  const events = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  // Handles stop for this feature.
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    for (const event of events) window.removeEventListener(event, stop, true);
  };
  // Handles attempt for this feature.
  const attempt = () => {
    if (stopped) return;
    port.write(y);
    if (Math.abs(port.read() - y) < 2 || ++attempts >= 1875) stop();
    else timer = setTimeout(attempt, 16);
  };
  for (const event of events)
    window.addEventListener(event, stop, { capture: true, passive: true });
  attempt();
  return stop;
}

let activeIdentity: string | undefined;
let activeScope: string | undefined;
const positions = new Map<string, number>();
/** Called at the auth boundary too, so signing out outside the shell clears memory. */
// Handles reset Home Scroll Identity for this feature.
export function resetHomeScrollIdentity(uid: string | undefined) {
  if (activeIdentity !== uid) {
    activeIdentity = uid;
    activeScope = undefined;
    positions.clear();
  }
}

// Handles use Home Scroll for this feature.
export function useHomeScroll(role: string, uid?: string) {
  const scope = JSON.stringify([role, uid ?? null]);
  const location = useLocation();
  const action = useNavigationType();
  useLayoutEffect(() => {
    resetHomeScrollIdentity(uid);
    if (activeScope !== scope) {
      positions.clear();
      activeScope = scope;
    }
    const home =
      location.pathname === "/" || location.pathname === "/volunteer/home";
    const state = location.state as { restoreHomeKey?: unknown } | null;
    const source =
      action === "POP"
        ? location.key
        : typeof state?.restoreHomeKey === "string"
          ? state.restoreHomeKey
          : undefined;
    const y = home && source ? positions.get(source) : undefined;
    // Home uses document scrolling at both responsive breakpoints; the frame is not a scroller.
    const port = {
      read: () => window.scrollY,
      write: (value: number) =>
        window.scrollTo({ top: value, left: 0, behavior: "instant" }),
    };
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const stop =
      y === undefined ? (port.write(0), () => {}) : restoreHomeScroll(y, port);
    // Handles capture for this feature.
    const capture = () => {
      if (home) positions.set(location.key, port.read());
    };
    // Capture while this entry is active, before React replaces long Home content.
    window.addEventListener("scroll", capture, { passive: true });
    document.getElementById("rf-main")?.focus({ preventScroll: true });
    return () => {
      stop();
      window.removeEventListener("scroll", capture);
      window.history.scrollRestoration = previous;
    };
  }, [location.key, location.pathname, location.state, action, scope, uid]);
}

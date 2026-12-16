// UI component for Pull To Refresh.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";
import "./PullToRefresh.css";

// Handles Pull To Refresh for this feature.
export function PullToRefresh({
  children,
  className,
  onRefresh,
  enabled = true,
}: {
  children: ReactNode;
  className?: string;
  onRefresh(): Promise<void | string>;
  enabled?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const action = useRef(onRefresh);
  useEffect(() => {
    action.current = onRefresh;
  }, [onRefresh]);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [pull, setPull] = useState(0);
  const [message, setMessage] = useState("");
  const run = useCallback(() => {
    if (!enabled || lock.current) return;
    lock.current = true;
    setBusy(true);
    setPull(0);
    setMessage("Refreshing readings…");
    void (async () => action.current())()
      .then((result) => setMessage(result || "Readings refreshed."))
      .catch(() => setMessage("Couldn’t refresh. Try again."))
      .finally(() => {
        lock.current = false;
        setBusy(false);
      });
  }, [enabled]);
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    const surface = element.closest<HTMLElement>(".rf-home-screen") ?? element;
    let start: { x: number; y: number } | undefined,
      distance = 0;
    // Handles reset for this feature.
    const reset = () => {
      start = undefined;
      distance = 0;
      setPull(0);
    };
    // Handles at Top for this feature.
    const atTop = (target: EventTarget | null) => {
      if (window.scrollY > 1 || (document.scrollingElement?.scrollTop ?? 0) > 1)
        return false;
      if ((surface.querySelector("#rf-main")?.scrollTop ?? 0) > 1) return false;
      for (
        let node = target instanceof Element ? target : null;
        node;
        node = node.parentElement
      ) {
        if (node.scrollTop > 1) return false;
      }
      return true;
    };
    // Handles begin for this feature.
    const begin = (event: TouchEvent) => {
      if (lock.current || event.touches.length !== 1 || !atTop(event.target))
        return;
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest(
          'input,textarea,select,[role="dialog"],.home-quick-access',
        )
      )
        return;
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    // Handles move for this feature.
    const move = (event: TouchEvent) => {
      if (!start || event.touches.length !== 1) {
        reset();
        return;
      }
      const dy = event.touches[0].clientY - start.y,
        dx = event.touches[0].clientX - start.x;
      if (dy < 0 || Math.abs(dx) > Math.max(12, dy)) {
        reset();
        return;
      }
      if (dy < 12) return;
      if (event.cancelable) event.preventDefault();
      distance = Math.min(90, dy * 0.5);
      setPull(distance);
    };
    // Handles end for this feature.
    const end = () => {
      const ready = distance >= 64;
      reset();
      if (ready) run();
    };
    surface.addEventListener("touchstart", begin, { passive: true });
    surface.addEventListener("touchmove", move, { passive: false });
    surface.addEventListener("touchend", end);
    surface.addEventListener("touchcancel", reset);
    return () => {
      surface.removeEventListener("touchstart", begin);
      surface.removeEventListener("touchmove", move);
      surface.removeEventListener("touchend", end);
      surface.removeEventListener("touchcancel", reset);
    };
  }, [run, enabled]);
  return (
    <div ref={root} className={`pull-refresh ${className ?? ""}`}>
      <div
        className="pull-refresh-feedback"
        data-open={pull > 0 || busy}
        style={{ height: pull || (busy ? 44 : 0) }}
      >
        <button
          type="button"
          className="pull-refresh-action"
          aria-label={enabled ? "Refresh readings" : "Refresh unavailable"}
          title={enabled ? "Refresh readings" : "Refresh unavailable"}
          aria-busy={busy}
          disabled={busy || !enabled}
          onClick={run}
        >
          {busy ? (
            <LoaderCircle size={24} aria-hidden="true" />
          ) : (
            <RefreshCw
              size={18}
              aria-hidden="true"
              style={{ transform: `rotate(${pull * 3}deg)` }}
            />
          )}
        </button>
      </div>
      <span className="pull-refresh-announcement" role="status">
        {pull > 0
          ? pull >= 64
            ? "Release to refresh"
            : "Pull to refresh"
          : message}
      </span>
      {children}
    </div>
  );
}

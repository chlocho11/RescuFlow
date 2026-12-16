// UI component for In App Notice.
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { playNotificationSound } from "../lib/notificationSound";
import "./InAppNotice.css";

// Handles In App Notice for this feature.
export function InAppNotice({
  label,
  closeLabel,
  title,
  urgent = false,
  onDismiss,
  children,
}: {
  label: string;
  closeLabel: string;
  title: string;
  urgent?: boolean;
  onDismiss(reason: "close" | "timeout"): void;
  children: ReactNode;
}) {
  const [closing, setClosing] = useState<"close" | "timeout" | null>(null);
  const dismiss = useRef(onDismiss);
  const sounded = useRef(false);
  useEffect(() => {
    if (sounded.current) return;
    sounded.current = true;
    playNotificationSound();
  }, []);
  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => {
    if (closing) {
      const reduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const timer = window.setTimeout(
        () => dismiss.current(closing),
        reduced ? 0 : 220,
      );
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setClosing("timeout"), 5000);
    return () => window.clearTimeout(timer);
  }, [closing]);

  return (
    <aside
      className="rf-in-app-notice"
      data-closing={!!closing}
      inert={!!closing}
    >
      <div>
        <strong role={urgent ? "alert" : "status"} aria-label={label}>
          {title}
        </strong>
        {children}
      </div>
      <button
        type="button"
        onClick={() => setClosing("close")}
        aria-label={closeLabel}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </aside>
  );
}

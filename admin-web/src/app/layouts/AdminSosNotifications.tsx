// UI component for Admin Sos Notifications.
import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../../../../user-web/src/lib/supabase";
import { InAppNotice } from "../../../../user-web/src/components/InAppNotice";
import { formatAdminDateTime } from "../../pages/adminDateTime";
import { PriorityBadge, type Priority } from "../../features/ai/PriorityReview";

type Notice = {
  reference: string;
  received_at: string;
  report_title?: string | null;
  priority_level?: Priority | null;
};

// Handles Admin Sos Notifications for this feature.
export function AdminSosNotifications({
  uid,
  pathname,
}: {
  uid: string;
  pathname: string;
}) {
  const storageKey = `rescuflow:admin-opened-sos:${uid}`;
  const [notices, setNotices] = useState<Notice[]>();
  const [failed, setFailed] = useState(false);
  const [popup, setPopup] = useState<Notice>();
  const dropdown = useRef<HTMLDetailsElement>(null);
  const [opened, setOpened] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(
        localStorage.getItem(storageKey) ?? "[]",
      );
      return Array.isArray(value)
        ? value.filter((id): id is string => typeof id === "string")
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const controller = new AbortController();
    const seen = new Set<string>();
    let initialLoad = true;
    let loading = false;
    // Handles refresh for this feature.
    async function refresh() {
      if (loading || document.hidden || controller.signal.aborted) return;
      loading = true;
      try {
        const { data, error } = await supabase
          .from("citizen_sos_requests")
          .select(
            "reference:sos_id,received_at,report_title:original_report_data->>emergency,priority_level",
          )
          .eq("sos_status", "under_review")
          .order("received_at", { ascending: false })
          .limit(30)
          .abortSignal(
            AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
          );
        if (error) throw error;
        if (!controller.signal.aborted) {
          const incoming = data ?? [];
          if (!initialLoad)
            setPopup(incoming.find((notice) => !seen.has(notice.reference)));
          for (const notice of incoming) seen.add(notice.reference);
          initialLoad = false;
          setNotices(incoming);
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setNotices(undefined);
          setFailed(true);
        }
      } finally {
        loading = false;
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [uid]);

  useEffect(() => {
    // Handles dismiss Outside for this feature.
    function dismissOutside(event: PointerEvent) {
      const panel = dropdown.current;
      if (
        panel?.open &&
        event.target instanceof Node &&
        !panel.contains(event.target)
      )
        panel.open = false;
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, []);

  const unread =
    notices?.filter((notice) => !opened.includes(notice.reference)).length ?? 0;
  return (
    <>
      <details
        ref={dropdown}
        className="admin-sos-notifications"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}
      >
        <summary>
          <Bell size={18} aria-hidden="true" /> SOS notifications
          <span role="status">{unread > 0 ? `${unread} new` : ""}</span>
        </summary>
        <section
          className="admin-sos-notification-panel"
          aria-label="SOS notification list"
        >
          <h2>Incoming SOS reports</h2>
          {failed ? (
            <p role="status">SOS notifications unavailable.</p>
          ) : !notices ? (
            <p>Checking for new SOS reports…</p>
          ) : notices.length === 0 ? (
            <p>No SOS reports waiting for review.</p>
          ) : (
            <ul>
              {notices.map((notice) => {
                const href = `/sos/${encodeURIComponent(notice.reference)}`;
                const read = opened.includes(notice.reference);
                const title =
                  notice.report_title?.trim() ||
                  `SOS · ${notice.reference.slice(0, 8)}`;
                return (
                  <li key={notice.reference}>
                    <Link
                      to={href}
                      aria-current={pathname === href ? "page" : undefined}
                      data-opened={read}
                      onClick={(event) => {
                        if (
                          !event.ctrlKey &&
                          !event.metaKey &&
                          !event.shiftKey &&
                          !event.altKey &&
                          dropdown.current
                        )
                          dropdown.current.open = false;
                        if (read) return;
                        const next = [notice.reference, ...opened].slice(0, 500);
                        setOpened(next);
                        try {
                          localStorage.setItem(
                            storageKey,
                            JSON.stringify(next),
                          );
                        } catch {
                          /* Keep the current session state. */
                        }
                      }}
                    >
                      <strong
                        className="admin-notification-title"
                        title={title}
                      >
                        {title}
                      </strong>
                      <span>{read ? "Opened" : "New"}</span>
                      <time dateTime={notice.received_at}>
                        {formatAdminDateTime(notice.received_at)} MYT
                      </time>
                      <div className="admin-notification-priority">
                        Priority <PriorityBadge level={notice.priority_level} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </details>
      {popup && (
        <div className="rf-in-app-notices">
          <InAppNotice
            key={popup.reference}
            label="New SOS report"
            closeLabel="Dismiss SOS notification"
            title={popup.report_title?.trim() || "New SOS report"}
            urgent
            onDismiss={() => setPopup(undefined)}
          >
            <Link
              to={`/sos/${encodeURIComponent(popup.reference)}`}
              onClick={() => setPopup(undefined)}
            >
              Review SOS
            </Link>
          </InAppNotice>
        </div>
      )}
    </>
  );
}

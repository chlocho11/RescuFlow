import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../../../user-web/src/lib/supabase";
import { formatAdminDateTime } from "./adminDateTime";

type QueueItem = {
  reference: string;
  received_at: string;
  original: { emergency?: string; location?: { address?: string } } | null;
};

/** The selected report is loaded independently, so a decision or filter cannot hide it. */
export function SosReviewQueue({ selected, revision, unreadReferences }: { selected: string; revision: number; unreadReferences?: ReadonlySet<string> }) {
  const [items, setItems] = useState<QueueItem[]>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    void (async () => {
      const { data, error: issue } = await supabase.from("citizen_sos_requests")
        .select("reference:sos_id,received_at,original:original_report_data")
        .eq("sos_status", "under_review")
        .order("received_at", { ascending: false }).order("sos_id").limit(100)
        .abortSignal(controller.signal);
      if (controller.signal.aborted) return;
      if (issue) { setError(true); setItems(undefined); return; }
      setItems(data as unknown as QueueItem[]);
    })().catch(() => {
      if (!controller.signal.aborted) {
        setError(true);
        setItems(undefined);
      }
    });
    return () => controller.abort();
  }, [revision]);
  return <aside className="admin-review-queue" aria-label="Pending SOS queue">
    <h2>Pending SOS</h2>
    {error ? <p role="alert">Queue unavailable.</p> : !items ? <p role="status">Loading queue…</p> : !items.length ? <p>No pending requests.</p> :
      <ul>{items.map(item => <li key={item.reference}>
        <Link className={item.reference !== selected && unreadReferences?.has(item.reference) ? "is-unread" : undefined} to={`/sos/${encodeURIComponent(item.reference)}`} aria-current={item.reference === selected ? "page" : undefined}>
          <strong>{item.original?.emergency || "SOS request"}</strong><span>{item.original?.location?.address || "Location unavailable"}</span>
          <time dateTime={item.received_at}>{formatAdminDateTime(item.received_at)} MYT</time>
        </Link>
      </li>)}</ul>}
  </aside>;
}

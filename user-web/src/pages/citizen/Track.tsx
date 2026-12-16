// UI component for Track.
import { useLocation } from "react-router";
import { useCitizenRescueEvents } from "./CitizenRescueEventsProvider";
import { useEffect, useRef, useState } from "react";

import { useSession } from "../../app/context";
import { Dialog } from "../../components/ui";
import { TrackList } from "./TrackList";
import { TrackingDetail } from "./TrackingDetail";
import { trackingSource } from "./trackingData";
import { ShareRescueLocation } from "../../features/live-location/ShareRescueLocation";

import type { TrackingSnapshot, TrackingSource } from "./trackingData";
// Handles Track for this feature.
export function Track({
  preview = false,
  dataSource = trackingSource,
}: {
  preview?: boolean;
  dataSource?: TrackingSource;
}) {
  const { session } = useSession();
  const location = useLocation();
  const requestedReference =
    typeof location.state?.requestReference === "string"
      ? location.state.requestReference
      : undefined;
  const actorUid = preview ? undefined : session?.uid;
  const profileKey = preview ? "preview" : actorUid || "guest";
  return (
    <TrackingWorkspace
      key={requestedReference ? `${profileKey}:${location.key}` : profileKey}
      actorUid={actorUid}
      preview={preview}
      dataSource={dataSource}
      requestedReference={requestedReference}
    />
  );
}
// Handles Tracking Workspace for this feature.
function TrackingWorkspace({
  actorUid,
  preview,
  dataSource,
  requestedReference,
}: {
  actorUid?: string;
  preview: boolean;
  dataSource: TrackingSource;
  requestedReference?: string;
}) {
  const shared = useCitizenRescueEvents();
  const useShared =
    dataSource === trackingSource &&
    !preview &&
    !!actorUid &&
    shared?.uid === actorUid;
  const [localSnapshot, setSnapshot] = useState<TrackingSnapshot>();
  const [localError, setError] = useState(false),
    [retry, setRetry] = useState(0),
    [selected, setSelected] = useState<string | undefined>(requestedReference);
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const listScroll = useRef(0);
  const lifecycle = useRef<AbortController | null>(null);
  useEffect(() => {
    if (useShared) return;
    const controller = new AbortController();
    lifecycle.current = controller;
    if (!actorUid && !preview) return () => controller.abort();
    let updates = 0;
    void dataSource
      .load({ actorUid, signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted && updates === 0) {
          setSnapshot(value);
          setError(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    const unsubscribe = dataSource.subscribe?.(
      { actorUid, signal: controller.signal },
      (value) => {
        if (!controller.signal.aborted) {
          updates++;
          setSnapshot(value);
          setError(false);
        }
      },
    );
    return () => {
      controller.abort();
      unsubscribe?.();
    };
  }, [dataSource, actorUid, preview, retry, useShared]);
  const snapshot = useShared ? shared.trackingSnapshot : localSnapshot;
  const error = useShared ? shared.error : localError;
  useEffect(() => {
    if (useShared && selected)
      void shared.markRequestRead(selected).catch(() => {});
  }, [useShared, shared, selected]);
  const records = snapshot?.status === "ready" ? snapshot.records : [];
  const record = records.find((item) => item.reference === selected);
  // Handles close for this feature.
  function close() {
    setSelected(undefined);
    requestAnimationFrame(() => {
      if (opener.current?.isConnected)
        opener.current.focus({ preventScroll: true });
      else heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, listScroll.current);
    });
  }
  // Handles cancel for this feature.
  async function cancel() {
    if (!record || !lifecycle.current || !dataSource.cancel)
      throw new Error("Request information is unavailable.");
    const updated = await dataSource.cancel(record.reference, {
      actorUid,
      signal: lifecycle.current.signal,
    });
    if (lifecycle.current.signal.aborted) return;
    if (
      updated.reference !== record.reference ||
      updated.status !== "Cancelled"
    )
      throw new Error(
        "Cancellation has not been confirmed. Refresh the request.",
      );
    setSnapshot(
      (previous) =>
        previous && {
          ...previous,
          records: previous.records.map((item) =>
            item.reference === updated.reference ? updated : item,
          ),
        },
    );
  }
  return (
    <section className="track-page">
      <header className="track-page-heading">
        <h1 ref={heading} tabIndex={-1}>
          Track
        </h1>
      </header>
      {error ||
      snapshot?.status === "unavailable" ||
      (!actorUid && !preview) ? (
        <div className="track-empty" role="status">
          <p>Request information is unavailable.</p>
          <button
            className="sos-secondary"
            type="button"
            onClick={() =>
              useShared ? shared.retry() : setRetry((value) => value + 1)
            }
          >
            Try again
          </button>
        </div>
      ) : !snapshot ? (
        <p role="status">Loading your requests…</p>
      ) : (
        <TrackList
          records={records}
          onOpen={(value) => {
            listScroll.current = window.scrollY;
            opener.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            setSelected(value.reference);
          }}
        />
      )}
      {record && (
        <Dialog title="Track" onClose={close} fullScreen>
          <TrackingDetail
            record={record}
            onCancel={dataSource.cancel ? cancel : undefined}
            locationSharing={
              actorUid &&
              dataSource === trackingSource &&
              [
                "Under review",
                "Approved",
                "Assigned",
                "En route",
                "Assistance in progress",
              ].includes(record.status) ? (
                <ShareRescueLocation
                  key={record.reference}
                  reference={record.reference}
                  participant="citizen"
                  uid={actorUid}
                />
              ) : undefined
            }
          />
        </Dialog>
      )}
    </section>
  );
}

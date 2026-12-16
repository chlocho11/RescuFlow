// UI component for Alert Detail.
import { useEffect, useState } from "react";
import { ArrowLeft, Bell, TriangleAlert } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { Link, useLocation, useParams } from "react-router";
import { useSession } from "../../app/context";
import { notificationSource, notificationTime } from "./notificationData";
import type { NotificationSource } from "./notificationData";
import { useNotifications } from "./useNotifications";
// Handles Alert Detail for this feature.
export function AlertDetail({
  dataSource = notificationSource,
  notificationId,
  preview = false,
}: {
  dataSource?: NotificationSource;
  notificationId?: string;
  preview?: boolean;
}) {
  const { id = "" } = useParams();
  const prefix = useLocation().pathname.startsWith("/volunteer/")
    ? "/volunteer"
    : "";
  const { session } = useSession();
  const actorUid = preview || prefix ? undefined : session?.uid;
  return (
    <CitizenAlertDetail
      key={`${actorUid || "guest"}:${notificationId || id}`}
      id={notificationId || id}
      actorUid={actorUid}
      dataSource={dataSource}
      back={preview ? "/dev/preview/alerts" : `${prefix}/alerts`}
    />
  );
}
// Handles Citizen Alert Detail for this feature.
function CitizenAlertDetail({
  id,
  actorUid,
  dataSource,
  back,
}: {
  id: string;
  actorUid?: string;
  dataSource: NotificationSource;
  back: string;
}) {
  const location = useLocation();
  const destination = pageReturn(location.state, back, "Alerts");
  const { snapshot, error, retry } = useNotifications(dataSource, actorUid);
  const item = snapshot?.records.find((record) => record.id === id);
  const [readError, setReadError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (item && !item.read)
      void dataSource
        .markRead(item.id, { actorUid, signal: controller.signal })
        .catch(() => {
          if (!controller.signal.aborted) setReadError(true);
        });
    return () => controller.abort();
  }, [item, dataSource, actorUid]);
  return (
    <section className="notification-page notification-detail">
      <header>
        <Link
          to={destination.to}
          state={appBackState(location.state)}
          aria-label={`Back to ${destination.label}`}
        >
          <ArrowLeft size={22} />
          <span>{destination.label}</span>
        </Link>
      </header>
      {error || snapshot?.status === "unavailable" ? (
        <div className="notification-empty" role="status">
          <p>Notification details are unavailable.</p>
          <button type="button" onClick={retry}>
            Try again
          </button>
        </div>
      ) : !snapshot ? (
        <p role="status">Loading notification…</p>
      ) : !item ? (
        <div className="notification-empty">
          <h1>Notification unavailable</h1>
          <p>This notification could not be found.</p>
        </div>
      ) : (
        <article>
          <div className="notification-detail-type">
            <span
              className={`notification-icon ${item.kind}`}
              aria-hidden="true"
            >
              {item.kind === "warning" ? (
                <TriangleAlert size={25} />
              ) : (
                <Bell size={25} />
              )}
            </span>
            <span>
              {item.kind === "warning" ? "Flood & weather" : "Rescue update"}
              {item.sample && " · Example"}
            </span>
          </div>
          <h1>{item.title}</h1>
          <time dateTime={item.at}>{notificationTime(item.at)}</time>
          <div className="notification-message">
            <p>{item.detail}</p>
            {item.area && <p className="notification-related">{item.area}</p>}
            {item.related && (
              <p className="notification-related">{item.related}</p>
            )}
          </div>
          {item.kind === "rescue" && !item.sample && actorUid && (
            <Link
              to="/track"
              state={
                item.reference
                  ? { requestReference: item.reference }
                  : undefined
              }
            >
              Open Citizen Track
            </Link>
          )}
          {readError && (
            <p className="notification-read-error" role="alert">
              Read status could not be saved. You can still read this
              notification.
            </p>
          )}
        </article>
      )}
    </section>
  );
}

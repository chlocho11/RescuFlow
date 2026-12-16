// UI component for ui.
import {
  Activity,
  ArrowLeft,
  Check,
  ChevronRight,
  Circle,
  ClipboardList,
  CloudRain,
  MapPin,
  ShieldCheck,
  Users,
  Waves,
  X,
} from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { useEffect, useRef, useState } from "react";
import { pageReturn, appBackState } from "../app/navigation";
import { Link, useLocation } from "react-router";
import type { Request } from "../../../dev-mocks/scenario";
import { approximateArea, timeLabel } from "../../../dev-mocks/scenario";
import { service, useScenario, useSession } from "../app/context";

// Handles Brand for this feature.
export function Brand() {
  return (
    <Link className="rf-brand" to="/">
      <ShieldCheck aria-hidden="true" />
      <span>RescuFlow</span>
    </Link>
  );
}
// Handles Badge for this feature.
export function Badge({ children }: { children: ReactNode }) {
  const value = String(children);
  const tone =
    /unavailable|disabled|cancelled|unassessed|unknown|^low$|standby|no current warning/i.test(
      value,
    )
      ? "neutral"
      : /high|critical|emergency|error|rejected|assistance required/i.test(
            value,
          )
        ? "danger"
        : /medium|elevated|warning|alert/i.test(value)
          ? "warning"
          : /stale|delayed|pending|review|monitor|caution/i.test(value)
            ? "caution"
            : /completed|healthy|approved|acknowledged|sample open/i.test(value)
              ? "success"
              : /assigned|en route|in progress|recent|forecast/i.test(value)
                ? "info"
                : "neutral";
  return <span className={`rf-badge ${tone}`}>{children}</span>;
}
// Handles Heading for this feature.
export function Heading({
  title,
  subtitle,
  back,
  status,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  status?: ReactNode;
}) {
  const location = useLocation();
  const destination = pageReturn(location.state, back || "/", "Back");
  return (
    <header className="rf-heading">
      {back && (
        <Link
          className="rf-back"
          to={destination.to}
          state={appBackState(location.state)}
        >
          <ArrowLeft size={18} />
          Back
        </Link>
      )}
      <div className="rf-heading-title">
        <h1>{title}</h1>
        {status}
      </div>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}
// Handles Section for this feature.
export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const Icon = /progress|activity|timeline/i.test(title)
    ? Activity
    : /volunteer|assigned/i.test(title)
      ? Users
      : /submission|information|details|review|credential/i.test(title)
        ? ClipboardList
        : /forecast/i.test(title)
          ? CloudRain
          : /observation|condition|rain|water/i.test(title)
            ? Waves
            : /location|map/i.test(title)
              ? MapPin
              : null;
  return (
    <section className="rf-section">
      <div className="rf-section-title">
        <h2>
          {Icon && <Icon size={18} aria-hidden="true" />}
          {title}
        </h2>
        {action}
      </div>
      <div className="rf-section-body">{children}</div>
    </section>
  );
}
// Handles Empty for this feature.
export function Empty({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rf-empty">
      <ShieldCheck aria-hidden="true" />
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
// Handles Dialog for this feature.
export function Dialog({
  title,
  children,
  onClose,
  initialFocus,
  fullScreen = false,
}: {
  title: string;
  children: ReactNode;
  onClose(): void;
  initialFocus?: RefObject<HTMLElement | null>;
  fullScreen?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement as HTMLElement;
    dialog?.showModal();
    initialFocus?.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      opener?.focus();
    };
  }, [initialFocus]);
  return (
    <dialog
      ref={ref}
      className={fullScreen ? "rf-dialog rf-rescue-screen" : "rf-dialog"}
      aria-label={title}
      onCancel={onClose}
    >
      <header>
        {!fullScreen && <h2>{title}</h2>}
        <button
          type="button"
          className={fullScreen ? "rf-rescue-back" : "rf-icon"}
          onClick={onClose}
          aria-label={fullScreen ? "Back" : "Close"}
        >
          {fullScreen ? "‹ Back" : <X />}
        </button>
        {fullScreen && <h2>{title}</h2>}
      </header>
      {children}
    </dialog>
  );
}
// Handles Feedback for this feature.
export function Feedback() {
  const { error, notice } = useSession();
  const storage = service.storageError();
  return (
    <>
      {error && (
        <p className="rf-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rf-feedback" role="status">
          {notice}
        </p>
      )}
      {storage && <p className="rf-error">{storage}</p>}
    </>
  );
}
// Handles Prototype Notice for this feature.
export function PrototypeNotice({ liveAuth = false }: { liveAuth?: boolean }) {
  return (
    <div className="rf-prototype">
      {liveAuth
        ? "Development environment · Sample map and mission layers may be visible."
        : "Design validation · Synthetic data · No real rescue requests or authentication"}
    </div>
  );
}
// Handles Request Row for this feature.
export function RequestRow({ request, to }: { request: Request; to: string }) {
  const s = useScenario();
  return (
    <Link className="rf-case-row" to={to}>
      <div>
        <div className="rf-row-heading">
          <strong>{request.id}</strong>
          <Badge>{s.priorities[request.id]?.category || "Unassessed"}</Badge>
        </div>
        <h3>
          {to.startsWith("/volunteer/") && request.volunteerId !== "V-018"
            ? approximateArea(request.area)
            : request.area}
        </h3>
        <p>
          {request.people} people reported · {request.emergency}
        </p>
        <small>
          {timeLabel(request.created)} MYT · {request.status}
        </small>
      </div>
      <ChevronRight size={18} />
    </Link>
  );
}
// Handles Timeline for this feature.
export function Timeline({ request }: { request: Request }) {
  const stages = [
    "Request received",
    "Under review",
    "Approved",
    "Assigned",
    "En route",
    "Assistance in progress",
    "Completed",
  ];
  const terminal = ["Completed", "Rejected", "Cancelled"].includes(
    request.status,
  );
  const currentStage = stages.indexOf(request.status);
  const upcoming = terminal ? [] : stages.slice(Math.max(0, currentStage + 1));
  return (
    <ol className="rf-timeline">
      {request.events.map((event, i) => (
        <li
          key={`${i}-${event.label}`}
          className={
            i === request.events.length - 1 && request.status === "Rejected"
              ? "stopped danger"
              : i === request.events.length - 1 &&
                  request.status === "Cancelled"
                ? "stopped neutral"
                : i === request.events.length - 1 && !terminal
                  ? "current"
                  : "complete"
          }
          aria-current={
            i === request.events.length - 1 && !terminal ? "step" : undefined
          }
        >
          <span className="rf-timeline-dot">
            {i === request.events.length - 1 &&
            ["Rejected", "Cancelled"].includes(request.status) ? (
              <X size={12} />
            ) : i === request.events.length - 1 && !terminal ? (
              <Circle size={10} />
            ) : (
              <Check size={12} />
            )}
          </span>
          <div>
            <strong>{event.label}</strong>
            <small>
              <time dateTime={event.time}>{timeLabel(event.time)} MYT</time>
              {i === request.events.length - 1 && !terminal && (
                <span className="rf-stage-now">Current stage</span>
              )}
            </small>
          </div>
        </li>
      ))}
      {upcoming.map((stage) => (
        <li className="upcoming" key={stage}>
          <span className="rf-timeline-dot">
            <Circle size={9} />
          </span>
          <div>
            <strong>{stage}</strong>
            <small>Not reached</small>
          </div>
        </li>
      ))}
    </ol>
  );
}
// Handles Location Status for this feature.
export function LocationStatus({ requestId }: { requestId: string }) {
  const s = useScenario();
  const point = s.missionLocations?.[requestId];
  const [clock, setClock] = useState(Date.now);
  const [preview, setPreview] = useState("");
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const unavailable = !point || preview === "Unavailable";
  const stale =
    preview === "Stale" ||
    (point && clock - new Date(point.time).getTime() > 120000);
  return (
    <div className="rf-location-status">
      <Badge>
        {unavailable
          ? "Location unavailable"
          : stale
            ? "Location stale"
            : "Recent sample location"}
      </Badge>
      <p>
        {unavailable
          ? "No responder position is available. Mission status remains visible separately."
          : `Synthetic responder position last reported ${timeLabel(point.time)} MYT. ${stale ? "Do not treat this position as current." : "This is a scenario sample, not live GPS."}`}
      </p>
      {!unavailable && (
        <small>
          Coordinates {point.position.lat.toFixed(4)},{" "}
          {point.position.lng.toFixed(4)} · Sample freshness window: 2 minutes
        </small>
      )}
      {import.meta.env.DEV && (
        <details className="rf-state-controls">
          <summary>Development: location state</summary>
          <select
            aria-label="Location display scenario"
            value={preview}
            onChange={(e) => setPreview(e.target.value)}
          >
            <option value="">Use record freshness</option>
            <option>Stale</option>
            <option>Unavailable</option>
          </select>
        </details>
      )}
    </div>
  );
}
// Handles Request Facts for this feature.
export function RequestFacts({ request }: { request: Request }) {
  return (
    <dl className="rf-facts">
      <div>
        <dt>People reported</dt>
        <dd>{request.people}</dd>
      </div>
      <div>
        <dt>Situation</dt>
        <dd>{request.emergency}</dd>
      </div>
      <div>
        <dt>Support needs</dt>
        <dd>
          {request.vulnerabilities.join(", ") || "Unknown / not specified"}
        </dd>
      </div>
      <div>
        <dt>Location</dt>
        <dd>{request.area}</dd>
      </div>
      <div>
        <dt>Submitted</dt>
        <dd>{timeLabel(request.created)} MYT</dd>
      </div>
    </dl>
  );
}

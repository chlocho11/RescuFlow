// UI component for Alerts Link.
import { Bell } from "lucide-react";
import { Link, useLocation } from "react-router";
import { navigationOrigin } from "../../app/navigation";
import "./AlertsLink.css";

// Handles Alerts Link for this feature.
export function AlertsLink({
  to,
  unread = 0,
  className = "",
}: {
  to: string;
  unread?: number;
  className?: string;
}) {
  const location = useLocation();
  const count = Number.isFinite(unread) ? Math.max(0, Math.floor(unread)) : 0;
  return (
    <Link
      data-guide="alerts"
      className={`rf-icon rf-alerts-link ${className}`}
      to={to}
      state={navigationOrigin(location)}
      aria-label={count ? `Alerts, ${count} unread updates` : "Alerts"}
    >
      <Bell size={21} aria-hidden="true" />
      {count > 0 && (
        <span className="rf-nav-badge" aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

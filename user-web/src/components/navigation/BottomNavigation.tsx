// UI component for Bottom Navigation.
import { ClipboardList, Clock3, Home, Map, TriangleAlert } from "lucide-react";
import { NavLink } from "react-router";

const citizenItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/map", label: "Map", icon: Map },
  { to: "/sos", label: "SOS", icon: TriangleAlert },
  { to: "/track", label: "Track", icon: ClipboardList },
];
const volunteerItems = [
  { to: "/volunteer/home", label: "Home", icon: Home },
  { to: "/volunteer/map", label: "Map", icon: Map },
  { to: "/volunteer/missions", label: "Missions", icon: Clock3 },
];
// Handles Bottom Navigation for this feature.
export function BottomNavigation({
  volunteer = false,
  guest = false,
  preview = false,
  unreadRequests = 0,
}: {
  volunteer?: boolean;
  guest?: boolean;
  preview?: boolean;
  unreadRequests?: number;
}) {
  const items = volunteer
    ? volunteerItems
    : guest
      ? citizenItems.slice(0, 2)
      : citizenItems;
  return (
    <nav
      className="rf-bottom rf-bottom-shared"
      aria-label={
        volunteer
          ? "Volunteer navigation"
          : guest
            ? "Guest navigation"
            : "Citizen navigation"
      }
    >
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          data-guide={label.toLowerCase()}
          aria-label={
            label === "Track" && unreadRequests > 0
              ? `Track, ${unreadRequests} updated requests`
              : undefined
          }
          className={`rf-bottom-link${label === "SOS" ? " rf-bottom-sos" : ""}`}
          key={to}
          to={
            preview && import.meta.env.DEV && to === "/volunteer/home"
              ? "/dev/preview/volunteer-home"
              : preview &&
                  import.meta.env.DEV &&
                  ["/sos", "/track", "/alerts"].includes(to)
                ? `/dev/preview${to}`
                : to
          }
          end={to === "/" || to.endsWith("/home")}
        >
          <span className="rf-nav-icon">
            <Icon aria-hidden="true" strokeWidth={1.8} />
            {label === "Track" && unreadRequests > 0 && (
              <span className="rf-nav-badge" aria-hidden="true">
                {unreadRequests > 99 ? "99+" : unreadRequests}
              </span>
            )}
          </span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

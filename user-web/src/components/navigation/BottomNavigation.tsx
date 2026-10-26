import { Activity, Bell, ClipboardList, Home, Map, Menu, TriangleAlert } from "lucide-react";
import { NavLink } from "react-router";

const citizenItems = [
  { to: "/", label: "Home", icon: Home }, { to: "/map", label: "Map", icon: Map },
  { to: "/sos", label: "SOS", icon: TriangleAlert }, { to: "/track", label: "Track", icon: ClipboardList },
  { to: "/alerts", label: "Alerts", icon: Bell },
];
const volunteerItems = [
  { to: "/volunteer/home", label: "Home", icon: Home }, { to: "/volunteer/missions", label: "Missions", icon: ClipboardList },
  { to: "/volunteer/map", label: "Map", icon: Map }, { to: "/volunteer/activity", label: "Activity", icon: Activity },
  { to: "/volunteer/more", label: "More", icon: Menu },
];
export function BottomNavigation({ volunteer = false, preview = false }: { volunteer?: boolean; preview?: boolean }) {
  return <nav className="rf-bottom rf-bottom-shared" aria-label={volunteer ? "Volunteer navigation" : "Citizen navigation"}>
    {(volunteer ? volunteerItems : citizenItems).map(({ to, label, icon: Icon }) =>
      <NavLink className={`rf-bottom-link${label === "SOS" ? " rf-bottom-sos" : ""}`} key={to} to={preview && import.meta.env.DEV && to === "/volunteer/home" ? "/dev/preview/volunteer-home" : preview && import.meta.env.DEV && ["/sos", "/track", "/alerts"].includes(to) ? `/dev/preview${to}` : to} end={to === "/" || to.endsWith("/home")}>
        <Icon aria-hidden="true" strokeWidth={1.8} /><span>{label}</span>
      </NavLink>)}
  </nav>;
}

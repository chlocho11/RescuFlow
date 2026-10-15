import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import {
  Activity,
  Bell,
  ClipboardList,
  Home,
  Map,
  Menu,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import type { Role } from "../../../prototype/scenario";
import { citizenNotifications } from "../../../prototype/scenario";
import { useSession, useScenario, service } from "./context";
import { Brand, Dialog, Feedback, PrototypeNotice } from "./ui";
import { MobilePage } from "./MobilePage";
import "./Restricted.css";

export function CallSheet({ onClose }: { onClose(): void }) {
  return (
    <Dialog title="Emergency contacts" onClose={onClose}>
      <p>Select a contact before opening your phone dialer.</p>
      <a className="rf-contact" href="tel:999">
        <Phone />
        <span>
          <strong>Malaysia emergency services</strong>
          <small>999 · Immediate danger or life-threatening emergency</small>
        </span>
      </a>
      <p className="rf-muted">
        Contact information should be verified before production release. This
        application does not dispatch government services.
      </p>
    </Dialog>
  );
}
export function DevTools() {
  const { signIn, signOut } = useSession();
  const [open, setOpen] = useState(false);
  if (!import.meta.env.DEV) return null;
  return (
    <div className="rf-dev">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        Development scenario
      </button>
      {open && (
        <div>
          <p>
            Synthetic state only. No secure access or transactional locking.
          </p>
          <Link to="/" onClick={() => signIn("citizen")}>
            Citizen session
          </Link>
          <Link to="/volunteer/home" onClick={() => signIn("volunteer")}>
            Volunteer session
          </Link>
          <a href="/admin/">Admin application</a>
          <button
            onClick={() => {
              service.reset();
              signOut();
            }}
          >
            Reset synthetic scenario
          </button>
        </div>
      )}
    </div>
  );
}
export function UserShell({ role = "citizen" }: { role?: Role }) {
  const [drawer, setDrawer] = useState(false);
  const [call, setCall] = useState(false);
  const { session, signOut, clear } = useSession();
  const s = useScenario();
  const path = useLocation().pathname;
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.getElementById("rf-main")?.focus({ preventScroll: true });
  }, [path]); // eslint-disable-line
  const volunteer = role === "volunteer";
  const items = volunteer
    ? [
        { to: "/volunteer/home", label: "Home", icon: Home },
        { to: "/volunteer/missions", label: "Missions", icon: ClipboardList },
        { to: "/volunteer/map", label: "Map", icon: Map },
        { to: "/volunteer/activity", label: "Activity", icon: Activity },
        { to: "/volunteer/more", label: "More", icon: Menu },
      ]
    : [
        { to: "/", label: "Home", icon: Home },
        { to: "/map", label: "Map", icon: Map },
        { to: "#call", label: "Call", icon: Phone },
        { to: "/track", label: "Track", icon: ClipboardList },
        { to: "/alerts", label: "Alerts", icon: Bell },
      ];
  return (
    <div className={`rf-app ${volunteer ? "rf-volunteer" : "rf-citizen"}${path === "/" ? " rf-home-screen" : ""}`}>
      <a className="rf-skip" href="#rf-main">
        Skip to content
      </a>
      <PrototypeNotice />
      <header className="rf-user-header">
        <button
          className="rf-icon"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
        >
          <Menu />
        </button>
        <Brand />
        <Link
          className="rf-icon"
          to={volunteer ? "/volunteer/profile" : "/profile"}
          aria-label="Profile"
        >
          <User />
        </Link>
      </header>
      <main
        id="rf-main"
        tabIndex={-1}
        className={path.endsWith("/map") ? "rf-main map-page" : "rf-main"}
      >
        <Feedback />
        <Outlet />
      </main>
      <nav
        className="rf-bottom"
        aria-label={volunteer ? "Volunteer navigation" : "Citizen navigation"}
      >
        {items.map(({ to, label, icon: Icon }) =>
          to === "#call" ? (
            <button
              key={label}
              className="rf-call"
              onClick={() => setCall(true)}
            >
              <Icon />
              <span>Call</span>
            </button>
          ) : (
            <NavLink
              key={label}
              to={to}
              end={to === "/" || to.endsWith("/home")}
            >
              <Icon />
              <span>{label}</span>
              {label === "Alerts" &&
                citizenNotifications(s).some((n) => !n.read) &&
                session?.role === "citizen" && <i className="rf-unread" />}
            </NavLink>
          ),
        )}
      </nav>
      {call && <CallSheet onClose={() => setCall(false)} />}
      {drawer && (
        <Dialog title="RescuFlow menu" onClose={() => setDrawer(false)}>
          <div className="rf-drawer-links">
            {[
              [volunteer ? "/volunteer/profile" : "/profile", "Profile"],
              ["/preparedness", "Preparedness"],
              ["/contacts", "Emergency Contacts"],
              [volunteer ? "/volunteer/settings" : "/settings", "Settings"],
              ["/about", "About RescuFlow"],
            ].map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setDrawer(false)}>
                {label}
              </Link>
            ))}
            <Link
              to={volunteer ? "/" : "/volunteer/login"}
              onClick={() => setDrawer(false)}
            >
              {volunteer ? "Public flood awareness" : "Volunteer access"}
            </Link>
            {session ? (
              <button
                onClick={() => {
                  signOut();
                  setDrawer(false);
                }}
              >
                Sign out
              </button>
            ) : (
              <Link to="/login" onClick={() => setDrawer(false)}>
                Sign in
              </Link>
            )}
          </div>
        </Dialog>
      )}
      <DevTools />
    </div>
  );
}
export function Restricted({ children }: { children: React.ReactNode }) {
  return (
    <MobilePage title="Volunteer access" back="/volunteer/more" backLabel="More"><div className="rf-restricted ios-restricted">
      <ShieldCheck />
      <h2>Restricted operational access</h2>
      {children}
      <Link className="rf-button" to="/volunteer/application-status">
        View application status
      </Link>
    </div></MobilePage>
  );
}

import { MapPin, Menu, ShieldCheck, User } from "lucide-react";
import { useEffect,useState } from "react";
import { Link,Outlet,useLocation,useSearchParams } from "react-router";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";
import type { Role } from "../../../../dev-mocks/scenario";
import { Brand,Dialog,Feedback,PrototypeNotice } from "../../components/ui";
import { service,useSession } from "../context";
import { MobilePage } from "./MobilePage";
import { BottomNavigation } from "../../components/navigation/BottomNavigation";










export function DevTools() {
  const { signOut } = useSession();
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
          <Link to="/login">
            Citizen sign-in
          </Link>
          <Link to="/volunteer/login">
            Volunteer sign-in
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
  const { session, signOut, clear } = useSession();
  const path = useLocation().pathname;
  const notificationScreen = path === "/alerts" || path.startsWith("/alerts/");
  const homeScreen = path === "/" || (!session && /^\/(sos|track|requests|chat)(?:\/|$)/.test(path));
  const [homeParams, setHomeParams] = useSearchParams();
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.getElementById("rf-main")?.focus({ preventScroll: true });
  }, [path]); // eslint-disable-line
  const volunteer = role === "volunteer";
  return (
    <div className={`rf-app ${volunteer ? "rf-volunteer" : "rf-citizen"}${homeScreen ? " rf-home-screen" : path === "/map" ? " rf-citizen-map-screen" : ""}`}>
      <a className="rf-skip" href="#rf-main">
        Skip to content
      </a>
      {!homeScreen && !notificationScreen && path !== "/map" && <PrototypeNotice liveAuth />}
      {path !== "/map" && <header className="rf-user-header">
        <button
          className="rf-icon"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
        >
          {homeScreen ? <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6" /></svg> : <Menu />}
        </button>
        {!homeScreen && !notificationScreen && <Brand />}
        {homeScreen ? <label className="home-area-control"><MapPin size={16} aria-hidden="true" /><select aria-label="Selected area" value={resolveHomeArea(homeParams.get("area"))} onChange={event => {
          const next = new URLSearchParams(homeParams);
          next.set("area", event.target.value);
          setHomeParams(next, { replace: true });
        }}>{Object.keys(homeAreas).map(area => <option key={area}>{area}</option>)}</select></label> : <Link
          className="rf-icon"
          to={volunteer ? "/volunteer/profile" : "/profile"}
          aria-label="Profile"
        >
          <User />
        </Link>}
      </header>}
      <main
        id="rf-main"
        tabIndex={-1}
        className={path.endsWith("/map") ? "rf-main map-page" : "rf-main"}
      >
        <Feedback />
        <Outlet />
      </main>
      <BottomNavigation volunteer={volunteer} />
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
              <Link to="/access" onClick={() => setDrawer(false)}>
                Sign in
              </Link>
            )}
          </div>
        </Dialog>
      )}
      {path !== "/map" && !homeScreen && <DevTools />}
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

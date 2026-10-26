import { MapPin, Menu, ShieldCheck, User } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { Link,Outlet,useLocation,useSearchParams } from "react-router";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";
import type { Role } from "../../../../dev-mocks/scenario";
import { Brand,Feedback,PrototypeNotice } from "../../components/ui";
import { service,useSession } from "../context";
import { MobilePage } from "./MobilePage";
import { navigationOrigin } from "../navigation";
import { SideNavigation } from "../../components/navigation/SideNavigation";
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
  const menuButton = useRef<HTMLButtonElement>(null);
  const { session, signOut, clear } = useSession();
  const location = useLocation();
  const path = location.pathname;
  const alarmScreen = path === "/alarm";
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
      {!homeScreen && !notificationScreen && !alarmScreen && path !== "/map" && <PrototypeNotice liveAuth />}
      {path !== "/map" && !alarmScreen && <header className="rf-user-header">
        <button
          className="rf-icon"
          onClick={() => setDrawer(true)}
          ref={menuButton}
          aria-label="Open menu"
          aria-expanded={drawer}
          aria-haspopup="dialog"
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
          state={navigationOrigin(location)}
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
      {drawer && <SideNavigation openerRef={menuButton} volunteer={volunteer} signedIn={!!session} onClose={() => setDrawer(false)} onSignOut={signOut} />}
      {path !== "/map" && !homeScreen && !alarmScreen && <DevTools />}
    </div>
  );
}
export function Restricted({ children }: { children: React.ReactNode }) {
  return (
    <MobilePage ignoreOrigin title="Volunteer access" back="/" backLabel="Home"><div className="rf-restricted ios-restricted">
      <ShieldCheck />
      <h2>Restricted operational access</h2>
      {children}
      <Link className="rf-button" to="/volunteer/account">
        Review application details
      </Link>
    </div></MobilePage>
  );
}

import { Menu, ShieldCheck, User } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { Link,Outlet,useLocation } from "react-router";
import { HomeHeader } from "../../components/navigation/HomeHeader";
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
  const alarmScreen = path === "/alarm" || path === "/volunteer/alarm";
  const mapScreen = path.endsWith("/map");
  const notificationScreen = /^(?:\/volunteer)?\/alerts(?:\/|$)/.test(path);
  const homeScreen = path === "/" || path === "/volunteer/home" || (!session && /^\/(sos|track|requests|chat)(?:\/|$)/.test(path));
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.getElementById("rf-main")?.focus({ preventScroll: true });
  }, [path]); // eslint-disable-line
  const volunteer = role === "volunteer";
  return (
    <div className={`rf-app ${volunteer ? "rf-volunteer" : "rf-citizen"}${homeScreen ? " rf-home-screen" : mapScreen ? " rf-citizen-map-screen" : ""}`}>
      <a className="rf-skip" href="#rf-main">
        Skip to content
      </a>
      {!homeScreen && !notificationScreen && !alarmScreen && !mapScreen && <PrototypeNotice liveAuth />}
      {homeScreen ? <HomeHeader onMenu={() => setDrawer(true)} expanded={drawer} menuRef={menuButton} /> : !mapScreen && !alarmScreen && <header className="rf-user-header">
        <button
          className="rf-icon"
          onClick={() => setDrawer(true)}
          ref={menuButton}
          aria-label="Open menu"
          aria-expanded={drawer}
          aria-haspopup="dialog"
        >
          <Menu />
        </button>
        {!homeScreen && !notificationScreen && <Brand />}
        <Link
          className="rf-icon"
          to={volunteer ? "/volunteer/profile" : "/profile"}
          state={navigationOrigin(location)}
          aria-label="Profile"
        >
          <User />
        </Link>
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
      {!mapScreen && !homeScreen && !alarmScreen && <DevTools />}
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

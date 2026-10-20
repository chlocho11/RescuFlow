import {
Activity,
ArrowUpRight,
ClipboardList,
Database,
LayoutDashboard,
Map,
Radio,
Settings as SettingsIcon,
ShieldCheck,
Users,
} from "lucide-react";
import { useEffect,useState } from "react";
import {
Navigate,
NavLink,
Outlet,
useLocation
} from "react-router";
import {
service,
useSession
} from "../../../../user-web/src/app/context";
import {
Brand,
Dialog,
Feedback,
PrototypeNotice
} from "../../../../user-web/src/components/ui";

export function AdminShell() {
  const { session, signOut, clear } = useSession();
  const [reset, setReset] = useState(false);
  const pathname = useLocation().pathname;
  useEffect(() => {
    clear();
    window.scrollTo(0, 0);
    document.getElementById("rf-admin-main")?.focus({ preventScroll: true });
  }, [pathname]);
  if (session?.role !== "admin") return <Navigate to="/login" replace />;
  return (
    <div className="rf-admin">
      <a className="rf-skip" href="#rf-admin-main">
        Skip to content
      </a>
      <aside className="rf-admin-rail">
        <Brand />
        <p className="rf-rail-caption">Operations workspace</p>
        <nav aria-label="Admin navigation">
          {[
            ["/overview", "Overview", LayoutDashboard],
            ["/operations", "Live Operations", Map],
            ["/sos", "SOS Requests", ClipboardList],
            ["/missions", "Missions", ShieldCheck],
            ["/volunteers", "Volunteers", Users],
            ["/alerts", "Alerts", Radio],
            ["/sources", "Data Sources", Database],
            ["/activity", "Activity", Activity],
            ["/settings", "Settings", SettingsIcon],
          ].map(([to, label, Icon]) => {
            const Glyph = Icon as typeof Map;
            return (
              <NavLink key={String(to)} to={String(to)}>
                <Glyph size={18} />
                {String(label)}
              </NavLink>
            );
          })}
        </nav>
        <div className="rf-rail-footer">
          <span>Development Admin</span>
          <button onClick={signOut}>Leave workspace</button>
          <a href="/">
            Public application
            <ArrowUpRight size={14} />
          </a>
        </div>
      </aside>
      <div className="rf-admin-workspace">
        <PrototypeNotice />
        <header className="rf-admin-top">
          <span>
            <i className="rf-status-dot" />
            Local scenario connected
          </span>
          <span>Selangor · MYT</span>
        </header>
        <main id="rf-admin-main" tabIndex={-1}>
          <Feedback />
          <Outlet />
        </main>
        {import.meta.env.DEV && (
          <div className="rf-admin-dev">
            <button className="rf-text" onClick={() => setReset(true)}>
              Reset development scenario
            </button>
          </div>
        )}
      </div>
      {reset && (
        <Dialog
          title="Reset synthetic records?"
          onClose={() => setReset(false)}
        >
          <p>This clears local scenario changes across both applications.</p>
          <button
            className="rf-button primary"
            onClick={async () => {
              service.reset();
              setReset(false);
            }}
          >
            Reset scenario
          </button>
        </Dialog>
      )}
    </div>
  );
}

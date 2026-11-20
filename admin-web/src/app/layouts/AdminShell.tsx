import { Activity, ClipboardList, CloudRain, Map, ShieldAlert, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import { firebaseSignOut, observeIdentity } from "../../../../user-web/src/lib/googleAuth";
import { supabase } from "../../../../user-web/src/lib/supabase";
import { AdminEntry } from "../../pages/AdminEntry";

type Access = "checking" | "signed-out" | "denied" | "unverified" | "unavailable" | "allowed";
const navigation = [
  { path: "/operations", label: "Live Ops", icon: Map, permission: "sos" },
  { path: "/sos", label: "SOS Queue", icon: ShieldAlert, permission: "sos" },
  { path: "/volunteers", label: "Volunteers", icon: Users, permission: "volunteers" },
  { path: "/missions", label: "Missions", icon: ClipboardList, permission: "sos" },
  { path: "/alerts", label: "Weather & Alerts", icon: CloudRain },
  { path: "/overview", label: "Dashboard", icon: Activity, permission: "sos" },
] as const;

export function AdminShell() {
  const [access, setAccess] = useState<Access>("checking");
  const [account, setAccount] = useState<{ uid: string; name: string }>();
  const [permissions, setPermissions] = useState({ sos: false, volunteers: false });
  const [revision, setRevision] = useState(0);
  const [signOutError, setSignOutError] = useState("");
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;
    let generation = 0;
    const unsubscribe = observeIdentity(user => {
      const current = ++generation;
      setAccount(user ? { uid: user.uid, name: user.displayName || user.email || "Admin" } : undefined);
      setAccess(user ? "checking" : "signed-out");
      if (!user) return;
      if (!user.emailVerified) {
        setAccess("unverified");
        return;
      }

      void Promise.allSettled([
        supabase.rpc("can_review_citizen_sos"),
        supabase.rpc("can_review_volunteer_applications"),
      ]).then(results => {
        if (!active || current !== generation) return;
        const [sos, volunteers] = results.map(result => result.status === "fulfilled" && !result.value.error && result.value.data === true);
        if (sos || volunteers) {
          setPermissions({ sos, volunteers });
          setAccess("allowed");
        } else {
          setAccess(results.some(result => result.status === "rejected" || result.value.error) ? "unavailable" : "denied");
        }
      });
    }, () => {
      generation++;
      setAccount(undefined);
      setAccess("unavailable");
    });
    return () => { active = false; unsubscribe(); };
  }, [revision]);

  if (access !== "allowed") {
    const issue = access === "denied" ? "This account does not have Admin access." :
      access === "unverified" ? "Verify your Firebase email, then sign out and sign in again." :
      access === "unavailable" ? "Admin access could not be checked." : undefined;
    return <AdminEntry pending={access === "checking"} issue={issue} signedIn={!!account}
      retry={access === "unavailable" ? () => { setAccess("checking"); setRevision(value => value + 1); } : undefined} />;
  }
  if (pathname === "/login" || pathname === "/") return <Navigate to={permissions.sos ? "/operations" : "/volunteers"} replace />;

  return <div className="admin-layout">
    <a className="admin-skip" href="#admin-main">Skip to content</a>
    <aside className="admin-sidebar">
      <div className="admin-brand"><span className="admin-wordmark">RescuFlow</span><span>Admin</span></div>
      <nav aria-label="Admin navigation">
        {navigation.filter(item => !("permission" in item) || permissions[item.permission]).map(({ path, label, icon: Icon }) => <NavLink key={path} to={path}>
          <Icon size={18} aria-hidden="true" /><span>{label}</span>
        </NavLink>)}
      </nav>
      <div className="admin-account">
        <span className="admin-avatar" aria-hidden="true">{account?.name.slice(0, 1).toUpperCase()}</span>
        <div><strong>{account?.name}</strong>
          <button type="button" onClick={() => {
            setSignOutError("");
            void firebaseSignOut().catch(() => setSignOutError("Sign-out failed. Try again."));
          }}>Sign out</button>
          {signOutError && <p role="alert">{signOutError}</p>}
        </div>
      </div>
    </aside>
    <main id="admin-main" tabIndex={-1} key={account?.uid}><Outlet context={account?.uid} /></main>
  </div>;
}

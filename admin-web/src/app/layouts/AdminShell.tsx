// UI component for Admin Shell.
import {
  Activity,
  ClipboardList,
  CloudRain,
  Map,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import {
  firebaseSignOut,
  observeIdentity,
} from "../../../../user-web/src/lib/googleAuth";
import { supabase } from "../../../../user-web/src/lib/supabase";
import { AdminEntry } from "../../pages/AdminEntry";
import { AppNotificationsProvider, useAppNotifications } from "../../../../user-web/src/features/shared-notifications/AppNotifications";
import { AppNotificationNotice } from "../../../../user-web/src/features/shared-notifications/AppNotificationViews";
import { disableCitizenPush } from "../../../../user-web/src/lib/citizenPush";
import "./AdminNotifications.css";

type Access =
  | "checking"
  | "signed-out"
  | "denied"
  | "unverified"
  | "unavailable"
  | "allowed";
const navigation = [
  { path: "/overview", label: "Dashboard", icon: Activity, permission: "sos" },
  { path: "/sos", label: "SOS Review", icon: ShieldAlert, permission: "sos" },
  { path: "/operations", label: "Live Operations", icon: Map, permission: "sos" },
  {
    path: "/missions",
    label: "Missions",
    icon: ClipboardList,
    permission: "sos",
  },
  {
    path: "/volunteers",
    label: "Volunteers",
    icon: Users,
    permission: "volunteers",
  },
  { path: "/alerts", label: "Weather & Alerts", icon: CloudRain },
  {
    path: "/monitoring",
    label: "Monitoring data",
    icon: Activity,
    permission: "sos",
  },
] as const;

// Handles Admin Shell for this feature.
export function AdminShell() {
  const [access, setAccess] = useState<Access>("checking");
  const [account, setAccount] = useState<{ uid: string; name: string }>();
  const [permissions, setPermissions] = useState({
    sos: false,
    volunteers: false,
  });
  const [revision, setRevision] = useState(0);
  const [signOutError, setSignOutError] = useState("");
  const { pathname } = useLocation();

  useEffect(() => {
    let active = true;
    let generation = 0;
    const unsubscribe = observeIdentity(
      (user) => {
        const current = ++generation;
        setAccount(
          user
            ? { uid: user.uid, name: user.displayName || user.email || "Admin" }
            : undefined,
        );
        setAccess(user ? "checking" : "signed-out");
        if (!user) return;
        if (!user.emailVerified) {
          setAccess("unverified");
          return;
        }

        void Promise.allSettled([
          supabase.rpc("can_review_citizen_sos"),
          supabase.rpc("can_review_volunteer_applications"),
        ]).then((results) => {
          if (!active || current !== generation) return;
          const [sos, volunteers] = results.map(
            (result) =>
              result.status === "fulfilled" &&
              !result.value.error &&
              result.value.data === true,
          );
          if (sos || volunteers) {
            setPermissions({ sos, volunteers });
            setAccess("allowed");
          } else {
            setAccess(
              results.some(
                (result) => result.status === "rejected" || result.value.error,
              )
                ? "unavailable"
                : "denied",
            );
          }
        });
      },
      () => {
        generation++;
        setAccount(undefined);
        setAccess("unavailable");
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [revision]);

  if (access !== "allowed") {
    const issue =
      access === "denied"
        ? "This account does not have Admin access."
        : access === "unverified"
          ? "Verify your Firebase email, then sign out and sign in again."
          : access === "unavailable"
            ? "Admin access could not be checked."
            : undefined;
    return (
      <AdminEntry
        pending={access === "checking"}
        issue={issue}
        signedIn={!!account}
        retry={
          access === "unavailable"
            ? () => {
                setAccess("checking");
                setRevision((value) => value + 1);
              }
            : undefined
        }
      />
    );
  }
  if (pathname === "/login" || pathname === "/")
    return (
      <Navigate to={permissions.sos ? "/operations" : "/volunteers"} replace />
    );

  return (
    <AppNotificationsProvider uid={account?.uid} role="admin">
      <div className="admin-layout">
        <a className="admin-skip" href="#admin-main">
          Skip to content
        </a>
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <span className="admin-wordmark">RescuFlow</span>
            <span>Admin</span>
          </div>
          <AdminNavigation permissions={permissions} />
          <div className="admin-account">
            <span className="admin-avatar" aria-hidden="true">
              {account?.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{account?.name}</strong>
              <button
                type="button"
                onClick={() => {
                  setSignOutError("");
                  void (async () => {
                    if (account?.uid)
                      await disableCitizenPush(account.uid).catch(() => {});
                    await firebaseSignOut();
                  })().catch(() =>
                    setSignOutError("Sign-out failed. Try again."),
                  );
                }}
              >
                Sign out
              </button>
              {signOutError && <p role="alert">{signOutError}</p>}
            </div>
          </div>
        </aside>
        <main id="admin-main" tabIndex={-1} key={account?.uid}>
          <Outlet context={account?.uid} />
        </main>
        <div className="rf-in-app-notices">
          <AppNotificationNotice role="admin" />
        </div>
      </div>
    </AppNotificationsProvider>
  );
}

function AdminNavigation({ permissions }: { permissions: { sos: boolean; volunteers: boolean } }) {
  const feed = useAppNotifications();
  const counts: Record<string, number> = {};
  if (feed.status === "ready") for (const item of feed.records) {
    if (item.read || Date.parse(item.expiresAt) <= Date.now()) continue;
    const path = item.kind === "admin_review" ? "/sos" : item.kind === "mission" ? "/missions" : item.kind === "chat" ? null : "/alerts";
    if (path) counts[path] = (counts[path] ?? 0) + 1;
  }
  return <nav aria-label="Admin navigation">{navigation.filter(item => !("permission" in item) || permissions[item.permission]).map(({ path, label, icon: Icon }) => {
    const count = counts[path] ?? 0;
    return <NavLink key={path} to={path} aria-label={count ? `${label}, ${count} unread updates` : label}><Icon size={24} aria-hidden="true" /><span>{label}</span>{count > 0 && <strong className="admin-nav-count" aria-hidden="true">{count > 99 ? "99+" : count}</strong>}</NavLink>;
  })}</nav>;
}

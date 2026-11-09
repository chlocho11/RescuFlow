import { Navigate,Outlet,useLocation,useNavigate } from "react-router";
import { useScenario,useSession } from "./context";
import { CitizenHome } from "../pages/citizen/CitizenHome";
import { Dialog } from "../components/ui";
import { Link } from "react-router";
import { Restricted } from "./layouts/UserShell";
import { accessQuery, isVolunteerMissionPath } from "../pages/auth/accessFlow";

export function Protected({
  volunteer = false,
  operational = false,
}: {
  volunteer?: boolean;
  operational?: boolean;
}) {
  const { session, authReady, volunteerIdConfirmed } = useSession();
  const s = useScenario();
  const location = useLocation();
  const navigate = useNavigate();
  const role = volunteer ? "volunteer" : "citizen";
  if (authReady === false) return <p role="status">Checking sign-in…</p>;
  if (session?.role !== role) return <>
    <CitizenHome />
    <Dialog title={location.pathname === "/track" ? "Sign in to track your rescue" : location.pathname === "/sos" ? "Sign in to request rescue" : "Sign in to continue"} onClose={() => navigate("/", { replace: true })}>
      <div className="access-prompt"><p>Create an account or sign in to submit and track your request.</p>
      <Link className="access-primary" to={`/access?returnTo=${encodeURIComponent(location.pathname)}`} state={location.state}>Sign in</Link>
      <Link className="access-google" to={`/access?intent=signup&returnTo=${encodeURIComponent(location.pathname)}`} state={location.state}>Sign up</Link>
      {import.meta.env.DEV && <Link className="access-guest" to={`/dev/preview/${location.pathname === "/track" ? "track" : "sos"}`}>Skip login · development preview</Link>}
      <button className="access-guest" onClick={() => navigate("/", { replace: true })}>Not now</button></div>
    </Dialog>
  </>;
  if (session.requiresVerification) return <Navigate to={`${volunteer ? "/volunteer" : ""}/account?returnTo=${encodeURIComponent(location.pathname)}`} state={location.state} replace />;
  if (session.uid && volunteer && location.pathname === "/volunteer/application-status") return <Outlet />;
  if (session.uid && volunteer && isVolunteerMissionPath(location.pathname)) return volunteerIdConfirmed
    ? <Outlet />
    : <Navigate to={`/volunteer/application-status${accessQuery(location.pathname)}`} state={location.state} replace />;
  if (session.uid && !volunteer && (location.pathname === "/sos" || location.pathname === "/track")) return <Outlet />;
  if (session.uid && !volunteer) return <Navigate to={`/account?returnTo=${encodeURIComponent(location.pathname)}`} state={location.state} replace />;
  if (session.uid) return <Restricted><p>This Volunteer page is not available for signed-in accounts yet.</p>
    <Link to="/volunteer/missions">Open Missions</Link></Restricted>;
  if (
    operational &&
    s.volunteers.find((v) => v.id === "V-018")?.status !== "Approved"
  )
    return (
      <Restricted>
        <p>
          Your application must be approved before missions become available.
        </p>
      </Restricted>
    );
  return <Outlet />;
}

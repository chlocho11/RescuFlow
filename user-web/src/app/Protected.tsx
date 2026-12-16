// UI component for Protected.
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import { useScenario, useSession } from "./context";
import { CitizenHome } from "../pages/citizen/CitizenHome";
import { Dialog } from "../components/ui";
import { Link } from "react-router";
import { Restricted } from "./layouts/UserShell";
import {
  accessQuery,
  isVolunteerWorkspacePath,
} from "../pages/auth/accessFlow";
import { hasVolunteerWorkspaceAccess } from "../pages/auth/onboardingService";
import { VolunteerAccessLoader } from "../pages/auth/VolunteerAccessLoader";

// Handles Volunteer Workspace for this feature.

function VolunteerWorkspace({ uid }: { uid: string }) {
  const location = useLocation();
  const [result, setResult] = useState<
    "checking" | "approved" | "application" | "error"
  >("checking");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void hasVolunteerWorkspaceAccess(uid, controller.signal)
      .then((approved) => {
        if (!controller.signal.aborted)
          setResult(approved ? "approved" : "application");
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult("error");
      });
    return () => controller.abort();
  }, [uid, attempt]);
  if (result === "approved") return <Outlet />;
  if (result === "application")
    return (
      <Navigate
        to={`/volunteer/application-status${accessQuery(location.pathname)}`}
        state={location.state}
        replace
      />
    );
  if (result === "error")
    return (
      <div className="access-page">
        <p role="alert">Volunteer access could not be checked.</p>
        <button
          className="access-primary"
          onClick={() => {
            setResult("checking");
            setAttempt((value) => value + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  return <VolunteerAccessLoader />;
}

// Handles Protected for this feature.
export function Protected({
  volunteer = false,
  operational = false,
}: {
  volunteer?: boolean;
  operational?: boolean;
}) {
  const { session, authReady } = useSession();
  const s = useScenario();
  const location = useLocation();
  const navigate = useNavigate();
  const role = volunteer ? "volunteer" : "citizen";
  if (authReady === false) return <p role="status">Checking sign-in…</p>;
  if (volunteer && session?.role !== role)
    return (
      <Navigate
        to={`/volunteer/login${accessQuery(location.pathname)}`}
        replace
      />
    );
  if (session?.role !== role)
    return (
      <>
        <CitizenHome />
        <Dialog
          title={
            location.pathname === "/track"
              ? "Sign in to track your rescue"
              : location.pathname === "/sos"
                ? "Sign in to request rescue"
                : "Sign in to continue"
          }
          onClose={() => navigate("/", { replace: true })}
        >
          <div className="access-prompt">
            <p>
              Create an account or sign in to submit and track your request.
            </p>
            <Link
              className="access-primary"
              to={`/access?returnTo=${encodeURIComponent(location.pathname)}`}
              state={location.state}
            >
              Sign in
            </Link>
            <Link
              className="access-google"
              to={`/access?intent=signup&returnTo=${encodeURIComponent(location.pathname)}`}
              state={location.state}
            >
              Sign up
            </Link>
            <button
              className="access-guest"
              onClick={() => navigate("/", { replace: true })}
            >
              Not now
            </button>
          </div>
        </Dialog>
      </>
    );
  if (session.requiresVerification)
    return (
      <Navigate
        to={`${volunteer ? "/volunteer" : ""}/account?returnTo=${encodeURIComponent(location.pathname)}`}
        state={location.state}
        replace
      />
    );
  if (
    session.uid &&
    volunteer &&
    location.pathname === "/volunteer/application-status"
  )
    return <Outlet />;
  if (session.uid && volunteer && isVolunteerWorkspacePath(location.pathname))
    return <VolunteerWorkspace key={session.uid} uid={session.uid} />;
  if (
    session.uid &&
    !volunteer &&
    (location.pathname === "/sos" ||
      location.pathname === "/track" ||
      /^\/chat\/[\w-]+$/.test(location.pathname))
  )
    return <Outlet />;
  if (session.uid && !volunteer)
    return (
      <Navigate
        to={`/account?returnTo=${encodeURIComponent(location.pathname)}`}
        state={location.state}
        replace
      />
    );
  if (session.uid)
    return (
      <Restricted>
        <p>This Volunteer page is not available for signed-in accounts yet.</p>
        <Link to="/volunteer/home">Open Volunteer Home</Link>
      </Restricted>
    );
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

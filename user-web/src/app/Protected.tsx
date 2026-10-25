import { Navigate,Outlet,useLocation } from "react-router";
import { useScenario,useSession } from "./context";
import { Restricted } from "./layouts/UserShell";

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
  const role = volunteer ? "volunteer" : "citizen";
  if (authReady === false) return <p role="status">Checking sign-in…</p>;
  if (session?.role !== role)
    return (
      <Navigate
        to={`${volunteer ? "/volunteer/login" : "/login"}?returnTo=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  if (session.uid) return <Restricted><p>{volunteer
    ? "Volunteer profile storage and approval are not connected yet. Mission access remains restricted."
    : "Profile storage and rescue workflows are not connected yet. Your account is signed in, but private records are not available."}</p></Restricted>;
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

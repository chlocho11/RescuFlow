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
  const { session } = useSession();
  const s = useScenario();
  const location = useLocation();
  const role = volunteer ? "volunteer" : "citizen";
  if (session?.role !== role)
    return (
      <Navigate
        to={`${volunteer ? "/volunteer/login" : "/login"}?returnTo=${encodeURIComponent(location.pathname)}`}
        replace
      />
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

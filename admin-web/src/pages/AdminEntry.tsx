import {
Link, Navigate
} from "react-router";
import {
useSession
} from "../../../user-web/src/app/context";
import {
Brand,
Heading
} from "../../../user-web/src/components/ui";

export function AdminEntry() {
  const { session, signIn } = useSession();
  if (session?.role === "admin") return <Navigate to="/operations" replace />;
  return (
    <div className="admin-entry-page"><aside><Brand/><div><h2>Operations workspace</h2><p>Review requests. Coordinate missions. Monitor source health.</p></div><small>RescuFlow · Selangor</small></aside><div className="admin-entry-content"><div className="rf-admin-entry">
      <Heading
        title="Operations access"
        subtitle="RescuFlow administrative workspace"
      />
      <Link className="rf-button primary" to="/sos">Sign in for SOS review</Link>
      <p>
        Development access only. No secure Admin authentication or authorization
        is connected.
      </p>
      {import.meta.env.DEV ? (
        <button className="rf-button primary" onClick={() => signIn("admin")}>
          Enter development workspace
        </button>
      ) : (
        <p className="rf-note">
          Admin entry is disabled in production builds until real authentication
          is configured.
        </p>
      )}
      <a href="/">Open public application</a>
    </div></div></div>
  );
}

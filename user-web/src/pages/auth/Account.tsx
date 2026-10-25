import { Navigate } from "react-router";
import { useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

export function Account({ volunteer = false }: { volunteer?: boolean }) {
  const { session, authReady, signOut } = useSession();
  if (!authReady) return <p role="status">Checking sign-in…</p>;
  if (!session) return <Navigate to={volunteer ? "/volunteer/login" : "/login"} replace />;
  return <MobilePage title="Your account">
    <div className="ios-auth">
      <div className="ios-auth-intro"><h2>You’re signed in</h2><p>Connected with your Google account.</p></div>
      <dl className="rf-account-details">
        <dt>Name</dt><dd>{session.name || "Not provided by Google"}</dd>
        <dt>Email</dt><dd>{session.email || "Not provided by Google"}</dd>
      </dl>
      <p className="rf-note">{volunteer
        ? "Volunteer application storage and approval are not connected yet. You have not been approved and cannot access missions."
        : "Profile storage and rescue submission are not connected yet. Your Google sign-in is working; no rescue request has been submitted."}</p>
      <button type="button" className="rf-button secondary" onClick={() => { void signOut(); }}>Sign out</button>
    </div>
  </MobilePage>;
}

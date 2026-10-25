import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { authErrorMessage } from "../../lib/googleAuth";

export function Auth({ volunteer = false }: { volunteer?: boolean }) {
  const { session, authReady, signIn } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (authReady && session) return <Navigate to={volunteer ? "/volunteer/account" : "/account"} replace />;
  return <MobilePage title={volunteer ? "Volunteer access" : "Citizen access"}>
    <div className="ios-auth">
      <div className="ios-auth-intro">
        <h2>{volunteer ? "Sign in as a Volunteer" : "Sign in to RescuFlow"}</h2>
        <p>{volunteer ? "Use your Google account to begin. Volunteer approval is required before missions." : "Continue securely with your Google account."}</p>
      </div>
      <div className="ios-auth-form">
        <button type="button" className="rf-button secondary" disabled={!authReady || busy} onClick={async () => {
          setBusy(true); setError("");
          try { await signIn(volunteer ? "volunteer" : "citizen"); }
          catch (e) { setError(authErrorMessage(e)); }
          finally { setBusy(false); }
        }}>{busy ? "Signing in…" : !authReady ? "Checking sign-in…" : "Continue with Google"}</button>
        {error && <p className="rf-error" role="alert">{error}</p>}
      </div>
      <p className="rf-muted">Your Google password stays with Google. Contact phone numbers will be collected separately and are not verified by Google sign-in.</p>
      {!volunteer && <Link to="/volunteer/login">Volunteer access</Link>}
    </div>
  </MobilePage>;
}

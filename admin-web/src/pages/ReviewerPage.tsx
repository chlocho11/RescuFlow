import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { authErrorMessage, emailSignIn, firebaseSignOut, googleSignIn, observeIdentity } from "../../../user-web/src/lib/googleAuth";
import { Heading } from "../../../user-web/src/components/ui";

export function ReviewerPage({ title, subtitle, children }: { title: string; subtitle: string; children(uid: string): ReactNode }) {
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [authIssue, setAuthIssue] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => observeIdentity(user => setUid(user?.uid ?? null), () => {
    setUid(null); setAuthIssue("Sign-in could not be restored.");
  }), []);

  async function authenticate(action: () => Promise<unknown>) {
    setBusy(true); setAuthIssue("");
    try { await action(); }
    catch (error) { setAuthIssue(authErrorMessage(error)); }
    finally { setBusy(false); }
  }

  return <main className="admin-request-queue" style={{ maxWidth: 1100, margin: "2rem auto", padding: "0 1rem" }}>
    <Heading title={title} subtitle={subtitle} />
    <p><Link to="/login">Admin workspace</Link>{uid && <> · <Link to="/sos">SOS Requests</Link> · <Link to="/volunteers">Volunteers</Link> · <button type="button" disabled={busy} onClick={() => void authenticate(firebaseSignOut)}>Sign out</button></>}</p>
    {authIssue && <p role="alert">{authIssue}</p>}
    {uid === undefined ? <p role="status">Checking sign-in…</p> : uid ? children(uid) :
      <form className="rf-toolbar" onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void authenticate(() => emailSignIn(String(fields.get("email")).trim(), String(fields.get("password"))));
      }}>
        <label>Email <input name="email" type="email" autoComplete="username" required /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="rf-button primary" disabled={busy}>Sign in</button>
        <button className="rf-button" type="button" disabled={busy} onClick={() => void authenticate(googleSignIn)}>Continue with Google</button>
      </form>}
  </main>;
}

// UI component for Admin Entry.
import { useState } from "react";
import {
  authErrorMessage,
  emailSignIn,
  firebaseSignOut,
  googleSignIn,
} from "../../../user-web/src/lib/googleAuth";

// Handles Admin Entry for this feature.
export function AdminEntry({
  pending,
  issue,
  signedIn,
  retry,
}: {
  pending?: boolean;
  issue?: string;
  signedIn?: boolean;
  retry?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Handles authenticate for this feature.

  async function authenticate(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (problem) {
      setError(authErrorMessage(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <span className="admin-wordmark">RescuFlow</span>
        <h1>Admin sign-in</h1>
        {pending && <p role="status">Checking access…</p>}
        {(error || issue) && <p role="alert">{error || issue}</p>}
        {!pending &&
          (signedIn ? (
            <div className="admin-actions">
              {retry && (
                <button type="button" onClick={retry}>
                  Try again
                </button>
              )}
              <button
                type="button"
                onClick={() => void authenticate(firebaseSignOut)}
                disabled={busy}
              >
                Sign out
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const fields = new FormData(event.currentTarget);
                void authenticate(() =>
                  emailSignIn(
                    String(fields.get("email")).trim(),
                    String(fields.get("password")),
                  ),
                );
              }}
            >
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <button className="admin-primary" disabled={busy}>
                Sign in
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void authenticate(googleSignIn)}
              >
                Continue with Google
              </button>
            </form>
          ))}
      </div>
    </main>
  );
}

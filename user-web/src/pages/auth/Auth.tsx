// UI component for Auth.
import { ActionSpinner } from "../../components/ActionSpinner";
import { useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useSession } from "../../app/context";
import {
  authErrorMessage,
  emailSignIn,
  emailSignUp,
  resetPassword,
} from "../../lib/googleAuth";
import { accessQuery, safeReturnTo } from "./accessFlow";
// Handles Auth for this feature.
export function Auth({ volunteer = false }: { volunteer?: boolean }) {
  const { session, authReady, signIn } = useSession();
  const location = useLocation();
  const path = location.pathname;
  const signup = path.endsWith("signup"),
    reset = path.endsWith("reset-password");
  const [params] = useSearchParams();
  const query = accessQuery(safeReturnTo(params.get("returnTo") ?? "/"));
  const prefix = volunteer ? "/volunteer" : "";
  const [busy, setBusy] = useState<"form" | "google" | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [show, setShow] = useState(false);
  if (authReady && session)
    return (
      <Navigate
        to={`${prefix}/account${query}`}
        state={location.state}
        replace
      />
    );
  // Handles perform for this feature.
  async function perform(
    source: "form" | "google",
    action: () => Promise<unknown>,
  ) {
    if (busy) return;
    setBusy(source);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (issue) {
      setError(authErrorMessage(issue));
    } finally {
      setBusy(null);
    }
  }
  return (
    <section className="access-page auth-entry" key={path}>
      <Link
        className="access-back"
        state={location.state}
        to={
          reset
            ? `${prefix}/login${query}`
            : `/access${query}${signup ? "&intent=signup" : ""}`
        }
      >
        <ArrowLeft size={19} />
        Back
      </Link>
      <header>
        <span
          className={
            volunteer ? "access-role-art volunteer-portrait" : "access-role-art"
          }
          aria-hidden="true"
        />
        <h1>
          {reset
            ? "Reset your password"
            : signup
              ? "Create your account"
              : "Welcome back"}
        </h1>
        <p>
          {reset
            ? "Enter your account email to receive a reset link."
            : `${signup ? "Create an account" : "Sign in"} as a ${volunteer ? "Volunteer" : "Citizen"}.`}
        </p>
      </header>
      <form
        className="access-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (signup && password !== confirm) {
            setError("Passwords do not match.");
            return;
          }
          void perform("form", async () => {
            if (reset) {
              await resetPassword(email.trim());
              setNotice(
                "If an account is eligible, a password reset email will arrive shortly. Check your inbox and spam folder.",
              );
            } else if (signup) await emailSignUp(email.trim(), password);
            else await emailSignIn(email.trim(), password);
          });
        }}
      >
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        {!reset && (
          <>
            <label>
              Password
              <span className="access-password">
                <input
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={signup ? 6 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => setShow((value) => !value)}
                >
                  {show ? "Hide" : "Show"}
                </button>
              </span>
            </label>
            {signup && (
              <label>
                Confirm password
                <input
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </label>
            )}
            {!signup && (
              <Link
                className="access-forgot"
                state={location.state}
                to={`${prefix}/reset-password${query}`}
              >
                Forgot password?
              </Link>
            )}
          </>
        )}
        {error && (
          <p className="access-error" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <button className="access-primary" disabled={!authReady || !!busy}>
          {busy === "form" && <ActionSpinner />}
          {busy === "form"
            ? reset
              ? "Sending reset link…"
              : signup
                ? "Creating account…"
                : "Signing in…"
            : reset
              ? "Send reset link"
              : signup
                ? "Create account"
                : "Sign in"}
        </button>
      </form>
      {!reset && (
        <>
          <div className="access-divider">
            <span>or</span>
          </div>
          <button
            className="access-google"
            disabled={!authReady || !!busy}
            onClick={() => {
              void perform("google", async () => {
                await signIn(volunteer ? "volunteer" : "citizen");
              });
            }}
          >
            {busy === "google" && <ActionSpinner />}
            {busy === "google" ? "Signing in…" : "Continue with Google"}
          </button>
          <p className="access-switch">
            {signup ? "Already have an account?" : "New here?"}{" "}
            <Link
              state={location.state}
              to={`${prefix}/${signup ? "login" : "signup"}${query}`}
              onClick={() => {
                setError("");
                setPassword("");
                setConfirm("");
              }}
            >
              {signup ? "Sign in" : "Sign up"}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

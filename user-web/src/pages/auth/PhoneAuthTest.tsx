// UI component for Phone Auth.
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import {
  logout,
  observe,
  requestCode,
  verifyCode,
} from "../../lib/emulatorAuth";
import { MobilePage } from "../../app/layouts/MobilePage";

// Handles explain for this feature.

function explain(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error ? error.code : "";
  if (code === "auth/invalid-verification-code")
    return "The code is incorrect. Check the emulator and try again.";
  if (code === "auth/code-expired" || code === "auth/session-expired")
    return "The code expired. Change number or request a new code.";
  if (code === "auth/invalid-phone-number")
    return "Enter a valid phone number with its country code.";
  if (code === "auth/too-many-requests")
    return "Too many attempts. Wait before requesting another code.";
  return "Unable to reach local authentication. Start the Authentication emulator and try again.";
}

// Handles Phone Auth for this feature.
export function PhoneAuthTest() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [verificationId, setVerificationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(
    () =>
      observe((value) => {
        setUser(value);
        setReady(true);
      }),
    [],
  );

  // Handles send for this feature.

  async function send() {
    const number = phone.replace(/[\s()-]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(number)) {
      setError(
        "Include the country code, for example +16505553434 for this fictional test.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      setVerificationId(await requestCode(number));
      setCode("");
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rf-auth-test">
      <MobilePage title="Phone authentication test">
        <div className="ios-auth">
          <div className="ios-auth-intro">
            <h2>Test phone sign-in</h2>
            <p>Local development only. No SMS is sent.</p>
          </div>
          <p className="rf-note">
            Use a fictional number. Find the generated code in the emulator
            terminal or{" "}
            <a
              href="http://127.0.0.1:4000/auth"
              target="_blank"
              rel="noreferrer"
            >
              Authentication emulator
            </a>
            . This does not grant Citizen or Volunteer access.
          </p>
          {!ready && <p role="status">Checking the local session…</p>}
          {user ? (
            <section aria-label="Authenticated test account">
              <p role="status">Phone verified in the local emulator.</p>
              <p>Phone: {user.phoneNumber}</p>
              <p className="rf-auth-test-uid">Firebase UID: {user.uid}</p>
              <button
                className="rf-button primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    await logout();
                    setVerificationId("");
                    setCode("");
                  } catch (e) {
                    setError(explain(e));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Sign out
              </button>
            </section>
          ) : (
            <form
              className="ios-auth-form"
              aria-busy={busy}
              onSubmit={async (event) => {
                event.preventDefault();
                if (busy) return;
                if (!verificationId) {
                  await send();
                  return;
                }
                setBusy(true);
                setError("");
                try {
                  await verifyCode(verificationId, code);
                } catch (e) {
                  setError(explain(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label>
                Phone number
                <input
                  type="tel"
                  autoComplete="tel"
                  required
                  placeholder="+16505553434"
                  value={phone}
                  disabled={busy || !!verificationId}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </label>
              {verificationId && (
                <>
                  <label>
                    Verification code
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={code}
                      disabled={busy}
                      onChange={(event) =>
                        setCode(event.target.value.replace(/\D/g, ""))
                      }
                    />
                  </label>
                  <p className="rf-note" role="status">
                    Code requested. Read it from the local emulator.
                  </p>
                  <div className="rf-actions">
                    <button
                      type="button"
                      className="rf-text"
                      disabled={busy}
                      onClick={() => {
                        setVerificationId("");
                        setCode("");
                        setError("");
                      }}
                    >
                      Change number
                    </button>
                    <button
                      type="button"
                      className="rf-text"
                      disabled={busy}
                      onClick={send}
                    >
                      Request new code
                    </button>
                  </div>
                </>
              )}
              <button
                className="rf-button primary"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Please wait…"
                  : verificationId
                    ? "Verify code"
                    : "Request test code"}
              </button>
            </form>
          )}
          {error && (
            <p className="rf-error" role="alert">
              {error}
            </p>
          )}
          <div id="phone-auth-test-recaptcha" />
        </div>
      </MobilePage>
    </div>
  );
}

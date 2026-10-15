import { useState } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { useScenario, useSession } from "./context";
import { Phone } from "lucide-react";
import { MobilePage } from "./MobilePage";
import "./Auth.css";
import { Restricted } from "./Shell";

export function Auth({ volunteer = false }: { volunteer?: boolean }) {
  const { signIn, run } = useSession();
  const s = useScenario();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const returnTo =
    params.get("returnTo") || (volunteer ? "/volunteer/home" : "/");
  const safeReturn =
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//") &&
    !returnTo.includes("://")
      ? returnTo
      : "/";
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [step, setStep] = useState("phone");
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const [newUser, setNewUser] = useState(!volunteer);
  function finish() {
    signIn(volunteer ? "volunteer" : "citizen");
    if (volunteer) {
      const status = s.volunteers.find((v) => v.id === "V-018")?.status;
      navigate(
        newUser
          ? "/volunteer/apply"
          : status === "Approved"
            ? safeReturn
            : "/volunteer/application-status",
      );
    } else navigate(safeReturn);
  }
  return (
    <MobilePage title={volunteer?"Volunteer access":"Citizen access"}><div className="ios-auth">
      <div className="ios-auth-intro"><span><Phone size={29}/></span><h2>{step==="phone"?"Continue with your phone":step==="code"?"Verify your phone":"Complete your profile"}</h2><p>{volunteer?"Volunteer access · Approval is required before missions.":"Sign in to manage your own rescue requests."}</p></div>
      <form className="ios-auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          if (step === "phone") {
            if (!/^(\+?60|0)?1\d{8,9}$/.test(phone.replace(/[\s-]/g, ""))) {
              setError("Enter a Malaysian mobile number.");
              return;
            }
            setStep("code");
          } else if (step === "code") {
            if (code !== "123456") {
              setError("Use 123456 for this local verification example.");
              return;
            }
            if (newUser && !volunteer) setStep("profile");
            else {
              const profile = volunteer
                ? s.profiles.volunteer
                : s.profiles.citizen;
              await run({
                type: "profile",
                role: volunteer ? "volunteer" : "citizen",
                name: profile.name,
                phone,
                email: s.profiles.volunteer.email,
              });
              finish();
            }
          } else {
            if (!name.trim()) {
              setError("Enter your full name.");
              return;
            }
            await run({
              type: "profile",
              role: "citizen",
              name: name.trim(),
              phone,
            });
            finish();
          }
        }}
      >
        {step === "phone" && (
          <>
            <label>
              Phone number
              <input
                type="tel"
                autoComplete="tel"
                required
                placeholder="012 345 6789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label className="rf-check">
              <input
                type="checkbox"
                checked={newUser}
                onChange={(e) => setNewUser(e.target.checked)}
              />
              {volunteer
                ? "I am applying as a new Volunteer"
                : "Set up a new Citizen profile"}
            </label>
          </>
        )}
        {step === "code" && (
          <>
            <p>Phone: {phone}</p>
            <label>
              Verification code
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
            </label>
            <p className="rf-note">
              Local simulation: enter <strong>123456</strong>. No SMS is sent.
            </p>
            <div className="rf-actions">
              <button
                type="button"
                className="rf-text"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                }}
              >
                Change number
              </button>
              <button
                type="button"
                className="rf-text"
                onClick={() => setResent(true)}
              >
                Resend code
              </button>
            </div>
            {resent && (
              <p role="status">
                The sample code remains 123456. No SMS was sent.
              </p>
            )}
          </>
        )}
        {step === "profile" && (
          <label>
            Full name
            <input
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
        )}
        {error && (
          <p className="rf-error" role="alert">
            {error}
          </p>
        )}
        <button className="rf-button primary" type="submit">
          {step === "phone"
            ? "Send code"
            : step === "code"
              ? "Verify phone number"
              : "Save profile and continue"}
        </button>
      </form>
      <p className="rf-muted">
        This is a frontend simulation, not Firebase authentication.
      </p>
      {!volunteer && <Link to="/volunteer/login">Volunteer access</Link>}
    </div></MobilePage>
  );
}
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

// UI component for Account.
import { ActionSpinner } from "../../components/ActionSpinner";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router";
import { ArrowLeft } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { useSession } from "../../app/context";
import { authErrorMessage, sendVerification } from "../../lib/googleAuth";
import {
  accessQuery,
  isVolunteerMissionPath,
  safeReturnTo,
} from "./accessFlow";
import type { ProfileContact } from "../common/profileContact";
import { onboardingService } from "./onboardingService";
import type {
  OnboardingService,
  RegistrationRecord,
} from "./onboardingService";
import { ProfileSaved } from "./ProfileSaved";
import { VolunteerAccessLoader } from "./VolunteerAccessLoader";
// Handles Account for this feature.
export function Account({
  volunteer = false,
  preview = false,
  profileService = onboardingService,
  previewContact,
  onPreviewContactSave,
}: {
  volunteer?: boolean;
  preview?: boolean;
  profileService?: OnboardingService;
  previewContact?: ProfileContact;
  onPreviewContactSave?(contact: ProfileContact): void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const destination = pageReturn(location.state, "/", "Home");
  const context = useSession();
  const { authReady, signOut, refreshAuth } = context;
  const session = preview ? null : context.session;
  const activeIdentity = useRef("");
  useLayoutEffect(() => {
    activeIdentity.current = `${session?.uid || ""}:${volunteer}`;
  }, [session?.uid, volunteer]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [params] = useSearchParams();
  const requestedScreen = params.get("returnTo");
  const volunteerDestination = isVolunteerMissionPath(requestedScreen)
    ? requestedScreen
    : "/volunteer/home";
  const openingWorkspace =
    location.pathname === "/volunteer/account" ||
    location.pathname === "/volunteer/application-status";
  const nextScreen =
    requestedScreen === "/sos" ||
    requestedScreen === "/track" ||
    requestedScreen === "/settings#town-preferences"
      ? requestedScreen
      : "/";
  const nextLabel =
    nextScreen === "/sos"
      ? "SOS"
      : nextScreen === "/track"
        ? "Track"
        : nextScreen === "/settings#town-preferences"
          ? "Settings"
          : "Home";
  const [fullName, setName] = useState(
      preview ? previewContact?.fullName || "" : session?.name || "",
    ),
    [phone, setPhone] = useState(preview ? previewContact?.phone || "" : ""),
    [icNumber, setIc] = useState("");
  const [contactEmail, setEmail] = useState(session?.email || ""),
    [organisation, setOrganisation] = useState("");
  const [identityDocument, setIdentity] = useState<File>(),
    [certificate, setCertificate] = useState<File>();
  const [uploaded, setUploaded] = useState(0);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState<{
    uid: string;
    record: RegistrationRecord;
  } | null>(null);
  const saved: Partial<RegistrationRecord> | null =
    preview && volunteer && previewContact
      ? { fullName: previewContact.fullName, status: "pending" }
      : loaded && loaded.uid === session?.uid
        ? loaded.record
        : null;
  const progressPanel = useRef<HTMLElement>(null);
  const previousStatus = useRef<{ uid: string; status: string } | null>(null);
  useEffect(() => {
    if (!volunteer || !session?.uid || !saved?.status) return;
    const previous = previousStatus.current;
    previousStatus.current = { uid: session.uid, status: saved.status };
    if (
      previous?.uid !== session.uid ||
      previous.status === saved.status ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const effect = progressPanel.current?.animate?.(
      [
        { boxShadow: "0 0 0 3px var(--rf-blue)" },
        { boxShadow: "0 0 0 0 transparent" },
      ],
      { duration: 500, easing: "ease-out" },
    );
    return () => effect?.cancel();
  }, [volunteer, session?.uid, saved?.status]);
  const [loading, setLoading] = useState(true),
    [loadError, setLoadError] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  useEffect(() => {
    let active = true;
    // Reset sensitive memory when synchronising a different account or server reload.
    // oxlint-disable-next-line react/set-state-in-effect
    setLoaded(null);
    setLoading(true);
    setLoadError(false);
    setBusy(false);
    setError("");
    setNotice("");
    if (!preview) {
      setName(session?.name || "");
      setPhone("");
      setIc("");
      setEmail(session?.email || "");
      setOrganisation("");
      setIdentity(undefined);
      setCertificate(undefined);
    }
    if (
      preview ||
      !session?.uid ||
      session.requiresVerification ||
      !profileService.load
    ) {
      setLoading(false);
      return;
    }
    profileService
      .load(session.uid, volunteer ? "volunteer" : "citizen")
      .then((record) => {
        if (!active) return;
        if (record) setLoaded({ uid: session.uid!, record });
        if (record) {
          setName(record.fullName);
          setPhone(record.phone);
          setIc(record.icNumber);
          setEmail(record.contactEmail || session.email || "");
          setOrganisation(record.organisation || "");
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(true);
          setError(
            "Your saved registration could not be loaded. Retry before continuing.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    preview,
    session?.uid,
    session?.requiresVerification,
    session?.email,
    session?.name,
    volunteer,
    profileService,
    loadVersion,
  ]);
  if (!authReady) return <p role="status">Checking sign-in…</p>;
  if (!session && !preview)
    return (
      <Navigate
        to={`/access${accessQuery(safeReturnTo(params.get("returnTo") || (volunteer ? "/volunteer/profile" : "/profile")))}`}
        state={location.state}
        replace
      />
    );
  const requiresVerification = session?.requiresVerification;
  if (!preview && !requiresVerification && loading)
    return volunteer ? (
      <VolunteerAccessLoader />
    ) : (
      <section className="access-page">
        <p role="status">Loading your saved registration…</p>
      </section>
    );
  if (!preview && loadError)
    return (
      <section className="access-page">
        <p role="alert">{error}</p>
        <button
          className="access-primary"
          onClick={() => setLoadVersion((value) => value + 1)}
        >
          Retry loading
        </button>
        <button
          className="access-signout"
          onClick={() => {
            void signOut();
          }}
        >
          Sign out
        </button>
      </section>
    );
  if (
    !volunteer &&
    !preview &&
    !requiresVerification &&
    saved &&
    (location.pathname === "/account" || notice === "Your profile was saved.")
  ) {
    return <Navigate to={nextScreen} state={location.state} replace />;
  }
  if (
    preview &&
    !volunteer &&
    notice === "Contact details saved for this preview only."
  )
    return (
      <ProfileSaved
        to="/dev/preview/sos"
        label="SOS preview"
        state={location.state}
        preview
        onEdit={() => setNotice("")}
      />
    );
  if (
    !preview &&
    volunteer &&
    saved?.status === "approved" &&
    openingWorkspace
  ) {
    return (
      <Navigate to={volunteerDestination} state={location.state} replace />
    );
  }
  if (volunteer && saved)
    return (
      <section className="access-page application-status-page">
        <header>
          <span
            className="access-role-art volunteer-portrait"
            aria-hidden="true"
          />
          <h1>
            {saved.status === "pending"
              ? "Application submitted"
              : saved.status === "rejected"
                ? "Application not approved"
                : saved.status === "approved"
                  ? "Application approved"
                  : "Application status"}
          </h1>
          <p>{saved.fullName}</p>
        </header>
        <section
          className="tracking-timeline-box"
          aria-label="Application progress"
          ref={progressPanel}
        >
          <h2>Application progress</h2>
          <ol>
            <li className="is-confirmed">
              <strong>Application submitted</strong>
              <small>Your application and documents were received.</small>
            </li>
            <li
              className={
                saved.status === "approved" || saved.status === "rejected"
                  ? "is-confirmed"
                  : "is-pending"
              }
              aria-current={saved.status === "pending" ? "step" : undefined}
            >
              <strong>Admin review</strong>
              <small>
                {saved.status === "pending"
                  ? "Awaiting Admin review"
                  : saved.status === "approved" || saved.status === "rejected"
                    ? "Review complete"
                    : "Status unavailable"}
              </small>
            </li>
            <li
              className={
                saved.status === "approved" ? "is-confirmed" : "is-pending"
              }
              aria-current={
                saved.status === "approved" || saved.status === "rejected"
                  ? "step"
                  : undefined
              }
            >
              <strong>Mission access</strong>
              <small>
                {saved.status === "approved"
                  ? "Approved for missions"
                  : saved.status === "rejected"
                    ? "Application not approved"
                    : "Requires approval"}
              </small>
            </li>
          </ol>
        </section>
        {saved.reviewReason && <p>{saved.reviewReason}</p>}
        {saved.status === "approved" && session?.uid && (
          <>
            {(saved.volunteerCode || saved.volunteerId) && (
              <p>Volunteer ID: {saved.volunteerCode || saved.volunteerId}</p>
            )}
            <Link className="access-primary" to="/volunteer/home">
              Open Volunteer Home
            </Link>
          </>
        )}
        {error && (
          <p role="alert" className="access-error">
            {error}
          </p>
        )}
        <Link className="access-primary" to="/">
          Return to public Home
        </Link>
        {!preview && (
          <button
            className="access-google"
            disabled={busy}
            onClick={() => setLoadVersion((value) => value + 1)}
          >
            Refresh status
          </button>
        )}
        {!preview && (
          <button
            className="access-signout"
            onClick={() => {
              void signOut();
            }}
          >
            Sign out
          </button>
        )}
      </section>
    );
  // Handles verify for this feature.
  async function verify(check: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (check) {
        const verified = await refreshAuth?.();
        setNotice(
          verified
            ? "Email verified."
            : "Verification is still pending. Open the latest link in your inbox, then try again.",
        );
      } else {
        await sendVerification();
        setNotice("Verification email sent. Check your inbox and spam folder.");
      }
    } catch (issue) {
      setError(authErrorMessage(issue));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="access-page onboarding-page">
      <Link
        className="access-back"
        to={preview ? "/dev/preview" : destination.to}
        state={appBackState(location.state)}
      >
        <ArrowLeft size={19} />
        {preview ? "Screens" : destination.label}
      </Link>
      <header>
        <span
          className={
            volunteer ? "access-role-art volunteer-portrait" : "access-role-art"
          }
          aria-hidden="true"
        />
        <h1>
          {requiresVerification
            ? "Verify your email"
            : volunteer
              ? "Volunteer application"
              : "Complete your profile"}
        </h1>
        <p>
          {requiresVerification
            ? "Open the verification link sent to your email before continuing."
            : volunteer
              ? "Provide your details and documents for Admin review."
              : "Add your basic details to continue."}
        </p>
      </header>
      <div className="access-identity">
        {session?.email || "Profile preview"}
      </div>
      {requiresVerification ? (
        <div className="access-form">
          <button
            className="access-primary"
            disabled={busy}
            onClick={() => {
              void verify(true);
            }}
          >
            I have verified my email
          </button>
          <button
            className="access-google"
            disabled={busy}
            onClick={() => {
              void verify(false);
            }}
          >
            Resend verification email
          </button>
        </div>
      ) : (
        <form
          className="access-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setUploaded(0);
            setError("");
            setNotice("");
            if (preview && onPreviewContactSave) {
              if (!fullName.trim() || !phone.trim()) {
                setError("Enter a full name and contact phone number.");
                setBusy(false);
                return;
              }
              onPreviewContactSave({
                fullName: fullName.trim(),
                phone: phone.trim(),
              });
              setNotice("Contact details saved for this preview only.");
              setBusy(false);
              return;
            }
            if (!session?.uid || preview) {
              setError(
                "This preview does not save details. Sign in to use your account.",
              );
              setBusy(false);
              return;
            }
            const submittedIdentity = activeIdentity.current;
            // Handles still Current for this feature.
            const stillCurrent = () =>
              mounted.current && activeIdentity.current === submittedIdentity;
            try {
              const input = {
                fullName: fullName.trim(),
                phone: phone.trim(),
                icNumber: icNumber.trim(),
                contactEmail,
                organisation,
                identityDocument,
                certificate,
              };
              if (volunteer)
                await profileService.submit(
                  session.uid,
                  "volunteer",
                  input,
                  (count) => {
                    if (stillCurrent()) setUploaded(count);
                  },
                );
              else await profileService.submit(session.uid, "citizen", input);
              if (!stillCurrent()) return;
              if (volunteer) {
                setIdentity(undefined);
                setCertificate(undefined);
                navigate("/volunteer/application-status", { replace: true });
                setLoadVersion((value) => value + 1);
              } else
                setLoaded({
                  uid: session.uid,
                  record: {
                    fullName: fullName.trim(),
                    phone: phone.trim(),
                    icNumber: icNumber.trim(),
                  },
                });
              setNotice(
                volunteer
                  ? "Application submitted for review. Mission access requires Admin approval."
                  : "Your profile was saved.",
              );
            } catch (issue) {
              if (stillCurrent())
                setError(
                  issue instanceof Error
                    ? issue.message
                    : "Your details could not be saved. Please try again.",
                );
            } finally {
              if (stillCurrent()) setBusy(false);
            }
          }}
        >
          {volunteer && (
            <h2 className="application-section-title">Personal details</h2>
          )}
          <label>
            {volunteer ? "Full name as on IC" : "Full name"}
            <input
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Contact phone number
            <input
              required
              type="tel"
              autoComplete="tel"
              placeholder="+60"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <label>
            IC number
            <input
              required
              autoComplete="off"
              value={icNumber}
              onChange={(e) => setIc(e.target.value)}
              aria-describedby="ic-privacy"
            />
          </label>
          <small id="ic-privacy">
            Private identity information. This is not shown on public maps or
            case cards.
          </small>
          {volunteer && (
            <>
              <label>
                Contact email
                <input
                  type="email"
                  required
                  readOnly={!preview}
                  autoComplete="email"
                  value={contactEmail}
                  onChange={(event) => {
                    if (preview) setEmail(event.target.value);
                  }}
                />
              </label>
              <label>
                Organisation (optional)
                <input
                  value={organisation}
                  onChange={(e) => setOrganisation(e.target.value)}
                />
              </label>
              <h2 className="application-section-title">
                Supporting documents
              </h2>
              <label>
                Identity document
                <input
                  type="file"
                  required
                  aria-describedby="identity-file-help"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setIdentity(e.target.files?.[0])}
                />
              </label>
              <small id="identity-file-help">
                Upload a clear copy of your IC. PDF, JPEG or PNG, up to 5 MB.
              </small>
              <label>
                Volunteer / rescue certification
                <input
                  type="file"
                  required
                  aria-describedby="certificate-file-help"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setCertificate(e.target.files?.[0])}
                />
              </label>
              <small id="certificate-file-help">
                Upload a readable volunteer or rescue certificate. PDF, JPEG or
                PNG, up to 5 MB.
              </small>
              <small>Approval is required before accessing missions.</small>
            </>
          )}
          <button className="access-primary" disabled={busy}>
            {busy && <ActionSpinner />}
            {busy
              ? volunteer
                ? uploaded < 2
                  ? `Uploading documents (${uploaded} of 2)…`
                  : "Saving your application…"
                : "Saving…"
              : volunteer
                ? "Submit application"
                : "Save and continue"}
          </button>
          {busy && volunteer && (
            <span className="citizen-map-sr" role="status">
              {uploaded < 2
                ? `${uploaded} of 2 documents uploaded`
                : "Saving your application…"}
            </span>
          )}
        </form>
      )}
      {error && (
        <p className="access-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="access-notice" role="status">
          {notice}
        </p>
      )}
      {(notice || saved) && !requiresVerification && !volunteer && (
        <Link
          className="access-guest"
          to={preview ? "/dev/preview/sos" : nextScreen}
          state={location.state}
        >
          {preview ? "Continue" : `Continue to ${nextLabel}`}
        </Link>
      )}
      {!preview && (
        <button
          type="button"
          className="access-signout"
          onClick={() => {
            void signOut();
          }}
        >
          Sign out
        </button>
      )}
      <Link
        className="access-guest"
        to={`/access${accessQuery(safeReturnTo(params.get("returnTo")))}`}
        state={location.state}
      >
        Choose a different role
      </Link>
    </section>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { pageReturn } from "../../app/navigation";
import { useSession } from "../../app/context";
import { authErrorMessage, sendVerification } from "../../lib/googleAuth";
import { accessQuery, isVolunteerMissionPath, safeReturnTo } from "./accessFlow";
import type { ProfileContact } from "../common/profileContact";
import { onboardingService } from "./onboardingService";
import type { OnboardingService, RegistrationRecord } from "./onboardingService";
export function Account({ volunteer = false, preview = false, profileService = onboardingService, previewContact, onPreviewContactSave }: { volunteer?: boolean; preview?: boolean; profileService?: OnboardingService; previewContact?: ProfileContact; onPreviewContactSave?(contact: ProfileContact): void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const destination = pageReturn(location.state, "/", "Home");
  const context = useSession();
  const { authReady, signOut, refreshAuth, volunteerIdConfirmed, confirmVolunteerId } = context;
  const session = preview ? null : context.session;
  const activeIdentity = useRef("");
  useLayoutEffect(() => { activeIdentity.current = `${session?.uid || ""}:${volunteer}`; }, [session?.uid, volunteer]);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [params] = useSearchParams();
  const requestedScreen = params.get("returnTo");
  const missionDestination = isVolunteerMissionPath(requestedScreen) ? requestedScreen : "/volunteer/missions";
  const nextScreen = requestedScreen === "/sos" || requestedScreen === "/track" ? requestedScreen : "/";
  const nextLabel = nextScreen === "/sos" ? "SOS" : nextScreen === "/track" ? "Track" : "Home";
  const [fullName, setName] = useState(preview ? previewContact?.fullName || "" : session?.name || ""), [phone, setPhone] = useState(preview ? previewContact?.phone || "" : ""), [icNumber, setIc] = useState("");
  const [contactEmail, setEmail] = useState(session?.email || ""), [organisation, setOrganisation] = useState("");
  const [identityDocument, setIdentity] = useState<File>(), [certificate, setCertificate] = useState<File>();
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [saved, setSaved] = useState<RegistrationRecord | null>(null);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  useEffect(() => {
    let active = true;
    // Reset sensitive memory when synchronising a different account or server reload.
    // oxlint-disable-next-line react/set-state-in-effect
    setSaved(null); setLoading(true); setLoadError(false);
    setBusy(false); setError(""); setNotice("");
    if (!preview) { setName(session?.name || ""); setPhone(""); setIc(""); setEmail(session?.email || ""); setOrganisation(""); setIdentity(undefined); setCertificate(undefined); }
    if (preview || !session?.uid || session.requiresVerification || !profileService.load) { setLoading(false); return; }
    profileService.load(session.uid, volunteer ? "volunteer" : "citizen").then(record => {
      if (!active) return;
      setSaved(record);
      if (record) { setName(record.fullName); setPhone(record.phone); setIc(record.icNumber); setEmail(record.contactEmail || session.email || ""); setOrganisation(record.organisation || ""); }
    }).catch(() => {
      if (active) { setLoadError(true); setError("Your saved registration could not be loaded. Retry before continuing."); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [preview, session?.uid, session?.requiresVerification, session?.email, session?.name, volunteer, profileService, loadVersion]);
  if (!authReady) return <p role="status">Checking sign-in…</p>;
  if (!session && !preview) return <Navigate to={`/access${accessQuery(safeReturnTo(params.get("returnTo") || (volunteer ? "/volunteer/profile" : "/profile")))}`} state={location.state} replace />;
  const requiresVerification = session?.requiresVerification;
  if (!preview && !requiresVerification && loading) return <section className="access-page"><p role="status">Loading your saved registration…</p></section>;
  if (!preview && loadError) return <section className="access-page"><p role="alert">{error}</p><button className="access-primary" onClick={() => setLoadVersion(value => value + 1)}>Retry loading</button><button className="access-signout" onClick={() => { void signOut(); }}>Sign out</button></section>;
  if (!preview && !volunteer && saved && location.pathname === "/account") return <section className="access-page">
    <header><h1>Registration complete</h1><p>{saved.fullName}</p></header>
    <p>Your profile has been saved to your account.</p>
    <Link className="access-primary" to={nextScreen} state={location.state}>Continue to {nextLabel}</Link>
    <Link className="access-google" to="/profile">Edit profile</Link>
    <button className="access-signout" onClick={() => { void signOut(); }}>Sign out</button>
  </section>;
  if (!preview && volunteer && saved) return <section className="access-page">
    <header><h1>{saved.status === "pending" ? "Application submitted" : saved.status === "rejected" ? "Application not approved" : saved.status === "approved" ? "Application approved" : "Application status"}</h1><p>{saved.fullName}</p></header>
    <section className="tracking-timeline-box" aria-label="Application progress">
      <h2>Application progress</h2>
      <ol>
        <li className="is-confirmed"><strong>Application submitted</strong><small>Your application and documents were received.</small></li>
        <li className={saved.status === "approved" || saved.status === "rejected" ? "is-confirmed" : "is-pending"}
          aria-current={saved.status === "pending" ? "step" : undefined}>
          <strong>Admin review</strong>
          <small>{saved.status === "pending" ? "Awaiting Admin review" : saved.status === "approved" || saved.status === "rejected" ? "Review complete" : "Status unavailable"}</small>
        </li>
        <li className={saved.status === "approved" ? "is-confirmed" : "is-pending"}
          aria-current={saved.status === "approved" || saved.status === "rejected" ? "step" : undefined}>
          <strong>Mission access</strong>
          <small>{saved.status === "approved" ? "Approved for missions" : saved.status === "rejected" ? "Application not approved" : "Requires approval"}</small>
        </li>
      </ol>
    </section>
    {saved.reviewReason && <p>{saved.reviewReason}</p>}
    {saved.status === "approved" && session?.uid && <>
      {(saved.volunteerCode || saved.volunteerId) && <p>Volunteer ID: {saved.volunteerCode || saved.volunteerId}</p>}
      {saved.volunteerCode && !volunteerIdConfirmed
        ? <ConfirmVolunteerId key={session.uid + ":" + saved.volunteerCode} expected={saved.volunteerCode} onConfirmed={() => {
          confirmVolunteerId?.(session.uid!);
          navigate(missionDestination, { state: location.state, replace: true });
        }} />
        : <Link className="access-primary" to={missionDestination} state={location.state}
          onClick={() => confirmVolunteerId?.(session.uid!)}>View missions</Link>}
    </>}
    <Link className="access-primary" to="/">Return to public Home</Link>
    <button className="access-google" onClick={() => setLoadVersion(value => value + 1)}>Refresh status</button>
    <button className="access-signout" onClick={() => { void signOut(); }}>Sign out</button>
  </section>;
  async function verify(check: boolean) {
    setBusy(true); setError(""); setNotice("");
    try {
      if (check) { const verified = await refreshAuth?.(); setNotice(verified ? "Email verified." : "Verification is still pending. Open the latest link in your inbox, then try again."); }
      else { await sendVerification(); setNotice("Verification email sent. Check your inbox and spam folder."); }
    } catch (issue) { setError(authErrorMessage(issue)); } finally { setBusy(false); }
  }
  return <section className="access-page onboarding-page">
    <Link className="access-back" to={preview ? "/dev/preview" : destination.to}><ArrowLeft size={19} />{preview ? "Screens" : destination.label}</Link>
    <header><h1>{requiresVerification ? "Verify your email" : volunteer ? "Volunteer application" : "Complete your profile"}</h1><p>{requiresVerification ? "Open the verification link sent to your email before continuing." : volunteer ? "Provide your details and documents for Admin review." : "Add your basic details to continue."}</p></header>
    <div className="access-identity">{session?.email || "Profile preview"}</div>
    {requiresVerification ? <div className="access-form"><button className="access-primary" disabled={busy} onClick={() => { void verify(true); }}>I have verified my email</button><button className="access-google" disabled={busy} onClick={() => { void verify(false); }}>Resend verification email</button></div> :
    <form className="access-form" onSubmit={async event => {
      event.preventDefault(); setBusy(true); setError(""); setNotice("");
      if (preview && onPreviewContactSave) {
        if (!fullName.trim() || !phone.trim()) { setError("Enter a full name and contact phone number."); setBusy(false); return; }
        onPreviewContactSave({ fullName: fullName.trim(), phone: phone.trim() }); setNotice("Contact details saved for this preview only."); setBusy(false); return;
      }
      if (!session?.uid || preview) { setError("This preview does not save details. Sign in to use your account."); setBusy(false); return; }
      const submittedIdentity = activeIdentity.current;
      const stillCurrent = () => mounted.current && activeIdentity.current === submittedIdentity;
      try {
        await profileService.submit(session.uid, volunteer ? "volunteer" : "citizen", { fullName: fullName.trim(), phone: phone.trim(), icNumber: icNumber.trim(), contactEmail, organisation, identityDocument, certificate });
        if (!stillCurrent()) return;
        if (volunteer) { setIdentity(undefined); setCertificate(undefined); setLoadVersion(value => value + 1); }
        else setSaved({ fullName: fullName.trim(), phone: phone.trim(), icNumber: icNumber.trim() });
        setNotice(volunteer ? "Application submitted for review. Mission access requires Admin approval." : "Your profile was saved.");
      } catch (issue) { if (stillCurrent()) setError(issue instanceof Error ? issue.message : "Your details could not be saved. Please try again."); }
      finally { if (stillCurrent()) setBusy(false); }
    }}>
      <label>Full name<input required autoComplete="name" value={fullName} onChange={e => setName(e.target.value)} /></label>
      <label>Contact phone number<input required type="tel" autoComplete="tel" placeholder="+60" value={phone} onChange={e => setPhone(e.target.value)} aria-describedby="contact-phone-status" /></label>
      <small id="contact-phone-status">Contact number · Unverified</small>
      <label>IC number<input required autoComplete="off" value={icNumber} onChange={e => setIc(e.target.value)} aria-describedby="ic-privacy" /></label>
      <small id="ic-privacy">Private identity information. This is not shown on public maps or case cards.</small>
      {volunteer && <>
        <label>Contact email<input type="email" required autoComplete="email" value={contactEmail} onChange={e => setEmail(e.target.value)} /></label>
        <label>Organisation (optional)<input value={organisation} onChange={e => setOrganisation(e.target.value)} /></label>
        <label>Identity document<input type="file" required accept=".pdf,.jpg,.jpeg,.png" onChange={e => setIdentity(e.target.files?.[0])} /></label>
        <label>Volunteer / rescue certification<input type="file" required accept=".pdf,.jpg,.jpeg,.png" onChange={e => setCertificate(e.target.files?.[0])} /></label>
        <small>Approval is required before accessing missions.</small>
      </>}
      <button className="access-primary" disabled={busy}>{busy ? "Saving…" : volunteer ? "Submit application" : "Save and continue"}</button>
    </form>}
    {error && <p className="access-error" role="alert">{error}</p>}{notice && <p className="access-notice" role="status">{notice}</p>}
    {(notice || saved) && !requiresVerification && !volunteer && <Link className="access-guest" to={preview ? "/dev/preview/sos" : nextScreen} state={location.state}>{preview ? "Continue" : `Continue to ${nextLabel}`}</Link>}
    {!preview && <button type="button" className="access-signout" onClick={() => { void signOut(); }}>Sign out</button>}
    <Link className="access-guest" to={`/access${accessQuery(safeReturnTo(params.get("returnTo")))}`} state={location.state}>Choose a different role</Link>
  </section>;
}

function ConfirmVolunteerId({ expected, onConfirmed }: { expected: string; onConfirmed(): void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  return <form className="access-form" aria-labelledby="confirm-volunteer-heading" onSubmit={event => {
    event.preventDefault();
    if (value !== expected) { setError("That ID does not match your approved application."); return; }
    onConfirmed();
  }}>
    <h2 id="confirm-volunteer-heading">Confirm your Volunteer ID</h2>
    <label>Four-digit Volunteer ID
      <input inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]{4}" required value={value}
        aria-invalid={!!error} aria-describedby={error ? "volunteer-id-error" : undefined}
        onChange={event => { setValue(event.target.value); setError(""); }} />
    </label>
    {error && <p id="volunteer-id-error" className="access-error" role="alert">{error}</p>}
    <button className="access-primary">Confirm ID</button>
  </form>;
}

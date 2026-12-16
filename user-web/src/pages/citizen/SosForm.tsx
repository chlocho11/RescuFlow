// UI component for Sos Form.
import { ActionSpinner } from "../../components/ActionSpinner";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { profileContactSource } from "../common/profileContact";
import type { ProfileContactSource } from "../common/profileContact";
import { useSession } from "../../app/context";
import { SosDetails } from "./SosDetails";
import { SosReview } from "./SosReview";
import { SosProgress } from "./SosProgress";
import { emptySosInput } from "./sosModel";
import { sosSubmissionService } from "./sosService";
import type { SosInput } from "./sosModel";
import type { SosReceipt, SosSubmissionService } from "./sosService";
type SosFormProps = {
  preview?: boolean;
  submissionService?: SosSubmissionService;
  contactSource?: ProfileContactSource;
};
import { StatusTimeline } from "../../components/StatusTimeline";
import { requestTime } from "./trackingData";

// Handles Sos Form for this feature.
export function SosForm({
  preview = false,
  submissionService = sosSubmissionService,
  contactSource = profileContactSource,
}: SosFormProps) {
  const { session } = useSession();
  const actorUid = preview ? undefined : session?.uid;
  return (
    <SosWorkspace
      key={preview ? "preview" : actorUid || "guest"}
      preview={preview}
      submissionService={submissionService}
      contactSource={contactSource}
      actorUid={actorUid}
    />
  );
}
// Handles Sos Workspace for this feature.
function SosWorkspace({
  preview,
  submissionService,
  actorUid,
  contactSource,
}: {
  preview: boolean;
  submissionService: SosSubmissionService;
  actorUid?: string;
  contactSource: ProfileContactSource;
}) {
  const location = useLocation();
  const destination = pageReturn(location.state, "/", "Home");
  const [value, setValue] = useState(emptySosInput);
  const [step, setStep] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [receipt, setReceipt] = useState<SosReceipt>();
  const receiptRef = useRef<SosReceipt | undefined>(undefined);
  const contactEdited = useRef(false);
  const [contactStatus, setContactStatus] = useState<
    "loading" | "unavailable" | "failed" | "ready"
  >(actorUid || preview ? "loading" : "unavailable");
  useEffect(() => {
    const controller = new AbortController();
    if (actorUid || preview)
      void contactSource
        .read({ actorUid, signal: controller.signal })
        .then((contact) => {
          if (controller.signal.aborted) return;
          setContactStatus(contact ? "ready" : "unavailable");
          if (
            contact &&
            !controller.signal.aborted &&
            !contactEdited.current &&
            !receiptRef.current
          )
            setValue((previous) => ({ ...previous, contact: { ...contact } }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setContactStatus("failed");
        });
    return () => controller.abort();
  }, [actorUid, preview, contactSource]);
  const submissionKey = useRef(crypto.randomUUID());
  const pending = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);
  // Handles edit for this feature.
  function edit() {
    setStep(0);
    setError("");
  }
  // Handles update for this feature.
  function update(input: SosInput) {
    if (input.contact !== value.contact) contactEdited.current = true;
    setValue(input);
    submissionKey.current = crypto.randomUUID();
    setError("");
  }
  // Handles submit for this feature.
  async function submit() {
    if (busy) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await submissionService.submit(value, {
        actorUid,
        submissionKey: submissionKey.current,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (!result.reference || !Number.isFinite(Date.parse(result.receivedAt)))
        throw new Error("Submission could not be confirmed. Please try again.");
      receiptRef.current = result;
      setReceipt(result);
      setStep(2);
    } catch (issue) {
      if (!controller.signal.aborted)
        setError(
          issue instanceof Error
            ? issue.message
            : "Submission could not be confirmed. Your details remain here.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <section className="sos-page">
      <header>
        {step === 1 ? (
          <button
            type="button"
            className="sos-back"
            aria-label={receipt ? "Back to receipt" : "Back to edit"}
            disabled={busy}
            onClick={() => (receipt ? setStep(2) : edit())}
          >
            <ArrowLeft size={20} />
          </button>
        ) : (
          <Link
            className="sos-back"
            to={preview ? "/dev/preview" : destination.to}
            state={appBackState(location.state)}
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </Link>
        )}
        <h1 ref={heading} tabIndex={-1}>
          {step === 0
            ? "Request rescue"
            : step === 1
              ? "Review request"
              : "Request received"}
        </h1>
      </header>
      <SosProgress step={step} />
      {step === 0 ? (
        <SosDetails
          value={value}
          contactStatus={contactStatus}
          onChange={update}
          onReview={() => setStep(1)}
        />
      ) : step === 1 ? (
        <>
          <SosReview
            value={value}
            onEdit={edit}
            busy={busy || !!receipt}
            onContactChange={
              receipt ? undefined : (contact) => update({ ...value, contact })
            }
          />
          {error && (
            <p className="sos-error" role="alert">
              {error}
            </p>
          )}
          {!receipt && (
            <button
              type="button"
              className="sos-submit"
              disabled={busy}
              aria-busy={busy}
              onClick={() => {
                void submit();
              }}
            >
              {busy && <ActionSpinner />}
              {busy ? "Sending…" : error ? "Try again" : "Submit SOS"}
            </button>
          )}
          <button
            type="button"
            className="sos-secondary"
            disabled={busy}
            onClick={() => (receipt ? setStep(2) : edit())}
          >
            {receipt ? "Back to receipt" : "Back to edit"}
          </button>
        </>
      ) : (
        <div className="sos-receipt">
          <span className="sos-receipt-icon">
            <Check size={30} />
          </span>
          <small>Request reference</small>
          <strong>{receipt?.reference}</strong>
          <h2>Your request has been received.</h2>
          <p>Awaiting Admin review. A Volunteer has not been assigned yet.</p>
          {receipt && (
            <StatusTimeline
              events={[
                { label: "Received", at: receipt.receivedAt },
                { label: "Admin review" },
                { label: "Assigned" },
              ]}
              formatTime={requestTime}
            />
          )}
          <Link
            className="sos-submit"
            to={preview ? "/dev/preview/track" : "/track"}
            state={{ requestReference: receipt?.reference }}
          >
            Track request
          </Link>
          <button className="sos-secondary" onClick={() => setStep(1)}>
            View submitted details
          </button>
        </div>
      )}
    </section>
  );
}

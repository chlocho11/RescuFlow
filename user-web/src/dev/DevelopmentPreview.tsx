import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Account } from "../pages/auth/Account";
import { SosForm } from "../pages/citizen/SosForm";
import type { SosInput } from "../pages/citizen/sosModel";
import type { SosReceipt, SosSubmissionService } from "../pages/citizen/sosService";
import { BottomNavigation } from "../components/navigation/BottomNavigation";
export type PreviewSubmission = { input: SosInput; receipt: SosReceipt };
export default function DevelopmentPreview() {
  const { screen } = useParams();
  const [submissions, setSubmissions] = useState<PreviewSubmission[]>([]);
  const receipts = useRef(new Map<string, SosReceipt>());
  const submissionService = useMemo<SosSubmissionService>(() => ({
    async submit(input, command) {
      if (command.signal.aborted) throw new Error("Preview cancelled");
      const prior = receipts.current.get(command.submissionKey);
      if (prior) return prior;
      const receipt = { reference: `PREVIEW-${receipts.current.size + 1}`, receivedAt: new Date().toISOString() };
      receipts.current.set(command.submissionKey, receipt);
      setSubmissions(previous => [{ input, receipt }, ...previous]);
      return receipt;
    },
  }), []);
  return <div className="rf-preview-root">
    <aside className="rf-preview-notice">Development preview · No real submissions <Link to="/dev/preview">Screens</Link><Link to="/">Exit</Link></aside>
    {screen === "profile" ? <Account preview /> : screen === "volunteer-profile" ? <Account preview volunteer /> : screen === "sos" ? <div className="rf-app rf-citizen rf-preview-app"><SosForm preview submissionService={submissionService} /><BottomNavigation preview /></div> : <section className="access-page">
      <header><h1>Screen previews</h1><p>Browse without signing in. No account is created.</p></header>
      <div className="access-form"><Link className="access-google" to="/dev/preview/sos">SOS submission</Link><Link className="access-google" to="/dev/preview/profile">Citizen profile</Link><Link className="access-google" to="/dev/preview/volunteer-profile">Volunteer application</Link></div>
      {!!submissions.length && <p>{submissions.length} request preview(s) in memory. Leaving this preview resets them.</p>}
    </section>}
  </div>;
}

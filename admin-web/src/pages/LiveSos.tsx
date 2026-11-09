import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { authErrorMessage, emailSignIn, firebaseSignOut, googleSignIn, observeIdentity } from "../../../user-web/src/lib/googleAuth";
import { supabase } from "../../../user-web/src/lib/supabase";
import { Heading, Section } from "../../../user-web/src/components/ui";
import { ReportPhotos } from "../../../user-web/src/pages/citizen/ReportPhotos";
import type { SosInput } from "../../../user-web/src/pages/citizen/sosModel";

type Row = {
  reference: string; received_at: string; status: "under_review" | "approved" | "rejected" | "assigned";
  review_note: string | null; original: Omit<SosInput, "photos">;
  citizen_sos_photos: { ordinal: number; name: string }[];
};
const labels = { under_review: "Under review", approved: "Approved", rejected: "Rejected", assigned: "Assigned" };
const time = (value: string) => new Date(value).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" });

export function LiveSos() {
  const { id } = useParams();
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
    <Heading title="SOS Requests" subtitle="Review submitted Citizen requests" />
    <p><Link to="/login">Admin workspace</Link>{uid && <> · <button type="button" disabled={busy} onClick={() => void authenticate(firebaseSignOut)}>Sign out</button></>}</p>
    {authIssue && <p role="alert">{authIssue}</p>}
    {uid === undefined ? <p role="status">Checking sign-in…</p> : uid ? <ReviewWorkspace key={uid + ":" + (id ?? "")} id={id} /> :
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

function ReviewWorkspace({ id }: { id?: string }) {
  const [rows, setRows] = useState<Row[]>();
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const permission = await supabase.rpc("can_review_citizen_sos").abortSignal(controller.signal);
      if (permission.error) throw new Error("SOS reviewer access could not be checked.");
      if (permission.data !== true) throw new Error("This account does not have SOS reviewer access.");
      const request = supabase.from("citizen_sos_requests")
        .select("reference,received_at,status,review_note,original,citizen_sos_photos(ordinal,name)");
      const result = await (id ? request.eq("reference", id) : request.order("received_at", { ascending: false }).limit(100)).abortSignal(controller.signal);
      if (result.error) throw new Error("Requests could not be loaded.");
      if (!controller.signal.aborted) setRows(result.data as Row[]);
    }
    void load().catch((issue: unknown) => {
      if (!controller.signal.aborted) { setRows(undefined); setError(issue instanceof Error ? issue.message : "Requests could not be loaded."); }
    });
    return () => controller.abort();
  }, [id, revision]);

  async function review(reference: string, decision: "approved" | "rejected") {
    if (decision === "rejected" && !note.trim()) { setError("Enter a reason the Citizen can see."); return; }
    setBusy(true); setError("");
    try {
      const { error: issue } = await supabase.rpc("review_citizen_sos", { p_reference: reference, p_decision: decision, p_note: note });
      if (issue) throw new Error(issue.code === "40001" ? "This request was already reviewed. Refresh to see the decision." : "The review could not be confirmed. Refresh before trying again.");
      setRows(undefined);
      setRevision(value => value + 1);
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Review could not be confirmed."); }
    finally { setBusy(false); }
  }

  const row = rows?.[0];
  const facts = row?.original;
  return <section className="admin-queue-surface">
    <div className="rf-toolbar">{id && <Link to="/sos">Back to SOS Requests</Link>}<button className="rf-button" disabled={busy} onClick={() => { setRows(undefined); setError(""); setRevision(value => value + 1); }}>Refresh</button></div>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p role="status">Loading SOS requests…</p>}
    {rows?.length === 0 && <p>{id ? "Request not found." : "No submitted requests."}</p>}
    {!id && !!rows?.length && <div className="rf-table-wrap"><table className="rf-table">
      <thead><tr><th>Reference</th><th>Situation</th><th>People</th><th>Status</th><th>Received (MYT)</th><th>Action</th></tr></thead>
      <tbody>{rows.map(item => <tr key={item.reference}>
        <td>{item.reference}</td><td>{item.original.emergency}<small>{item.original.location.address}</small></td><td>{item.original.people}</td><td>{labels[item.status]}</td><td>{time(item.received_at)}</td><td><Link to={`/sos/${item.reference}`}>Review</Link></td>
      </tr>)}</tbody>
    </table></div>}
    {id && row && facts && <>
      <Section title="Original Citizen submission">
        <p>{row.reference} · {labels[row.status]} · {time(row.received_at)} MYT</p>
        <p>{facts.description}</p>
        <dl className="rf-facts">
          <div><dt>Emergency</dt><dd>{facts.emergency}</dd></div>
          <div><dt>Water level</dt><dd>{facts.waterLevel}</dd></div>
          <div><dt>People</dt><dd>{facts.people}</dd></div>
          <div><dt>Extra help</dt><dd>{facts.extraHelp.join(", ") || "None reported"}</dd></div>
          <div><dt>Reported urgency</dt><dd>{facts.reportedUrgency || "Not specified"}</dd></div>
          <div><dt>Location</dt><dd>{facts.location.address} {facts.location.point?.lat}, {facts.location.point?.lng}</dd></div>
          {facts.contact && <div><dt>Contact</dt><dd>{facts.contact.fullName} · {facts.contact.phone}</dd></div>}
        </dl>
        <ReportPhotos photos={row.citizen_sos_photos.map(photo => ({
          name: photo.name,
          async loadUrl(signal) {
            const { data, error: issue } = await supabase.from("citizen_sos_photos").select("mime,base64").eq("reference", row.reference).eq("ordinal", photo.ordinal).abortSignal(signal).single();
            if (issue || !data || !["image/png", "image/jpeg"].includes(data.mime)) throw new Error("Photo unavailable.");
            return `data:${data.mime};base64,${data.base64}`;
          },
        }))} />
      </Section>
      <Section title="Review decision">
        {row.status === "under_review" ? <>
          <label>Note visible to Citizen (required for rejection)<textarea value={note} maxLength={1000} disabled={busy} onChange={event => setNote(event.target.value)} /></label>
          <div className="rf-toolbar"><button className="rf-button primary" disabled={busy} onClick={() => void review(row.reference, "approved")}>Approve</button><button className="rf-button" disabled={busy} onClick={() => void review(row.reference, "rejected")}>Reject</button></div>
        </> : <p>{labels[row.status]}{row.review_note && ` · ${row.review_note}`}</p>}
      </Section>
    </>}
  </section>;
}

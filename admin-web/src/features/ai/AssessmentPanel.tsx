import { EvidenceReview } from "./EvidenceReview";
import { useEffect, useId, useRef, useState } from 'react';
import { loadAssessment, reviewResources } from './assessmentData';
import type { Assessment } from './assessmentData';
import { MessageReview, type ReviewReport } from './MessageReview';
import './AssessmentPanel.css';

export function AssessmentPanel({ reference, report, revision = 0, source = loadAssessment }: { reference: string; report?: ReviewReport; revision?: number; source?: typeof loadAssessment }) {
  return <AssessmentContent key={`${reference}:${revision}`} reference={reference} report={report} source={source} />;
}
function Lines({ items }: { items: string[] }) {
  return items.length ? <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="ai-muted">None provided.</p>;
}
function Sources({ ids, excerpts = [] }: { ids: string[]; excerpts?: string[] }) {
  return <div className="ai-sources">{excerpts.map((quote, i) => <blockquote key={i}>{quote}</blockquote>)}{ids.length > 0 && <small>Evidence: {ids.join(', ')}</small>}</div>;
}
function AssessmentContent({ reference, report, source }: { reference: string; report?: ReviewReport; source: typeof loadAssessment }) {
  const [data, setData] = useState<Assessment>();
  const [loadError, setLoadError] = useState(false);
  const [refresh, setRefresh] = useState(0), [busy, setBusy] = useState(false), [reviewError, setReviewError] = useState(''), [note, setNote] = useState('');
  const noteId = useId();
  useEffect(() => {
    let disposed = false, pending = false, inFlight = false;
    let pollTimer: number | undefined, timeoutTimer: number | undefined;
    let request: AbortController | undefined;
    const active = () => document.visibilityState !== 'hidden' && navigator.onLine !== false;
    const clearPoll = () => { window.clearTimeout(pollTimer); pollTimer = undefined; };
    function unavailable() {
      pending = false;
      setLoadError(true);
      setData({ state: 'unavailable' });
    }
    async function read() {
      if (disposed || inFlight) return;
      clearPoll();
      inFlight = true;
      const controller = new AbortController();
      request = controller;
      timeoutTimer = window.setTimeout(() => {
        controller.abort();
        if (!disposed) { inFlight = false; unavailable(); }
      }, 12_000);
      try {
        const result = await source(reference, controller.signal);
        if (disposed || controller.signal.aborted) return;
        setLoadError(false);
        setData(result);
        pending = result.state === 'queued' || result.state === 'processing';
      } catch {
        if (!disposed && !controller.signal.aborted) unavailable();
      } finally {
        // A timed-out request may resolve after a manual refresh has started.
        if (request === controller) {
          window.clearTimeout(timeoutTimer);
          inFlight = false;
          if (!disposed && pending && active()) pollTimer = window.setTimeout(() => void read(), 15_000);
        }
      }
    }
    function recover() {
      if (!active()) { clearPoll(); return; }
      if (pending) void read();
    }
    document.addEventListener('visibilitychange', recover);
    window.addEventListener('online', recover);
    window.addEventListener('offline', recover);
    void read();
    return () => {
      disposed = true;
      clearPoll();
      window.clearTimeout(timeoutTimer);
      request?.abort();
      document.removeEventListener('visibilitychange', recover);
      window.removeEventListener('online', recover);
      window.removeEventListener('offline', recover);
    };
  }, [reference, refresh, source]);
  const reviewLifetime = useRef<AbortController | null>(null);
  useEffect(() => { const controller = new AbortController(); reviewLifetime.current = controller; return () => controller.abort(); }, []);
  async function review() {
    if (!data || data.state !== 'succeeded' || data.evidence_stale || busy) return;
    const reviewController = reviewLifetime.current;
    if (!reviewController || reviewController.signal.aborted) return;
    setBusy(true); setReviewError('');
    try {
      await reviewResources(data.assessment_id, note, AbortSignal.any([reviewController.signal, AbortSignal.timeout(12_000)]));
      if (!reviewController.signal.aborted) {
        const latest = await loadAssessment(reference, AbortSignal.any([reviewController.signal, AbortSignal.timeout(12_000)]));
        if (!reviewController.signal.aborted) setData(latest);
      }
    } catch { if (!reviewController.signal.aborted) setReviewError('Resource review could not be confirmed. Refresh the assessment before retrying.'); }
    finally { if (!reviewController.signal.aborted) setBusy(false); }
  }
  const ready = data?.state === 'succeeded' ? data : undefined;
  return <section className="ai-assessment" aria-label="AI case assessment">
    <header><h2>AI case assessment</h2><p>Advisory interpretation. Original Citizen report remains the source for manual review.</p></header>
    {!ready && <EvidenceReview availability={!data || data.state === 'queued' || data.state === 'processing' ? 'pending' : 'unavailable'} />}
    {!data && <p role="status">Loading AI assessment…</p>}
    {data?.state === 'queued' && <p role="status">Assessment queued. The original report can still be reviewed.</p>}
    {data?.state === 'processing' && <p role="status">Assessment processing. The original report can still be reviewed.</p>}
    {data?.state === 'failed' && <p role="status">AI assessment unavailable because processing failed. Continue reviewing the original report.</p>}
    {data?.state === 'unavailable' && <p role="status">{loadError ? 'AI assessment unavailable: it could not be loaded. Refresh the assessment to try again.' : 'AI assessment unavailable.'} Continue reviewing the original report.</p>}
    {ready && <>
      <EvidenceReview checks={ready.evidence_bundle.checks} analysis={<>
      {ready.evidence_stale && <p className="ai-caution" role="status">Evidence is outdated. Treat this as a historical assessment; resource review is unavailable.</p>}
      {report && ready.provenance.prompt_version === "sos-v2" ? <MessageReview report={report} assessment={ready.assessment} /> : <><div><h3>AI summary</h3><p>{ready.assessment.summary}</p></div>
      <details open><summary>Reported facts and evidence</summary>
        {ready.assessment.reported_facts.length === 0 && <p>No facts extracted.</p>}
        {ready.assessment.reported_facts.map((item, i) => <div className="ai-entry" key={i}><h4>{item.field}</h4><p>{item.value}</p><Sources ids={item.evidence_ids} excerpts={item.excerpts} /></div>)}
      </details>
      <details open><summary>Conflicts and unknowns</summary>
        {ready.assessment.conflicts.map((item, i) => <div className="ai-entry" key={i}><h4>{item.field}</h4><p>{item.description}</p><Sources ids={item.evidence_ids} excerpts={item.excerpts} /></div>)}
        <h4>Unknown information</h4><Lines items={ready.assessment.unknowns} />
        <h4>Suggested questions for Admin</h4><Lines items={ready.assessment.clarification_questions} />
      </details>
      </>}
      </>} context={<>
      <details><summary>Flood context and sources</summary>
        {ready.assessment.context_assessment.length === 0 && <p>No location context available.</p>}
        {ready.assessment.context_assessment.map((item, i) => <div className="ai-entry" key={i}><p>{item.statement}</p><Sources ids={item.evidence_ids} /></div>)}
        {ready.evidence_bundle.items.map(item => <div className="ai-entry" key={item.id}><h4>{item.source} · {item.kind === 'forecast' ? 'Forecast' : item.kind.replaceAll('_', ' ')}</h4>{item.historical && <p className="ai-caution">Historical reading</p>}<p>Evidence: {item.id}</p><p>{item.value ?? 'Value unavailable'} {item.unit ?? ''}</p><small>{item.scope ?? 'Coverage unavailable'}<br />Observed: {item.observed_at ?? 'Not supplied'}<br />Issued: {item.issued_at ?? 'Not supplied'}<br />Fetched: {item.fetched_at}<br />Valid until: {item.valid_until ?? 'Not supplied'}</small></div>)}
        <Lines items={ready.evidence_bundle.limitations} />
      </details>
      </>} />
      <section className="ai-case-preparation" aria-label="Resource review"><h3>Resource suggestions</h3><p className="ai-muted">Advisory only. Confirm suitability, availability and operational clearance.</p>
        {ready.assessment.resource_recommendations.length === 0 && <p>No resource suggestions available.</p>}
        {ready.assessment.resource_recommendations.map((item, i) => <div className="ai-entry" key={i}><h4>{item.resource}</h4><p>{item.reason}</p><Sources ids={item.evidence_ids} excerpts={item.excerpts} /><p>{item.confirmation_needed ? 'Confirmation needed: verify suitability and availability with the response team.' : 'No additional confirmation flagged by this assessment. Follow response-team procedures.'}</p></div>)}
        {ready.resources_reviewed ? <p role="status">Resources reviewed for this assessment.</p> : !ready.evidence_stale && ready.assessment.resource_recommendations.length > 0 && <div className="ai-review"><label htmlFor={noteId}>Resource review note</label><textarea id={noteId} value={note} onChange={event => setNote(event.target.value)} maxLength={1000} disabled={busy} rows={2} /><p className="ai-muted">Confirming shares these suggestions with the assigned Volunteer. SOS approval is a separate action.</p><button type="button" onClick={() => void review()} disabled={busy}>{busy ? 'Confirming review…' : 'Confirm resource review'}</button></div>}
        {reviewError && <p role="alert">{reviewError}</p>}
      </section>
      <div><h3>Limitations</h3><Lines items={ready.assessment.limitations} /></div>
      <details><summary>Generation details</summary>{ready.provenance.extraction_contract && <p>Extraction contract: {ready.provenance.extraction_contract}</p>}<p>{ready.provenance.provider} · {ready.provenance.model}</p><p>Generated: <time dateTime={ready.provenance.generated_at}>{ready.provenance.generated_at}</time></p><p>Report version {ready.input_version} · Schema {ready.provenance.schema_version} · Prompt {ready.provenance.prompt_version}</p><p>Duration: {ready.provenance.duration_ms} ms · Tokens: {ready.provenance.token_usage.total_tokens ?? 'Unavailable'}</p><small>Input hash: {ready.provenance.input_hash}</small></details>
    </>}
    <button type="button" className="ai-refresh" onClick={() => { setReviewError(''); setRefresh(value => value + 1); }} disabled={busy}>Refresh assessment</button>
  </section>;
}

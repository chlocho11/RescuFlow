import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

const categories = [
  ["location", "Reported location"],
  ["warning", "Official warning"],
  ["rainfall", "Rainfall"],
  ["water_level", "Water level"],
] as const;

export type EvidenceCoverage = {
  usable: boolean;
  checked_at: string;
  valid_until: string;
  reason: string;
  sources: { name: string; timestamp: string }[];
};

export type EvidenceCheck = {
  kind: typeof categories[number][0];
  status: "supporting" | "discrepancy" | "insufficient";
  detail: string;
  sources: string[];
  coverage?: EvidenceCoverage;
};

const sourceTime = new Intl.DateTimeFormat("en-MY", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});
function displayTime(value: string) {
  return Number.isFinite(Date.parse(value)) ? sourceTime.format(new Date(value)) + " MYT" : "Time unavailable";
}

function coverageState(check: EvidenceCheck | undefined, now: number) {
  const coverage = check?.coverage;
  if (!coverage || !coverage.sources.length) return "unavailable";
  const checked = Date.parse(coverage.checked_at), expiry = Date.parse(coverage.valid_until);
  if (!Number.isFinite(checked) || !Number.isFinite(expiry) || (coverage.usable && expiry < checked) || checked > now + 120_000 ||
      coverage.sources.some(source => !Number.isFinite(Date.parse(source.timestamp)) || Date.parse(source.timestamp) > now + 120_000)) {
    return "unavailable";
  }
  if (now >= expiry) return "stale";
  return coverage.usable ? "usable" : "unavailable";
}

export function EvidenceReview({ checks, analysis, context, availability }: {
  checks?: EvidenceCheck[]; analysis?: ReactNode; context?: ReactNode; availability?: "pending" | "unavailable";
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number | undefined;
    const update = () => {
      const current = Date.now();
      setNow(current);
      const nextExpiry = Math.min(...(checks ?? []).map(check => Date.parse(check.coverage?.valid_until ?? ""))
        .filter(expiry => Number.isFinite(expiry) && expiry > current));
      if (Number.isFinite(nextExpiry)) timer = window.setTimeout(update, Math.min(nextExpiry - current + 1, 2_147_483_647));
    };
    update();
    return () => window.clearTimeout(timer);
  }, [checks]);
  const usable = categories.filter(([kind]) => coverageState(checks?.find(check => check.kind === kind), now) === "usable").length;
  const percent = usable * 25;
  const coverageLabel = availability === "pending" ? "Evidence checks pending; 0 checks confirmed so far."
    : availability === "unavailable" ? "Evidence checks unavailable; 0 checks confirmed."
    : `${usable} of 4 checks have usable data`;
  const details = <details className="ai-evidence-details">
      <summary>Show details</summary>
      <p className="ai-muted">Conditions at the time of the SOS</p>
      <ul className="ai-evidence-findings">{categories.map(([kind, title]) => {
        const check = checks?.find(item => item.kind === kind);
        const freshness = coverageState(check, now);
        const status = check?.status ?? "insufficient";
        const label = status === "supporting" ? "Supporting evidence" : status === "discrepancy" ? "Discrepancy to review"
          : freshness === "usable" ? "Inconclusive" : "Unavailable";
        return <li key={kind}>
          <header><strong>{title}</strong><span data-status={status}>{label}</span></header>
          <p>{check?.detail ?? "No check was recorded for this report."}</p>
          <p className="ai-evidence-freshness">{freshness === "usable" ? "Usable data" : freshness === "stale" ? "Stale data" : "Unavailable for coverage"}
            {check?.coverage?.reason ? ` · ${check.coverage.reason}` : " · Freshness metadata unavailable."}</p>
          {check?.coverage && <p className="ai-muted">Checked <time dateTime={check.coverage.checked_at}>{displayTime(check.coverage.checked_at)}</time></p>}
          {!!check?.coverage?.sources.length ? <ul className="ai-evidence-sources">{check.coverage.sources.map((source, index) =>
            <li key={index}>{source.name} · <time dateTime={source.timestamp}>{displayTime(source.timestamp)}</time></li>)}</ul>
            : !!check?.sources.length && <details><summary>Source details</summary><ul>{check.sources.map((source, index) => <li key={index}>{source}</li>)}</ul></details>}
        </li>;
      })}</ul>
      {!analysis && context}
    </details>;
  return <section className={`ai-evidence-review${analysis ? " ai-evidence-workspace" : ""}`} aria-label="Evidence check">
    <div className="ai-evidence-coverage">
      <header><h2>Evidence coverage</h2><strong>{percent}%</strong></header>
      <div className="ai-evidence-track" role="progressbar" aria-label="Evidence coverage"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={coverageLabel}>
        <span className="ai-evidence-fill" style={{ "--evidence-coverage": usable / 4 } as CSSProperties} />
      </div>
      <p>{coverageLabel}</p>
      {!availability && usable === 0 && <p className="ai-muted">No fresh evidence available. This is not an accuracy score.</p>}
    </div>
    {analysis ? <div className="ai-case-review-grid">
      <div className="ai-case-analysis">{analysis}</div>
      <aside className="ai-case-evidence" aria-label="Evidence details">
        <h3>Evidence details</h3>
        {details}
        {context}
      </aside>
    </div> : availability ? null : details}
  </section>;
}

// UI component for Evidence Review.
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
  kind: (typeof categories)[number][0];
  status: "supporting" | "discrepancy" | "insufficient";
  detail: string;
  sources: string[];
  coverage?: EvidenceCoverage;
};

const sourceTime = new Intl.DateTimeFormat("en-MY", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kuala_Lumpur",
});
// Handles display Time for this feature.
function displayTime(value: string) {
  return Number.isFinite(Date.parse(value))
    ? sourceTime.format(new Date(value)) + " MYT"
    : "Time unavailable";
}

// Handles coverage State for this feature.

function coverageState(check: EvidenceCheck | undefined, now: number) {
  const coverage = check?.coverage;
  if (!coverage || !coverage.sources.length) return "unavailable";
  const checked = Date.parse(coverage.checked_at),
    expiry = Date.parse(coverage.valid_until);
  if (
    !Number.isFinite(checked) ||
    !Number.isFinite(expiry) ||
    (coverage.usable && expiry < checked) ||
    checked > now + 120_000 ||
    coverage.sources.some(
      (source) =>
        !Number.isFinite(Date.parse(source.timestamp)) ||
        Date.parse(source.timestamp) > now + 120_000,
    )
  ) {
    return "unavailable";
  }
  if (now === checked && expiry === checked && coverage.usable && coverage.reason === "Latest published observation selected at SOS submission; see source time.") return "usable";
  if (now >= expiry) return "stale";
  return coverage.usable ? "usable" : "unavailable";
}

// Handles Evidence Review for this feature.
export function EvidenceReview({
  checks,
  analysis,
  context,
  availability,
  sourceOptions,
  simpleReview = false,
}: {
  checks?: EvidenceCheck[];
  analysis?: ReactNode;
  context?: ReactNode;
  sourceOptions?: ReactNode;
  availability?: "pending" | "unavailable";
  simpleReview?: boolean;
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number | undefined;
    // Handles update for this feature.
    const update = () => {
      const current = Date.now();
      setNow(current);
      const nextExpiry = Math.min(
        ...(checks ?? [])
          .map((check) => Date.parse(check.coverage?.valid_until ?? ""))
          .filter((expiry) => Number.isFinite(expiry) && expiry > current),
      );
      if (Number.isFinite(nextExpiry))
        timer = window.setTimeout(
          update,
          Math.min(nextExpiry - current + 1, 2_147_483_647),
        );
    };
    update();
    return () => window.clearTimeout(timer);
  }, [checks]);
  const usable = categories.filter(
    ([kind]) =>
      coverageState(
        checks?.find((check) => check.kind === kind),
        now,
      ) === "usable",
  ).length;
  const percent = usable * 25;
  const coverageLabel =
    availability === "pending"
      ? "Evidence checks pending; 0 checks confirmed so far."
      : availability === "unavailable"
        ? "Evidence checks unavailable; 0 checks confirmed."
        : `${usable} of 4 checks have usable data`;
  // Handles details for this feature.
  const details = (
    <details className="ai-evidence-details">
      <summary>Show details</summary>
      <p className="ai-muted">Conditions at the time of the SOS</p>
      <ul className="ai-evidence-findings">
        {categories.map(([kind, title]) => {
          const check = checks?.find((item) => item.kind === kind);
          const freshness = coverageState(check, now);
          const status = check?.status ?? "insufficient";
          const label =
            status === "supporting"
              ? "Supporting evidence"
              : status === "discrepancy"
                ? "Discrepancy to review"
                : freshness === "usable"
                  ? "Inconclusive"
                  : "Unavailable";
          return (
            <li key={kind}>
              <header>
                <strong>{title}</strong>
                <span data-status={status}>{label}</span>
              </header>
              <p>{check?.detail ?? "No check was recorded for this report."}</p>
              <p className="ai-evidence-freshness">
                {freshness === "usable"
                  ? "Usable data"
                  : freshness === "stale"
                    ? "Stale data"
                    : "Unavailable for coverage"}
                {check?.coverage?.reason
                  ? ` · ${check.coverage.reason}`
                  : " · Freshness metadata unavailable."}
              </p>
            </li>
          );
        })}
      </ul>
      <details className="ai-evidence-source-details">
        <summary>Sources and dates</summary>
        {sourceOptions}
        {categories.map(([kind, title]) => {
          const check = checks?.find((item) => item.kind === kind);
          if (!check?.coverage && !check?.sources.length) return null;
          return (
            <div className="ai-entry" key={kind}>
              <h4>{title}</h4>
              {check.coverage && (
                <small>
                  Checked{" "}
                  <time dateTime={check.coverage.checked_at}>
                    {displayTime(check.coverage.checked_at)}
                  </time>
                </small>
              )}
              {check.coverage?.sources.length ? (
                <ul className="ai-evidence-sources">
                  {check.coverage.sources.map((source, index) => (
                    <li key={index}>
                      {source.name} ·{" "}
                      <time dateTime={source.timestamp}>
                        {displayTime(source.timestamp)}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                check.sources.length > 0 && (
                  <ul>
                    {check.sources.map((source, index) => (
                      <li key={index}>{source}</li>
                    ))}
                  </ul>
                )
              )}
            </div>
          );
        })}
        {!(checks ?? []).some(
          (check) => check.coverage || check.sources.length,
        ) && <p>No source metadata is available.</p>}
      </details>
      {!analysis && context}
    </details>
  );
  if (simpleReview) {
    return (
      <section
        className="ai-evidence-review ai-evidence-review-simple"
        aria-label="Monitoring context"
        aria-busy={availability === "pending"}
      >
        <h2>Monitoring context</h2>
        <p>Saved assessment-time context. The AI currently analyzes the SOS message only.</p>
        {sourceOptions}
        {availability === "pending" && (
          <p role="status">Checking monitoring evidence…</p>
        )}
        {availability === "unavailable" && (
          <p role="status">AI monitoring checks are unavailable.</p>
        )}
        <ul className="ai-evidence-findings">
          {categories.filter(([kind]) => kind !== "location").map(([kind, title]) => {
            const check = checks?.find((item) => item.kind === kind);
            // Judge the preserved evidence at assessment time, not when it is viewed.
            const freshness = coverageState(check, Date.parse(check?.coverage?.checked_at ?? "") || now);
            const status = check?.status ?? "insufficient";
            const label =
              freshness !== "usable" ? "Data unavailable"
                : status === "discrepancy" ? "Needs review"
                : status !== "supporting" && kind === "warning" && /^No active official warning matched\b/i.test(check?.detail ?? "") ? "No matching warning"
                : status !== "supporting" && kind === "rainfall" && /^0(?:\.0+)? mm\/hour\b/i.test(check?.detail ?? "") ? "No rainfall recorded"
                : status !== "supporting" && kind === "water_level" && /below station warning level/i.test(check?.detail ?? "") ? "Below warning level"
                : status !== "supporting" ? "No confirmed result"
                : /danger threshold reached/i.test(check?.detail ?? "") ? "Danger"
                : kind === "location" ? "Location checked"
                : kind === "warning" ? "Warning recorded"
                : kind === "rainfall" ? "Rainfall recorded"
                : "Warning level reached";
            const tone =
              freshness === "usable" && status === "supporting" && /danger threshold reached/i.test(check?.detail ?? "") ? "danger" :
              freshness === "usable" && (status === "discrepancy" || (status === "supporting" && (kind === "warning" || kind === "rainfall" || kind === "water_level")))
                ? "discrepancy" : "unavailable";
            return (
              <li key={kind} data-status={tone}>
                <header>
                  <strong>{title}</strong>
                  <span>{label}</span>
                </header>
                <p>{check?.detail ?? "No check was recorded for this report."}</p>
                {check?.coverage && (
                  <details open>
                    <summary>Source and time</summary>
                    <p>
                      Checked: {displayTime(check.coverage.checked_at)}
                      {check.coverage.valid_until !== check.coverage.checked_at && <> · Valid until: {displayTime(check.coverage.valid_until)}</>}
                    </p>
                    {check.coverage.sources.map((source, index) => (
                      <p key={`${source.name}-${index}`}>
                        {source.name} · {displayTime(source.timestamp)}
                      </p>
                    ))}
                    {check.sources.map((source, index) => <p key={`source-${index}`}>{source}</p>)}
                    {check.coverage.reason && (
                      <p>{check.coverage.reason}</p>
                    )}
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        <p className="ai-evidence-context-note">
          Monitoring provides context only. It does not confirm the report or
          measure conditions inside the home.
        </p>
      </section>
    );
  }
  return (
    <section
      className={`ai-evidence-review${analysis ? " ai-evidence-workspace" : ""}`}
      aria-label="Evidence check"
    >
      <div className="ai-evidence-coverage">
        <header>
          <h2>Evidence coverage</h2>
          <strong>{percent}%</strong>
        </header>
        <div
          className="ai-evidence-track"
          role="progressbar"
          aria-label="Evidence coverage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={coverageLabel}
        >
          <span
            className="ai-evidence-fill"
            style={{ "--evidence-coverage": usable / 4 } as CSSProperties}
          />
        </div>
        <p>{coverageLabel}</p>
        {!availability && usable === 0 && (
          <p className="ai-muted">
            No fresh evidence available. This is not an accuracy score.
          </p>
        )}
      </div>
      {analysis ? (
        <div className="ai-case-review-grid">
          <div className="ai-case-analysis">{analysis}</div>
          <aside className="ai-case-evidence" aria-label="Evidence details">
            <h3>Evidence details</h3>
            {details}
            {context}
          </aside>
        </div>
      ) : availability && !sourceOptions ? null : (
        details
      )}
    </section>
  );
}

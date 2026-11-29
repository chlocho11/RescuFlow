const categories = [
  ["location", "Reported location"],
  ["warning", "Official warning"],
  ["rainfall", "Rainfall"],
  ["water_level", "Water level"],
] as const;

export type EvidenceCheck = {
  kind: typeof categories[number][0];
  status: "supporting" | "discrepancy" | "insufficient";
  detail: string;
  sources: string[];
};

const statusLabels = {
  supporting: "Supporting evidence",
  discrepancy: "Discrepancy to review",
  insufficient: "Insufficient evidence",
};

export function EvidenceReview({ checks }: { checks?: EvidenceCheck[] }) {
  return <section className="ai-evidence-review" aria-label="Evidence check">
    <h3>Evidence check</h3>
    <p className="ai-muted">Conditions at the time of the SOS</p>
    <ul>{categories.map(([kind, title]) => {
      const check = checks?.find(item => item.kind === kind);
      const status = check?.status ?? "insufficient";
      return <li key={kind}>
        <header><strong>{title}</strong><span data-status={status}>{statusLabels[status]}</span></header>
        <p>{check?.detail ?? "No check was recorded for this report."}</p>
        {!!check?.sources.length && <details><summary>Source details</summary><ul>{check.sources.map((s,i) => <li key={i}>{s}</li>)}</ul></details>}
      </li>;
    })}</ul>
  </section>;
}

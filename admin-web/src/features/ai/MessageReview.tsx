import { useState } from "react";
import type { Assessment } from "./assessmentData";

type Interpretation = Extract<Assessment, { state: "succeeded" }>["assessment"];
export type ReviewReport = {
  description: string;
  people: number | "";
  emergency: string;
  waterLevel: string;
  reportedUrgency?: string | null;
  extraHelp: string[];
};

const labels: Record<string, string> = {
  people: "People", emergency: "Emergency", water_level: "Water depth",
  reported_urgency: "Reported urgency", extra_help: "Extra help",
  location_clue: "Location clue", situation: "Situation",
};

const normalized = (value: string) => value.trim().toLowerCase();

export function MessageReview({ assessment, report }: { assessment: Interpretation; report: ReviewReport }) {
  const [quote, setQuote] = useState("");
  const [open, setOpen] = useState(false);
  const selections: Record<string, string> = {
    people: String(report.people), emergency: report.emergency, water_level: report.waterLevel,
    reported_urgency: report.reportedUrgency || "", extra_help: report.extraHelp.join(", "),
  };
  const fields = [...new Set([...assessment.reported_facts.map(f => f.field), ...Object.keys(selections), ...assessment.conflicts.map(c => c.field)])];
  const start = quote ? report.description.indexOf(quote) : -1;
  return <section className="ai-message-review" aria-label="Citizen message review">
    <h3>Reported details</h3>
    <ul className="ai-fact-list">{fields.map(field => {
      const facts = assessment.reported_facts.filter(f => f.field === field);
      const conflicts = assessment.conflicts.filter(c => c.field === field);
      const selectedValues = field === "extra_help" ? report.extraHelp : [selections[field] || ""];
      const matched = facts.length > 0 && selectedValues.length > 0 && selectedValues.every(v => facts.some(f => normalized(f.value) === normalized(v))) && facts.every(f => selectedValues.some(v => normalized(v) === normalized(f.value)));
      const countMismatch = field === "people" && report.people !== "" && facts.some(f => /^\d+$/.test(f.value.trim()) && Number(f.value) !== report.people);
      return <li key={field}>
        <strong>{labels[field] || field.replaceAll("_", " ")}</strong>
        {facts.map((fact, i) => <div key={i}>Message · {fact.value}
          {fact.excerpts.filter(q => q && report.description.includes(q)).map((q, j) =>
            <button type="button" className="ai-quote" key={j} aria-label={`Show “${q}” in original message`} onClick={() => { setQuote(q); setOpen(true); }}>“{q}”</button>)}</div>)}
        {Object.hasOwn(selections, field) && <div className="ai-muted">Form · {selections[field] || "No selection recorded"}</div>}
        {matched && !conflicts.length && !countMismatch && <small>Matches form selection</small>}
        {!matched && !conflicts.length && !countMismatch && facts.length > 0 && selections[field] && <small>Compare message and selection</small>}
        {!!(conflicts.length || countMismatch) && <p className="ai-caution"><strong>Needs confirmation</strong> · {conflicts.map(c => c.description).join(" ") || "The message and form give different counts."}</p>}
      </li>;
    })}</ul>
    <h3>Cleaned message</h3><p>{assessment.summary}</p>
    <details open={open} onToggle={e => setOpen(e.currentTarget.open)}><summary>View original message</summary>
      <p className="ai-original">{start < 0 ? report.description : <>{report.description.slice(0, start)}<mark>{quote}</mark>{report.description.slice(start + quote.length)}</>}</p>
    </details>
    {assessment.unknowns.length > 0 && <><h3>Unknown information</h3><ul>{assessment.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul></>}
    {assessment.clarification_questions.length > 0 && <><h3>Questions for Admin</h3><ul>{assessment.clarification_questions.map((q, i) => <li key={i}>{q}</li>)}</ul></>}
  </section>;
}

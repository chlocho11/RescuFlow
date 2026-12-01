import { MapPin, Users, Waves, Droplets, HandHeart, Flag, ClipboardList } from "lucide-react";
import type { Assessment } from "./assessmentData";
import { validPoint, type RescuePoint } from "../../../../user-web/src/pages/citizen/sosModel";

type Interpretation = Extract<Assessment, { state: "succeeded" }>["assessment"];
export type ReviewReport = {
  description: string;
  people: number | "";
  emergency: string;
  waterLevel: string;
  reportedUrgency?: string | null;
  extraHelp: string[];
  location?: { address: string; confirmed?: boolean; point?: RescuePoint };
};

const labels: Record<string, string> = {
  location_clue: "Location", people: "People needing help", emergency: "Situation",
  water_level: "Water depth", extra_help: "Extra help", reported_urgency: "Reported urgency",
  situation: "Reported conditions",
};
const icons = { location_clue: MapPin, people: Users, emergency: Waves, water_level: Droplets, extra_help: HandHeart, reported_urgency: Flag };
const key = (value: string) => value.trim().toLowerCase();

// Compare only complete, unqualified depth descriptions. Free text such as
// "formerly knee-deep" or "between ankle and waist" needs human interpretation.
function compareWaterDepth(values: string[], selection: string) {
  const ranges: Record<string, readonly [number, number]> = {
    "ankle": [1, 1], "ankle deep": [1, 1],
    "knee": [2, 2], "knee deep": [2, 2], "knee to waist": [2, 3],
    "waist": [3, 3], "waist deep": [3, 3],
    "above waist": [4, Infinity], "chest deep": [4, 4], "neck deep": [5, 5],
  };
  const normalize = (s: string) => key(s).replace(/[-\s]+/g, " ");
  const form = normalize(selection);
  const bounds = ["ankle deep", "knee to waist", "above waist"].includes(form) && ranges[form];
  const message = values.length === 1 && Object.hasOwn(ranges, normalize(values[0])) && ranges[normalize(values[0])];
  if (!bounds || !message) return "Depth comparison unavailable";
  if (message[0] >= bounds[0] && message[1] <= bounds[1]) return "Within selected range";
  if (message[1] < bounds[0] || message[0] > bounds[1]) return "Outside selected range";
  return "Depth comparison unavailable";
}

export function MessageReview({ assessment, report }: { assessment: Interpretation; report: ReviewReport }) {
  const point = report.location?.point;
  const confirmedPoint = report.location?.confirmed === true && point && validPoint(point) ? point : undefined;
  const selections: Record<string, string[]> = {
    people: [String(report.people)], emergency: [report.emergency], water_level: [report.waterLevel],
    reported_urgency: [report.reportedUrgency || ""], extra_help: report.extraHelp,
  };
  const fields = new Set([...Object.keys(labels), ...assessment.reported_facts.map(f => f.field), ...assessment.conflicts.map(c => c.field)]);
  fields.delete("urgency_signal");
  const counts = [report.people, ...assessment.reported_facts.filter(f => f.field === "people").map(f => f.value)]
    .filter(value => /^\d+$/.test(String(value))).map(Number);
  const clarification = new Set<string>();
  if (new Set(counts).size > 1 || assessment.conflicts.some(c => c.field === "people")) clarification.add("Group size differs");
  for (const unknown of assessment.unknowns) {
    if (/\b(landmark|branch)\b/i.test(unknown)) continue;
    if (!/\bwater (depth|level)\b/i.test(unknown)) clarification.add(unknown);
  }
  return <section className="ai-message-review" aria-label="Rescue details">
    <h3>Rescue details</h3>
    <dl className="ai-rescue-details">{Array.from(fields, field => {
      const values = [...new Set(assessment.reported_facts.filter(f => f.field === field).map(f => f.value))];
      const selected = (selections[field] || []).filter(Boolean);
      const conflicts = assessment.conflicts.filter(c => c.field === field);
      const counts = field === "people" ? [...selected, ...values].filter(v => /^\d+$/.test(v)).map(Number) : [];
      const countRange = new Set(counts).size > 1 ? `${Math.min(...counts)}–${Math.max(...counts)} people` : "";
      const depthComparison = field === "water_level" && selected.length && values.length
        ? compareWaterDepth(values, selected[0]) : undefined;
      const pendingDepthConflict = depthComparison === "Depth comparison unavailable" && conflicts.length > 0;
      const conflict = depthComparison ? depthComparison === "Outside selected range" || pendingDepthConflict : !countRange && conflicts.length > 0;
      const combined = field === "extra_help" ? [...values, ...selected.filter(s =>
        !values.some(v => key(v).replace(/^\d+\s+/, "") === key(s)))] : values.length ? values : selected;
      if (!combined.length && !conflict && !["location_clue", "water_level"].includes(field)) return null;
      const value = combined.join(", ");
      const showDepthSources = !!depthComparison &&
        selected.some(choice => !values.some(v => key(v) === key(choice)));
      const Icon = icons[field as keyof typeof icons] ?? ClipboardList;
      return <div key={field} className={conflict ? "ai-detail-conflict" : undefined}><dt><Icon aria-hidden="true" size={18} />{labels[field] || field.replaceAll("_", " ")}</dt>
        <dd>{field === "location_clue" ? confirmedPoint ? <>
          <span>Latitude: {confirmedPoint.lat.toFixed(6)}</span><br />
          <span>Longitude: {confirmedPoint.lng.toFixed(6)}</span>
        </> : "Coordinates unavailable" : field === "situation" && combined.length > 1 ? <ul className="ai-condition-list">
          {combined.map(condition => <li key={condition}>{condition}</li>)}
        </ul> : showDepthSources ? <><dl className="ai-depth-sources">
          <div><dt>Citizen message</dt><dd>{value}</dd></div>
          <div><dt>Form selection</dt><dd>{selected.join(", ")}</dd></div>
        </dl><span className="ai-depth-comparison">{depthComparison}</span>
          {pendingDepthConflict && <details className="ai-discrepancy">
            <summary>Review reported discrepancy</summary>
            {conflicts.map((c, i) => <p key={i}>{c.description}</p>)}
          </details>}
        </> : countRange || (conflict ? <details className="ai-discrepancy">
          <summary>{[...new Set([...selected, ...values])].join(" or ")} · {field === "people" ? "Confirm count" : "Needs confirmation"}</summary>
          {selected.length > 0 && <p>Form selection: {selected.join(", ")}</p>}
          {values.length > 0 && <p>Citizen message: {values.join(", ")}</p>}
          {conflicts.map((c,i) => <p key={i}>{c.description}</p>)}
        </details> : !value || key(value) === "not sure" ? "Unknown" : value)}</dd>
      </div>;
    })}</dl>
    <div className="ai-cleaned"><h3>Cleaned message</h3><p>{assessment.summary}</p></div>
    <details><summary>View original message</summary><p className="ai-original">{report.description}</p></details>
    {clarification.size > 0 && <div className="ai-cleaned"><h3>Clarification</h3><p>{[...clarification].join(" · ")}</p></div>}
  </section>;
}

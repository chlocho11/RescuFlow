import { Check } from "lucide-react";
export function SosProgress({ step }: { step: number }) {
  return <ol className="sos-progress" aria-label="Submission progress">{["Details", "Review", "Sent"].map((label, index) => <li key={label} className={index < step ? "is-complete" : index === step ? "is-current" : ""} aria-current={index === step ? "step" : undefined}><span>{index < step ? <Check size={14} /> : <i />}</span><small>{label}</small></li>)}</ol>;
}

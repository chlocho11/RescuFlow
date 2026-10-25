import { Check } from "lucide-react";
export function SosProgress({ step, labels = ["Details", "Review", "Sent"], ariaLabel = "Submission progress" }: { step: number; labels?: string[]; ariaLabel?: string }) {
  return <ol className="sos-progress" aria-label={ariaLabel}>{labels.map((label, index) => <li key={label} className={index < step ? "is-complete" : index === step ? "is-current" : ""} aria-current={index === step ? "step" : undefined}><span>{index < step ? <Check size={14} /> : <i />}</span><small>{label}</small></li>)}</ol>;
}

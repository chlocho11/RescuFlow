import "./CasePriority.css";
export function casePriorityLabel(value?: string | null) {
 return ({high:"High",medium:"Medium",low:"Low"} as Record<string,string>)[value ?? ""] ?? "Not assessed";
}
export function CasePriority({value}:{value?:string|null}) {
 const level=["high","medium","low"].includes(value??"")?value:"unassessed";
 return <span className="case-priority" data-priority={level}>{casePriorityLabel(value)}{level!=="unassessed"?" priority":""}</span>;
}

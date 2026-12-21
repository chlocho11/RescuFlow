import type { ComponentProps } from "react";
import type { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { validPoint, type RescuePoint } from "../../../user-web/src/pages/citizen/sosModel";
import type { Priority } from "../features/ai/PriorityReview";

type Case = {
  reference: string;
  priority_level?: Priority | null;
  original: {
    emergency: string;
    location: { confirmed?: boolean; point?: RescuePoint };
  };
};

export function operationCasePins(cases: Case[]): ComponentProps<typeof GoogleBasemap>["items"] {
  return cases.flatMap(({ reference, original, priority_level }) => {
    const location = original?.location;
    if (location?.confirmed !== true || !validPoint(location.point)) return [];
    const priorityLabel = {
      high: "High",
      medium: "Medium",
      low: "Low",
      unassessed: "",
    }[priority_level ?? "unassessed"];
    return [{
      id: reference,
      kind: "case" as const,
      sample: false,
      title: `Submitted SOS location: ${original.emergency}`,
      position: location.point!,
      summary: "",
      meta: "",
      status: priorityLabel,
    }];
  });
}

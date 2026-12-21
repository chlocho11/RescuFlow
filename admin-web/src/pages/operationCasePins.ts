import type { ComponentProps } from "react";
import type { GoogleBasemap } from "../../../user-web/src/components/maps/GoogleBasemap";
import { validPoint, type RescuePoint } from "../../../user-web/src/pages/citizen/sosModel";

type Case = { reference: string; original: { emergency: string; location: { confirmed?: boolean; point?: RescuePoint } } };

export function operationCasePins(cases: Case[]): ComponentProps<typeof GoogleBasemap>["items"] {
  return cases.flatMap(({ reference, original }) => {
    const location = original?.location;
    if (location?.confirmed !== true || !validPoint(location.point)) return [];
    return [{ id: reference, kind: "case" as const, sample: false, title: `Submitted SOS location: ${original.emergency}`, position: location.point!, summary: "", meta: "", status: "" }];
  });
}

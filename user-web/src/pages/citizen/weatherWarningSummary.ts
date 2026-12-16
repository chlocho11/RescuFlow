// Logic and data helpers for weather Warning Summary.
/** Use the provider's conditions clause; never infer hazards from location names. */
// Handles weather Warning Conditions for this feature.
export function weatherWarningConditions(detail: string): string {
  const conditions = detail
    .trim()
    .match(/^([^•\n]{1,240}?)\s+are expected (?:over|in)\b/i)?.[1];
  return (
    conditions?.trim() ||
    "See the original MET bulletin for expected conditions."
  );
}

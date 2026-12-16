// Logic and data helpers for mission Status Label.
// Handles mission Status Label for this feature.
export function missionStatusLabel(status: string) {
  return status === "En route" ? "On the way" : status;
}

// Logic and data helpers for preview Volunteer Home.
import type { VolunteerHomeSource } from "../pages/volunteer/volunteerHomeData";
// Isolated illustrative data. Never imported by the operational Home source.
// Handles create Volunteer Home Preview for this feature.
export function createVolunteerHomePreview(
  active: boolean,
): VolunteerHomeSource {
  let available = !active;
  return {
    async load() {
      return {
        status: "ready",
        available,
        dashboard: {
          waiting: 1,
          ongoing: active ? 1 : 0,
          completed: 0,
          cases: [
            {
              reference: "DEMO-RESCUE",
              emergency: "Flood evacuation",
              people: 2,
            },
          ],
        },
        activeMission: active
          ? {
              reference: "EXAMPLE-1",
              title: "Help leaving a flooded home",
              area: "USJ 1, Subang Jaya",
              people: 3,
              status: "En route",
              history: [
                { label: "Assigned", at: "2026-10-26T02:00:00Z" },
                { label: "En route", at: "2026-10-26T02:10:00Z" },
                { label: "Assistance in progress" },
                { label: "Completed" },
              ],
            }
          : null,
      };
    },
    async setAvailability(value, context) {
      if (context.signal.aborted) throw new Error("Preview closed");
      available = value;
      return { available };
    },
  };
}

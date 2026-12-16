// Logic and data helpers for volunteer Home Data.
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import type { RescueLocation } from "../citizen/sosModel";

const activeStatuses = {
  assigned: "Assigned",
  en_route: "En route",
  assistance_in_progress: "Assistance in progress",
} as const;
export type ActiveMissionSummary = {
  reference: string;
  title: string;
  area: string;
  people: number;
  status: "Assigned" | "En route" | "Assistance in progress";
  history: { label: string; at?: string }[];
};
export type VolunteerHomeSnapshot =
  | { status: "unavailable" }
  | {
      status: "ready";
      available: boolean | null;
      activeMission: ActiveMissionSummary | null;
      dashboard?: {
        waiting: number;
        ongoing: number;
        completed: number;
        cases: { reference: string; emergency: string; people: number }[];
      };
    };
export type VolunteerHomeContext = { actorUid?: string; signal: AbortSignal };
export interface VolunteerHomeSource {
  load(context: VolunteerHomeContext): Promise<VolunteerHomeSnapshot>;
  setAvailability(
    available: boolean,
    context: VolunteerHomeContext,
  ): Promise<{ available: boolean }>;
}
// Handles volunteer Home Source for this feature.
export const volunteerHomeSource: VolunteerHomeSource = {
  async load({ actorUid, signal }) {
    if (!actorUid || auth.currentUser?.uid !== actorUid)
      return { status: "unavailable" };
    const { data, error } = await supabase
      .rpc("volunteer_sos_missions", { p_reference: null })
      .abortSignal(signal);
    if (error || !Array.isArray(data) || auth.currentUser?.uid !== actorUid)
      return { status: "unavailable" };
    type Row = {
      reference: string;
      emergency: string;
      people: number;
      status: keyof typeof activeStatuses | "approved" | "completed";
      location?: RescueLocation;
    };
    const missions = data as Row[];
    const waiting = missions.filter((mission) => mission.status === "approved");
    const ongoing = missions.filter(
      (mission) => mission.status in activeStatuses,
    );
    const active = ongoing[0];
    return {
      status: "ready",
      available: null,
      dashboard: {
        waiting: waiting.length,
        ongoing: ongoing.length,
        completed: missions.filter((mission) => mission.status === "completed")
          .length,
        cases: waiting.slice(0, 3).map(({ reference, emergency, people }) => ({
          reference,
          emergency,
          people,
        })),
      },
      activeMission:
        active && active.status !== "approved" && active.status !== "completed"
          ? {
              reference: active.reference,
              title: active.emergency,
              people: active.people,
              area: active.location?.address || "Pinned rescue location",
              status: activeStatuses[active.status],
              history: [],
            }
          : null,
    };
  },
  async setAvailability() {
    throw new Error("Availability could not be saved. Please try again later.");
  },
};

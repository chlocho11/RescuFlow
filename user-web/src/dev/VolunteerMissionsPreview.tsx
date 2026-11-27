import { useState } from "react";
import { SessionContext, useSession } from "../app/context";
import { MissionWorkspace, type Mission, type MissionSource } from "../pages/volunteer/LiveMissions";

function createPreviewSource(): MissionSource {
  const mission: Mission = {
    reference: "DEMO-RESCUE", emergency: "Flood evacuation", people: 2,
    receivedAt: "2026-11-28T01:00:00Z", status: "approved",
  };
  const next = { approved: "assigned", assigned: "en_route", en_route: "assistance_in_progress", assistance_in_progress: "completed", completed: null };
  return {
    uid: () => "preview",
    async read(reference) {
      return { data: !reference || reference === mission.reference ? [{ ...mission }] : [], error: null };
    },
    async save(reference, stage) {
      const requested = stage ?? "assigned";
      if (reference !== mission.reference || next[mission.status] !== requested) return { error: { code: "PT409" } };
      mission.status = requested;
      mission.location = { address: "Example shelter entrance", confirmed: true };
      return { error: null };
    },
  };
}

export function VolunteerMissionsPreview() {
  const [source] = useState(createPreviewSource);
  const context = useSession();
  return <SessionContext.Provider value={{ ...context, session: null }}>
    <div className="rf-app rf-volunteer"><main className="rf-main"><MissionWorkspace uid="preview" source={source} embedded={false} activity={false} /></main></div>
  </SessionContext.Provider>;
}

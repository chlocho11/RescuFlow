// UI component for Mission Preparation Preview.
import { SessionContext, useSession } from "../app/context";
import { MissionResources } from "../features/mission-resources/MissionResources";
import {
  parseResourceSnapshot,
  type MissionResourceSource,
} from "../features/mission-resources/resourceData";
import captured from "../../../dev-mocks/message-mission-reviewed.json";

const source: MissionResourceSource = {
  async load() {
    return parseResourceSnapshot(captured.high_case.volunteer_guidance);
  },
};

// Handles Mission Preparation Preview for this feature.
export function MissionPreparationPreview() {
  const context = useSession();
  return (
    <SessionContext.Provider
      value={{
        ...context,
        session: {
          role: "volunteer",
          uid: "synthetic-assignee",
          name: "Synthetic Volunteer",
        },
      }}
    >
      <div className="rf-app rf-volunteer">
        <main className="rf-main">
          <section className="rf-card">
            <h1>Mission preparation</h1>
            <p>Captured synthetic case · Guidance reviewed by Admin</p>
            <MissionResources reference="synthetic-mission" source={source} />
          </section>
        </main>
      </div>
    </SessionContext.Provider>
  );
}

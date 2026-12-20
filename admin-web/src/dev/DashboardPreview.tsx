// UI component for Dashboard Preview.
import { DashboardOverview } from "../pages/DashboardOverview";
import type { DashboardCase } from "../pages/OperationsDashboard";
import type { CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";
import { waterLevelCondition } from "../../../user-web/src/components/maps/selangorWaterLevels";

export default function DashboardPreview() {
  // Handles at for this feature.
  const at = (minutes: number) =>
    new Date(Date.now() - minutes * 60000).toISOString();
  const cases: DashboardCase[] = [
    {
      reference: "demo-a",
      received_at: at(12),
      assigned_at: null,
      status: "under_review",
      priority_level: "high",
      original: {
        emergency: "Trapped by floodwater",
        people: 6,
        location: { address: "Klang" },
      },
    },
    {
      reference: "demo-b",
      received_at: at(7),
      assigned_at: null,
      status: "under_review",
      priority_level: "medium",
      original: {
        emergency: "Evacuation assistance",
        people: 3,
        location: { address: "Kapar" },
      },
    },
    {
      reference: "demo-c",
      received_at: at(25),
      assigned_at: at(2),
      status: "assigned",
      original: {
        emergency: "Assisted evacuation",
        people: 2,
        location: { address: "Meru" },
      },
    },
  ];
  const stations = ["Klang", "Kapar"].map((title, i): CitizenMapRecord => {
    const reading = {
      levelM: i ? 3.06 : 3.87,
      thresholds: {
        alertM: 2.2,
        warningM: i ? 2.8 : 3,
        dangerM: i ? 3.5 : 3.6,
      },
      observedAt: at(2),
      retrievedAt: at(1),
      district: "Klang",
      sourceStatus: "read",
      historyKey: title,
    };
    return {
      id: title,
      title,
      position: { lat: 3.04, lng: 101.44 },
      kind: "station",
      sample: true,
      summary: "",
      meta: "",
      status: "Observation",
      waterLevel: { ...reading, condition: waterLevelCondition(reading) },
    };
  });
  return (
    <main className="admin-page ops-page">
      <header className="admin-page-heading">
        <h1>Operations overview</h1>
      </header>
      <DashboardOverview
        rows={cases}
        revision={0}
        sampleStations={stations}
        demo
      />
    </main>
  );
}

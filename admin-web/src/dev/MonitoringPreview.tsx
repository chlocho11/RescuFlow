// UI component for Monitoring Preview.
import { useState } from "react";
import { MonitoringWorkspace } from "../features/monitoring/AdminMonitoring";
import type {
  Draft,
  MonitoringAdminSource,
  MonitoringState,
} from "../features/monitoring/monitoringAdminData";
import water from "../../../user-web/src/components/maps/selangorJpsStations.json";
import rain from "../../../user-web/src/components/maps/jpsRainfallStations.json";
// Handles demo for this feature.
function demo() {
  const state: MonitoringState = { published: [], drafts: [] };
  let failNext = false;
  const source: MonitoringAdminSource = {
    async load() {
      return structuredClone(state);
    },
    async prepare(_uid, kind, action, input) {
      if (failNext) {
        failNext = false;
        throw Error("Source unavailable. Previous publication preserved.");
      }
      const at = new Date().toISOString();
      let payload: Record<string, unknown>;
      if (action === "import") payload = input as Record<string, unknown>;
      else if (kind === "water")
        payload = {
          schemaVersion: 1,
          retrievedAt: at,
          stations: water.map((station, index) => ({
            historyKey: station.historyKey,
            gaugeId: station.gaugeId,
            sourceStatus: "read",
            levelM: index === 0 ? 12 : 8,
            thresholds: { alertM: 9, warningM: 11, dangerM: 13 },
            observedAt: at,
            retrievedAt: at,
          })),
        };
      else if (kind === "rainfall")
        payload = {
          schemaVersion: 1,
          retrievedAt: at,
          stations: rain.map((station, index) => ({
            historyKey: station.historyKey,
            state: station.state,
            sourceStatus: "read",
            oneHourMm: index === 0 ? 35 : index === 1 ? 18 : 0,
            observedAt: at,
            retrievedAt: at,
          })),
        };
      else
        payload = {
          schemaVersion: 1,
          retrievedAt: at,
          regions: [],
          shelters: [40, 80, 100].map((value, index) => ({
            id: String(index),
            name: `Example PPS ${index + 1}`,
            district: "Klang",
            occupancyPercent: value,
            sourceUpdatedAt: at,
          })),
        };
      const draft: Draft = {
        id: crypto.randomUUID(),
        kind,
        payload,
        preparedAt: at,
        baseRevision:
          state.published.find((row) => row.kind === kind)?.revision ?? 0,
        report: {
          available: kind === "water" ? 67 : kind === "rainfall" ? 306 : 3,
          retained: 0,
        },
      };
      state.drafts = [
        draft,
        ...state.drafts.filter((row) => row.kind !== kind),
      ];
      return structuredClone(draft);
    },
    async publish(_uid, draftId) {
      const draft = state.drafts.find((row) => row.id === draftId);
      if (!draft) throw Error("Prepare a preview.");
      const result = {
        kind: draft.kind,
        revision: draft.baseRevision + 1,
        publishedAt: new Date().toISOString(),
        report: { ingestion: { eventsCreated: 0 } },
        alreadyPublished: false,
      };
      state.published = [
        { ...result, payload: draft.payload },
        ...state.published.filter((row) => row.kind !== draft.kind),
      ];
      state.drafts = state.drafts.filter((row) => row.id !== draftId);
      return result;
    },
  };
  return {
    source,
    fail() {
      failNext = true;
    },
  };
}
// Handles Preview Workspace for this feature.
function PreviewWorkspace() {
  const [example] = useState(demo);
  return (
    <main
      id="admin-main"
      style={{ margin: "0 auto", maxWidth: 390, width: "100%" }}
    >
      <p
        style={{
          padding: "16px 24px",
          margin: 0,
          background: "#fff2c9",
          color: "#17191c",
        }}
      >
        Development preview · Synthetic readings · No source fetch, database
        write or notification send.{" "}
        <button onClick={example.fail}>Fail next capture</button>
      </p>
      <MonitoringWorkspace
        uid="TEST-ONLY-preview-admin"
        source={example.source}
      />
    </main>
  );
}

export default function MonitoringPreview() {
  return new URLSearchParams(window.location.search).has("frame") ? (
    <PreviewWorkspace />
  ) : (
    <iframe
      title="Phone monitoring preview"
      src="/admin/dev/monitoring?frame=1"
      style={{
        width: 390,
        maxWidth: "100%",
        height: "100dvh",
        border: 0,
        display: "block",
        margin: "0 auto",
      }}
    />
  );
}

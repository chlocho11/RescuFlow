import { beforeEach, expect, it, vi } from "vitest";
import { trackingSource } from "./trackingData";

const database = vi.hoisted(() => ({
  selections: [] as string[],
  filters: [] as [string, unknown][],
  photoSelections: [] as string[],
  photoFilters: [] as [string, unknown][],
  auth: { currentUser: { uid: "citizen" } },
}));
vi.mock("../../lib/firebase", () => ({ auth: database.auth }));
vi.mock("../../lib/supabase", () => ({
  supabase: {
    from(table: string) {
      const photo = table === "citizen_sos_photos";
      const query = {
        select(columns: string) {
          (photo ? database.photoSelections : database.selections).push(columns);
          return query;
        },
        eq(column: string, value: unknown) {
          (photo ? database.photoFilters : database.filters).push([column, value]);
          return query;
        },
        order() { return query; },
        abortSignal() {
          return photo ? query : Promise.resolve({ error: null, data: [{
            reference: "case", received_at: "2026-12-18T01:00:00Z", status: "assigned",
            original: { people: 2, emergency: "Flood", waterLevel: "Unknown", extraHelp: [], description: "Test case", location: { address: "Test point", point: { lat: 3, lng: 101 } } },
            citizen_sos_photos: [{ ordinal: 0, name: "test.png" }],
          }] });
        },
        single: async () => ({ error: null, data: { mime: "image/png", base64: "TEST" } }),
      };
      return query;
    },
  },
}));
beforeEach(() => {
  database.selections.length = 0;
  database.filters.length = 0;
  database.photoSelections.length = 0;
  database.photoFilters.length = 0;
});
it("reads renamed private SOS columns while retaining the tracking and photo contracts", async () => {
  const snapshot = await trackingSource.load({ actorUid: "citizen", signal: new AbortController().signal });
  expect(database.selections[0]).toBe("reference:sos_id,received_at,original:original_report_data,citizen_sos_photos(ordinal:photo_sequence,name:file_name),status:sos_status,reviewed_at,review_note,assigned_at,mission_progress");
  expect(database.filters).toEqual([["citizen_firebase_uid", "citizen"]]);
  expect(snapshot.records[0]).toMatchObject({ reference: "case", status: "Assigned", title: "Flood", original: { people: 2 } });
  const photo = snapshot.records[0].photos![0];
  expect(photo.name).toBe("test.png");
  expect(await photo.loadUrl!(new AbortController().signal)).toBe("data:image/png;base64,TEST");
  expect(database.photoSelections).toEqual(["mime:mime_type,base64:image_base64"]);
  expect(database.photoFilters).toEqual([["sos_id", "case"], ["photo_sequence", 0]]);
});

// Logic and data helpers for preview Tracking.
import type {
  TrackingRecord,
  RequestStatus,
} from "../pages/citizen/trackingData";
import type { SosInput } from "../pages/citizen/sosModel";
import type { SosReceipt } from "../pages/citizen/sosService";
// Fictional development scenarios. Never used as an authenticated user's records.
// Handles from Preview Submission for this feature.
export function fromPreviewSubmission(
  input: SosInput,
  receipt: SosReceipt,
): TrackingRecord {
  return {
    reference: receipt.reference,
    title: input.emergency,
    area: input.location.address || "Selected map location",
    submittedAt: receipt.receivedAt,
    status: "Under review",
    contact: input.contact ? { ...input.contact } : undefined,
    photos: input.photos.map((file) => ({ name: file.name, file })),
    original: {
      people: Number(input.people),
      emergency: input.emergency,
      waterLevel: input.waterLevel,
      description: input.description,
      extraHelp: [...input.extraHelp],
      reportedUrgency: input.reportedUrgency,
      point: input.location.point,
    },
    history: [{ label: "Received", at: receipt.receivedAt }],
  };
}
// Handles preview Tracking Records for this feature.
export function previewTrackingRecords(): TrackingRecord[] {
  const statuses: RequestStatus[] = [
    "Under review",
    "Approved",
    "En route",
    "Assistance in progress",
    "Completed",
    "Rejected",
    "Cancelled",
  ];
  return statuses.map((status, index) => {
    const history = [{ label: "Received", at: "2026-10-25T00:15:00Z" }];
    if (!["Under review", "Rejected", "Cancelled"].includes(status))
      history.push({ label: "Approved", at: "2026-10-25T00:28:00Z" });
    if (["En route", "Assistance in progress", "Completed"].includes(status))
      history.push(
        { label: "Assigned", at: "2026-10-25T00:30:00Z" },
        { label: "En route", at: "2026-10-25T00:34:00Z" },
      );
    if (["Assistance in progress", "Completed"].includes(status))
      history.push({
        label: "Assistance in progress",
        at: "2026-10-25T00:50:00Z",
      });
    if (["Completed", "Rejected", "Cancelled"].includes(status))
      history.push({ label: status, at: "2026-10-25T01:15:00Z" });
    return {
      reference: `PREVIEW-CASE-${index + 1}`,
      title: index % 2 ? "Evacuation assistance" : "Trapped by floodwater",
      area: index % 2 ? "USJ 6" : "Bandar Sunway",
      submittedAt: "2026-10-25T00:15:00Z",
      status,
      history,
      photos: [],
      original: {
        people: 3,
        emergency: "Evacuation help",
        waterLevel: "Knee to waist",
        extraHelp: ["Older adult"],
        description:
          "Simulated scenario: three people need assistance leaving rising floodwater.",
        point: { lat: 3.068, lng: 101.603 },
      },
      reviewNote:
        status === "Rejected"
          ? "Example review note: please clarify where assistance is needed."
          : undefined,
      volunteer: ["En route", "Assistance in progress", "Completed"].includes(
        status,
      )
        ? {
            name: "Volunteer A",
            operationalId: "V-EXAMPLE",
            position: {
              point: { lat: 3.071, lng: 101.607 },
              observedAt: "2026-10-25T00:42:00Z",
              accuracy: 25,
            },
          }
        : undefined,
    };
  });
}

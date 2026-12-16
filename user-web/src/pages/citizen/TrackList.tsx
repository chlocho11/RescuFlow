// UI component for Track List.
import { missionStatusLabel } from "../../components/missionStatusLabel";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { requestTime } from "./trackingData";
import type { TrackingRecord } from "./trackingData";
// Handles Track List for this feature.
export function TrackList({
  records,
  onOpen,
}: {
  records: TrackingRecord[];
  onOpen(record: TrackingRecord): void;
}) {
  const [filter, setFilter] = useState("All");
  const visible = records.filter(
    (record) =>
      filter === "All" ||
      (filter === "Active"
        ? !["Completed", "Rejected", "Cancelled"].includes(record.status)
        : filter === "Completed"
          ? record.status === "Completed"
          : record.status === "Rejected"),
  );
  return (
    <>
      <div className="track-filters" role="group" aria-label="Request filters">
        {["All", "Active", "Completed", "Rejected"].map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {value}
          </button>
        ))}
      </div>
      {visible.length > 0 && (
        <div className="track-requests">
          {visible.map((record) => (
            <button
              type="button"
              className="track-request-row"
              key={record.reference}
              onClick={() => onOpen(record)}
            >
              <span>
                <strong>{record.title}</strong>
                <small>{record.area}</small>
                <small>Submitted {requestTime(record.submittedAt)}</small>
              </span>
              <span
                className={`track-status is-${record.status.toLowerCase().replaceAll(" ", "-")}`}
              >
                {record.status === "Approved"
                  ? "Awaiting Volunteer"
                  : record.status === "Rejected"
                    ? "Not approved"
                    : missionStatusLabel(record.status)}
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// Logic and data helpers for volunteer Case Map Data.
import {casePriorityLabel} from "./CasePriority";
import { auth } from "../../lib/firebase";
import { supabase } from "../../lib/supabase";
import type { MapItem } from "../../../../dev-mocks/awareness";
// Handles case Statuses for this feature.
export const caseStatuses = {
  approved: "Available",
  assigned: "Assigned",
  en_route: "On the way",
  assistance_in_progress: "Assisting",
} as const;
export type CaseMapRecord = {
  reference: string;
  receivedAt: string;
  status: keyof typeof caseStatuses;
  emergency: string;
  people: number | null;
  priority?: string | null;
  position: { lat: number; lng: number } | null;
  isOwnAssignment: boolean;
  approximate: boolean;
};
export type CaseMapPage = {
  records: CaseMapRecord[];
  total: number;
  limit: number;
  offset: number;
};
// Handles invalid for this feature.
const invalid = () => new Error("Case map data is unavailable. Please retry.");
// Handles object for this feature.
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw invalid();
  return value as Record<string, unknown>;
}
// Handles parse Case Map for this feature.
export function parseCaseMap(value: unknown): CaseMapPage {
  const page = object(value);
  if (
    !Number.isInteger(page.limit) ||
    Number(page.limit) < 1 ||
    Number(page.limit) > 200 ||
    !Number.isInteger(page.offset) ||
    Number(page.offset) < 0 ||
    Number(page.offset) > 100000 ||
    !Number.isInteger(page.total) ||
    Number(page.total) < 0 ||
    !Array.isArray(page.records) ||
    page.records.length > Number(page.limit) ||
    page.records.length > Number(page.total)
  )
    throw invalid();
  const seen = new Set<string>();
  const records = page.records.map((value) => {
    const row = object(value);
    if (
      typeof row.reference !== "string" ||
      !row.reference ||
      row.reference.length > 128 ||
      seen.has(row.reference) ||
      typeof row.receivedAt !== "string" ||
      !Number.isFinite(Date.parse(row.receivedAt)) ||
      typeof row.status !== "string" ||
      !Object.hasOwn(caseStatuses, row.status) ||
      typeof row.emergency !== "string" ||
      row.emergency.length > 500 ||
      !(
        row.people === null ||
        (Number.isInteger(row.people) && Number(row.people) >= 0)
      ) ||
      typeof row.isOwnAssignment !== "boolean" ||
      typeof row.approximate !== "boolean" ||
      row.isOwnAssignment === row.approximate ||
      (row.status === "approved" && row.isOwnAssignment)
    )
      throw invalid();
    if(row.priority != null && !["high","medium","low","unassessed"].includes(String(row.priority))) throw invalid();
    seen.add(row.reference);
    let position: CaseMapRecord["position"] = null;
    if (row.position !== null) {
      const point = object(row.position);
      const { lat, lng } = point;
      if (
        typeof lat !== "number" ||
        typeof lng !== "number" ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180 ||
        (!row.isOwnAssignment &&
          (Math.abs(lat * 100 - Math.round(lat * 100)) > 1e-8 ||
            Math.abs(lng * 100 - Math.round(lng * 100)) > 1e-8))
      )
        throw invalid();
      position = { lat, lng };
    }
    return {
      reference: row.reference,
      receivedAt: row.receivedAt,
      status: row.status as CaseMapRecord["status"],
      emergency: row.emergency,
      people: row.people as number | null,
      priority: row.priority as string | null | undefined,
      position,
      isOwnAssignment: row.isOwnAssignment,
      approximate: row.approximate,
    };
  });
  return {
    records,
    total: Number(page.total),
    limit: Number(page.limit),
    offset: Number(page.offset),
  };
}
// Handles case Map Items for this feature.
export function caseMapItems(records: CaseMapRecord[]): (MapItem & {
  sample: false;
  caseStatus: CaseMapRecord["status"];
  ownAssignment: boolean;
})[] {
  return records.flatMap((row) =>
    row.position
      ? [
          {
            id: row.reference,
            title: `${casePriorityLabel(row.priority)} priority / ${caseStatuses[row.status]}${row.isOwnAssignment ? " · Your mission" : ""}: ${row.emergency}`,
            kind: "case",
            position: row.position,
            summary: row.emergency,
            meta: row.approximate ? "Approximate area" : "Assigned location",
            status: casePriorityLabel(row.priority),
            sample: false,
            caseStatus: row.status,
            ownAssignment: row.isOwnAssignment,
          },
        ]
      : [],
  );
}
// Handles load Case Map for this feature.
export async function loadCaseMap(
  uid: string | undefined,
  signal: AbortSignal,
  offset = 0,
  limit = 200,
): Promise<CaseMapPage> {
  if (
    !uid ||
    auth.currentUser?.uid !== uid ||
    !auth.currentUser.emailVerified ||
    signal.aborted
  )
    throw invalid();
  let cancel: (() => void) | undefined;
  const cancelled = new Promise<never>((_, reject) => {
    cancel = () => reject(invalid());
    signal.addEventListener("abort", cancel, { once: true });
  });
  let result;
  try {
    result = await Promise.race([
      supabase
        .rpc("volunteer_case_map", { p_limit: limit, p_offset: offset })
        .abortSignal(signal),
      cancelled,
    ]);
  } finally {
    if (cancel) signal.removeEventListener("abort", cancel);
  }
  if (
    result.error ||
    signal.aborted ||
    auth.currentUser?.uid !== uid ||
    !auth.currentUser.emailVerified
  )
    throw invalid();
  const page = parseCaseMap(result.data);
  if (page.offset !== offset || page.limit !== limit) throw invalid();
  return page;
}

// Handles accept Map Mission for this feature.
export async function acceptMapMission(uid: string, reference: string) {
  if (auth.currentUser?.uid !== uid || !auth.currentUser.emailVerified)
    throw invalid();
  const { error } = await supabase.rpc("accept_sos_mission", {
    p_reference: reference,
  });
  if (auth.currentUser?.uid !== uid) throw invalid();
  if (error?.code === "PT409") return "unavailable";
  if (error)
    throw new Error(
      "Acceptance could not be confirmed. Check the case and try again.",
    );
  return "assigned";
}

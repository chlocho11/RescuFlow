export const selangorDistricts = [
  "Gombak", "Hulu Langat", "Hulu Selangor", "Klang", "Kuala Langat",
  "Kuala Selangor", "Petaling", "Sabak Bernam", "Sepang",
] as const;

type District = typeof selangorDistricts[number];
export type WarningArea = District | "Kuala Lumpur";
export type SelangorWarning = {
  title: string;
  detail: string;
  issuedAt: string;
  validFrom: string;
  validTo: string;
  districts: WarningArea[];
};

type ProviderWarning = {
  warning_issue?: { issued?: string; title_en?: string };
  heading_en?: string;
  text_en?: string;
  valid_from?: string;
  valid_to?: string;
};

function malaysiaTime(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) return null;
  const timestamp = `${value}+08:00`;
  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) && new Date(parsed + 8 * 3_600_000).toISOString().slice(0, 19) === value ? timestamp : null;
}

function topLevelAreas(detail: string) { return detail.replace(/\([^)]*\)/g, ""); }
function mentionsSelangorState(detail: string) {
  return /\bSelangor\b/i.test(topLevelAreas(detail).replace(/\bKuala\s+Selangor\b/gi, ""));
}

/** Explicit provider area text only; ambiguous state prose does not imply all districts. */
export function warningAreas(detail: string): WarningArea[] {
  const districts = new Set<WarningArea>();
  const topLevel = topLevelAreas(detail);
  if (/\b(?:the (?:entire|whole) state of Selangor|all districts (?:in|of) Selangor)\b/i.test(topLevel) ||
      /(?:^|[•\n])\s*Selangor\s*(?=[•\n]|$)/i.test(detail)) {
    for (const district of selangorDistricts) districts.add(district);
  }
  for (const [, list] of detail.matchAll(/\bSelangor\s*\(([^)]+)\)/gi)) {
    for (const part of list.split(/[,;]|\band\b|&/i)) {
      const name = part.trim().replace(/^Ulu\b/i, "Hulu").replace(/\s+/g, " ");
      const district = selangorDistricts.find(candidate => candidate.toLowerCase() === name.toLowerCase());
      if (district) districts.add(district);
    }
  }
  if (/\b(?:W\.?\s*P\.?\s+|Wilayah\s+Persekutuan\s+|Federal Territory(?: of)?\s+)Kuala\s+Lumpur\b/i.test(topLevel) ||
      /(?:^|[;,•\n])\s*Kuala\s+Lumpur\s*(?=[;,.!•\n]|$)/i.test(topLevel)) districts.add("Kuala Lumpur");
  return [...districts];
}

export function selangorWarnings(payload: unknown, now: number): SelangorWarning[] {
  if (!Number.isFinite(now)) throw new Error("Invalid warning check time");
  if (!Array.isArray(payload) || payload.length >= 100) throw new Error("Incomplete weather warning feed");
  const warnings = new Map<string, SelangorWarning>();
  for (const row of payload as ProviderWarning[]) {
    const category = row?.warning_issue?.title_en;
    if (typeof category !== "string" || typeof row.text_en !== "string") throw new Error("Invalid weather warning record");
    if (!/^(Thunderstorms Warning|Continuous Rain Warning)$/i.test(category.trim())) continue;
    const detail = row.text_en.trim();
    const districts = warningAreas(detail);
    if (!mentionsSelangorState(detail) && !districts.includes("Kuala Lumpur")) continue;

    const issuedAt = malaysiaTime(row.warning_issue?.issued);
    const validFrom = malaysiaTime(row.valid_from);
    const validTo = malaysiaTime(row.valid_to);
    if (!issuedAt || !validFrom || !validTo || Date.parse(validFrom) >= Date.parse(validTo)) {
      throw new Error("Invalid Selangor warning validity");
    }
    if (Date.parse(issuedAt) > now || Date.parse(validTo) <= now) continue;
    const title = row.heading_en?.trim() || category;
    warnings.set(JSON.stringify([title, detail, issuedAt, validFrom, validTo]), {
      title, detail, issuedAt, validFrom, validTo, districts,
    });
  }
  return [...warnings.values()].sort((a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt));
}

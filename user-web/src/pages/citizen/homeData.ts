import type { HomeArea } from "./homeAreas";
export { homeAreas, resolveHomeArea } from "./homeAreas";
export type { HomeArea } from "./homeAreas";

// Page-facing contract for awareness and owned requests.
type Provenance = { source: string; observedAt: string | null; fetchedAt: string | null; timeLabel?: string };
export type HomeAwareness =
  | { status: "unavailable" }
  | { status: "ready" | "stale"; advisory: (Provenance & { title: string; detail: string; alertId: string }) | null;
      rainfall: (Provenance & { label: string; detail: string; alertId?: string }) | null };
export type HomeRequest =
  | { status: "unavailable" | "empty" }
  | { status: "ready"; id: string; reference: string; label: string; submittedAt: string };
export type HomePublicContent = {
  sample?: boolean;
  forecast?: { entries: { time: string; condition: string }[]; source: string; timeLabel: string };
  river?: { value: string; detail: string; timeLabel: string; to: string };
  nearbyWarnings?: { title: string; detail: string; to: string }[];
  shelters?: { title: string; detail: string; to: string }[];
};
export type HomeSnapshot = { awareness: HomeAwareness; request: HomeRequest; content?: HomePublicContent };
export interface HomeDataSource {
  // A future adapter must enforce authenticated ownership, not trust the client
  // UID as permission. Account/area changes must cancel outstanding reads.
  load(input: { area: HomeArea; uid: string | null; signal: AbortSignal }): Promise<HomeSnapshot>;
}
export const homeDataSource: HomeDataSource = {
  async load({ area }) {
    if (import.meta.env.DEV) {
      const { getHomePreview } = await import("../../../../dev-mocks/awareness");
      return getHomePreview(area);
    }
    return { awareness: { status: "unavailable" }, request: { status: "unavailable" } };
  },
};

// Logic and data helpers for navigation.
import { homeAreas, resolveHomeArea } from "../pages/citizen/homeData";
// Navigation context only. These destinations never confer authentication or eligibility.
// Handles page Return for this feature.
export function pageReturn(
  state: unknown,
  fallback: string,
  fallbackLabel: string,
) {
  const context =
    state && typeof state === "object"
      ? (state as { returnTo?: unknown; returnLabel?: unknown })
      : {};
  const value = context.returnTo;
  const path = typeof value === "string" ? value.split("?")[0] : "";
  const known =
    /^\/(?:|map|alerts(?:\/[\w-]+)?|sos(?:\/[\w-]+)?|track|profile|preparedness|contacts|settings|about|alarm|requests\/[\w-]+|chat\/[\w-]+|missions(?:\/[\w-]+)?|operations|overview|volunteers(?:\/[\w-]+)?|sources(?:\/[\w-]+)?|volunteer\/(?:home|missions(?:\/[\w-]+)?|activity|map|more|profile|settings|application-status|alerts(?:\/[\w-]+)?|alarm|preparedness|contacts|about|chat\/[\w-]+))$/;
  if (
    typeof value !== "string" ||
    value.includes("\\") ||
    [...value].some((character) => character.charCodeAt(0) <= 32) ||
    !known.test(path)
  )
    return { to: fallback, label: fallbackLabel };
  return {
    to: value,
    label:
      typeof context.returnLabel === "string" &&
      context.returnLabel.length <= 40
        ? context.returnLabel
        : fallbackLabel,
  };
}
// Handles map Destination for this feature.
export function mapDestination(
  area: string,
  category?: string,
  record?: string,
) {
  const params = new URLSearchParams({ area: resolveHomeArea(area) });
  if (
    category &&
    ["warning", "station", "rainfall", "shelter", "forecast"].includes(category)
  )
    params.set("category", category);
  if (record && /^[\w-]+$/.test(record)) params.set("record", record);
  return `/map?${params}`;
}
// Handles is Home Area for this feature.
export function isHomeArea(value: string): value is keyof typeof homeAreas {
  return Object.hasOwn(homeAreas, value);
}

// Handles navigation Origin for this feature.
export function navigationOrigin(location: {
  pathname: string;
  search: string;
  state?: unknown;
  key?: string;
}) {
  const page = location.pathname.replace(/^\/volunteer/, "");
  const labels: Record<string, string> = {
    "/": "Home",
    "/home": "Home",
    "/map": "Map",
    "/alerts": "Alerts",
    "/track": "Track",
    "/missions": "Missions",
    "/activity": "Activity",
    "/more": "More",
    "/settings": "Settings",
    "/preparedness": "Preparedness",
    "/contacts": "Emergency contacts",
    "/about": "About",
    "/operations": "Live Operations",
    "/sos": "SOS Requests",
  };
  return {
    returnKey: location.key,
    returnState: location.state,
    returnTo: location.pathname + location.search,
    returnLabel:
      labels[page] ||
      (page.startsWith("/missions/")
        ? "Mission"
        : page.startsWith("/sos/")
          ? "SOS review"
          : "Previous page"),
  };
}

// Handles parent Navigation State for this feature.
export function parentNavigationState(state: unknown): unknown {
  return state && typeof state === "object"
    ? (state as { returnState?: unknown }).returnState
    : undefined;
}

/** App Back carries the originating entry identity, never a URL-global position. */
// Handles app Back State for this feature.
export function appBackState(state: unknown): unknown {
  const parent = parentNavigationState(state);
  const context =
    state && typeof state === "object"
      ? (state as { returnKey?: unknown })
      : {};
  if (typeof context.returnKey !== "string") return parent;
  return {
    ...(parent && typeof parent === "object" ? parent : {}),
    restoreHomeKey: context.returnKey,
  };
}

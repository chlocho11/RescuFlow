// Logic and data helpers for favourite Towns.
import { homeAreas, type HomeArea } from "../citizen/homeAreas";

// Handles storage Key for this feature.

const storageKey = (uid: string) => `rescuflow:favourite-towns:${uid}`;

// Handles read Favourite Towns for this feature.
export function readFavouriteTowns(uid?: string): HomeArea[] {
  if (!uid) return [];
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey(uid)) ?? "[]",
    );
    return Array.isArray(stored)
      ? stored.filter(
          (town): town is HomeArea =>
            typeof town === "string" && Object.hasOwn(homeAreas, town),
        )
      : [];
  } catch {
    return [];
  }
}

// Handles toggle Favourite Town for this feature.
export function toggleFavouriteTown(uid: string, town: HomeArea) {
  const towns = readFavouriteTowns(uid);
  const next = towns.includes(town)
    ? towns.filter((item) => item !== town)
    : [...towns, town];
  localStorage.setItem(storageKey(uid), JSON.stringify(next));
  return next;
}

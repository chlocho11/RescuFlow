import { homeAreas, type HomeArea } from "../citizen/homeAreas";

const storageKey = (uid: string) => `rescuflow:favourite-towns:${uid}`;

export function readFavouriteTowns(uid?: string): HomeArea[] {
  if (!uid) return [];
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey(uid)) ?? "[]");
    return Array.isArray(stored) ? stored.filter((town): town is HomeArea =>
      typeof town === "string" && Object.hasOwn(homeAreas, town)) : [];
  } catch {
    return [];
  }
}

export function toggleFavouriteTown(uid: string, town: HomeArea) {
  const towns = readFavouriteTowns(uid);
  const next = towns.includes(town) ? towns.filter(item => item !== town) : [...towns, town];
  localStorage.setItem(storageKey(uid), JSON.stringify(next));
  return next;
}

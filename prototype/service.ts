import { seed, transition } from "./scenario";
import type { Command, Scenario } from "./scenario";

export interface RescueService {
  getSnapshot(): Scenario;
  subscribe(listener: () => void): () => void;
  execute(command: Command): Promise<void>;
}
const KEY = "rescuflow.synthetic.v1";
export function createLocalService(): RescueService & {
  reset(): void;
  storageError(): string;
} {
  let current = seed();
  let issue = "";
  const listeners = new Set<() => void>();
  function read() {
    try {
      const value = localStorage.getItem(KEY);
      if (value) {
        const parsed = JSON.parse(value);
        if (parsed.version === 1 && Array.isArray(parsed.requests))
          current = {
            ...parsed,
            missionLocations: parsed.missionLocations || {},
          };
      }
    } catch {
      issue =
        "Browser storage is unavailable. Changes will last only in this tab.";
    }
  }
  read();
  function publish(next: Scenario) {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      issue =
        "Browser storage is full or unavailable. Changes will last only in this tab.";
    }
    current = next;
    listeners.forEach((fn) => fn());
  }
  if (typeof window !== "undefined")
    window.addEventListener("storage", (event) => {
      if (event.key === KEY) {
        read();
        listeners.forEach((fn) => fn());
      }
    });
  return {
    getSnapshot: () => current,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    execute: async (command) => {
      read();
      publish(transition(current, command));
    },
    reset: () => publish(seed()),
    storageError: () => issue,
  };
}

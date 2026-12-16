// Logic and data helpers for context.
import { createContext, useContext, useSyncExternalStore } from "react";
import type { Command, Position, Role } from "../../../dev-mocks/scenario";
import { createLocalService } from "../../../dev-mocks/service";

// Handles service for this feature.
export const service = createLocalService();
export type Session = {
  role: Role;
  name: string;
  uid?: string;
  email?: string;
  requiresVerification?: boolean;
} | null;
export type SosDraft = {
  description: string;
  area: string;
  people: number;
  emergency: string;
  vulnerabilities: string[];
  photos: string[];
  position: Position;
  confirmed: boolean;
};
export type SessionValue = {
  session: Session;
  authReady?: boolean;
  signIn(role: Role, name?: string): void | Promise<void>;
  refreshAuth?(): Promise<boolean>;
  signOut(): void | Promise<void>;
  run(command: Command): Promise<boolean>;
  error: string;
  notice: string;
  clear(): void;
  draft: SosDraft | null;
  saveDraft(value: SosDraft | null): void;
};
// Handles Session Context for this feature.
export const SessionContext = createContext<SessionValue | null>(null);
// Handles use Session for this feature.
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("Session provider missing");
  return value;
}
// Handles use Scenario for this feature.
export function useScenario() {
  return useSyncExternalStore(service.subscribe, service.getSnapshot);
}

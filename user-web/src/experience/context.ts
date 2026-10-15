import { createContext, useContext, useSyncExternalStore } from "react";
import { createLocalService } from "../../../prototype/service";
import type { Command, Position, Role } from "../../../prototype/scenario";

export const service = createLocalService();
export type Session = { role: Role; name: string } | null;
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
  signIn(role: Role, name?: string): void;
  signOut(): void;
  run(command: Command): Promise<boolean>;
  error: string;
  notice: string;
  clear(): void;
  draft: SosDraft | null;
  saveDraft(value: SosDraft | null): void;
};
export const SessionContext = createContext<SessionValue | null>(null);
export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("Session provider missing");
  return value;
}
export function useScenario() {
  return useSyncExternalStore(service.subscribe, service.getSnapshot);
}

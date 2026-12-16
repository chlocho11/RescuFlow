// UI component for Provider.
import type { ReactNode } from "react";
import { useState } from "react";
import type { Command } from "../../../dev-mocks/scenario";
import type { Session, SosDraft } from "./context";
import { service, SessionContext } from "./context";

// Handles Provider for this feature.
export function Provider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [draft, saveDraft] = useState<SosDraft | null>(null);
  // Handles run for this feature.
  async function run(command: Command) {
    setError("");
    setNotice("");
    try {
      await service.execute(command);
      setNotice("Changes saved to this local scenario.");
      return true;
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to save. Please try again.",
      );
      return false;
    }
  }
  return (
    <SessionContext.Provider
      value={{
        session,
        run,
        error,
        notice,
        draft,
        saveDraft,
        signIn: (role, name = "") => {
          setSession({ role, name });
          setError("");
        },
        signOut: () => setSession(null),
        clear: () => {
          setError("");
          setNotice("");
        },
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

// UI component for Google Provider.
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "firebase/auth";
import { useLocation } from "react-router";
import {
  firebaseSignOut,
  googleSignIn,
  observeIdentity,
  refreshIdentity,
} from "../lib/googleAuth";
import { disableCitizenPush } from "../lib/citizenPush";
import { SessionContext } from "./context";
import type { SosDraft } from "./context";
import { resetHomeScrollIdentity } from "./homeScroll";

// Handles Google Provider for this feature.
export function GoogleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setReady] = useState(false);
  const [, refresh] = useState(0);
  const [error, setError] = useState("");
  const [draft, saveDraft] = useState<SosDraft | null>(null);
  // Navigation intent only. Never use this value as server authorisation.
  const role = useLocation().pathname.startsWith("/volunteer")
    ? "volunteer"
    : "citizen";
  useEffect(
    () =>
      observeIdentity(
        (identity) => {
          resetHomeScrollIdentity(identity?.uid);
          setUser(identity);
          setReady(true);
          setError("");
          if (!identity) saveDraft(null);
        },
        (reason) => {
          // Handles code for this feature.
          const code = (reason as Error & { code?: string }).code;
          if (
            [
              "auth/user-disabled",
              "auth/user-token-expired",
              "auth/invalid-user-token",
              "auth/user-not-found",
            ].includes(code ?? "")
          ) {
            resetHomeScrollIdentity(undefined);
            setUser(null);
            setReady(true);
            setError("Your session is no longer valid. Please sign in again.");
          } else {
            setError("Reconnecting… Check your connection.");
          }
        },
      ),
    [],
  );
  return (
    <SessionContext.Provider
      value={{
        session: user
          ? {
              uid: user.uid,
              name: user.displayName || "",
              email: user.email || "",
              requiresVerification:
                !user.emailVerified &&
                !!user.providerData?.some(
                  (provider) => provider.providerId === "password",
                ),
              role,
            }
          : null,
        authReady,
        error,
        notice: "",
        draft,
        saveDraft,
        clear: () => setError(""),
        signIn: async () => {
          await googleSignIn();
        },
        refreshAuth: async () => {
          const identity = await refreshIdentity();
          resetHomeScrollIdentity(identity?.uid);
          setUser(identity);
          refresh((value) => value + 1);
          return !!identity?.emailVerified;
        },
        signOut: async () => {
          try {
            if (user) await disableCitizenPush(user.uid).catch(() => {});
            await firebaseSignOut();
            resetHomeScrollIdentity(undefined);
            setUser(null);
            saveDraft(null);
            setError("");
          } catch {
            setError("Sign-out failed. Check your connection and try again.");
          }
        },
        run: async () => {
          setError(
            "Saving this information is not connected yet. No changes were stored.",
          );
          return false;
        },
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

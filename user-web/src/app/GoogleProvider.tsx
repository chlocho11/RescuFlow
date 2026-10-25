import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "firebase/auth";
import { useLocation } from "react-router";
import { firebaseSignOut, googleSignIn, observeIdentity } from "../lib/googleAuth";
import { SessionContext } from "./context";
import type { SosDraft } from "./context";

export function GoogleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setReady] = useState(false);
  const [error, setError] = useState("");
  const [draft, saveDraft] = useState<SosDraft | null>(null);
  // Navigation intent only. Never use this value as server authorisation.
  const role = useLocation().pathname.startsWith("/volunteer") ? "volunteer" : "citizen";
  useEffect(() => observeIdentity((identity) => {
    setUser(identity); setReady(true);
    if (!identity) saveDraft(null);
  }, () => {
    setUser(null); setReady(true);
    setError("Unable to restore your sign-in. Please sign in again.");
  }), []);
  return <SessionContext.Provider value={{
    session: user ? { uid: user.uid, name: user.displayName || "", email: user.email || "", role } : null,
    authReady, error, notice: "", draft, saveDraft,
    clear: () => setError(""),
    signIn: async () => { await googleSignIn(); },
    signOut: async () => {
      try { await firebaseSignOut(); setUser(null); saveDraft(null); setError(""); }
      catch { setError("Sign-out failed. Check your connection and try again."); }
    },
    run: async () => {
      setError("Saving this information is not connected yet. No changes were stored.");
      return false;
    },
  }}>{children}</SessionContext.Provider>;
}

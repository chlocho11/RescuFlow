import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { User } from "firebase/auth";
import { useLocation } from "react-router";
import { firebaseSignOut, googleSignIn, observeIdentity, refreshIdentity } from "../lib/googleAuth";
import { SessionContext } from "./context";
import type { SosDraft } from "./context";

export function GoogleProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [confirmedVolunteer, setConfirmedVolunteer] = useState<User | null>(null);
  const [authReady, setReady] = useState(false);
  const [, refresh] = useState(0);
  const [error, setError] = useState("");
  const [draft, saveDraft] = useState<SosDraft | null>(null);
  // Navigation intent only. Never use this value as server authorisation.
  const role = useLocation().pathname.startsWith("/volunteer") ? "volunteer" : "citizen";
  useEffect(() => observeIdentity((identity) => {
    setUser(identity); setReady(true);
    setConfirmedVolunteer(previous => previous === identity ? previous : null);
    if (!identity) saveDraft(null);
  }, () => {
    setUser(null); setConfirmedVolunteer(null); setReady(true);
    setError("Unable to restore your sign-in. Please sign in again.");
  }), []);
  return <SessionContext.Provider value={{
    session: user ? { uid: user.uid, name: user.displayName || "", email: user.email || "", requiresVerification: !user.emailVerified && !!user.providerData?.some(provider => provider.providerId === "password"), role } : null,
    authReady, error, notice: "", draft, saveDraft,
    volunteerIdConfirmed: !!user && confirmedVolunteer === user,
    confirmVolunteerId: uid => { if (user?.uid === uid) setConfirmedVolunteer(user); },
    clear: () => setError(""),
    signIn: async () => { await googleSignIn(); },
    refreshAuth: async () => { const identity = await refreshIdentity(); setUser(identity); refresh(value => value + 1); return !!identity?.emailVerified; },
    signOut: async () => {
      try { await firebaseSignOut(); setUser(null); setConfirmedVolunteer(null); saveDraft(null); setError(""); }
      catch { setError("Sign-out failed. Check your connection and try again."); }
    },
    run: async () => {
      setError("Saving this information is not connected yet. No changes were stored.");
      return false;
    },
  }}>{children}</SessionContext.Provider>;
}

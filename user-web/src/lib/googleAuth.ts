import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "./firebase";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });
export const observeIdentity = (next: (user: User | null) => void, error: (error: Error) => void) =>
  onAuthStateChanged(auth, next, error);
// Called directly from the button click so browsers can open the popup.
export const googleSignIn = () => signInWithPopup(auth, provider);
export const firebaseSignOut = () => signOut(auth);

export function authErrorMessage(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user": return "Sign-in was cancelled. Choose Continue with Google to try again.";
    case "auth/popup-blocked": return "Your browser blocked the sign-in popup. Allow popups for this site and try again.";
    case "auth/cancelled-popup-request": return "Another sign-in window was opened. Finish there or try again.";
    case "auth/network-request-failed": return "Unable to connect. Check your internet connection and try again.";
    case "auth/unauthorized-domain": return "This domain is not authorised for sign-in. Add it in Firebase Authentication settings.";
    case "auth/operation-not-allowed": return "Google sign-in is not enabled for this Firebase project.";
    case "auth/user-disabled": return "This account has been disabled. Contact the project administrator.";
    default: return "Sign-in could not be completed. Please try again.";
  }
}

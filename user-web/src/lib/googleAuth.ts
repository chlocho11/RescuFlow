// Logic and data helpers for google Auth.
import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithPopup,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  reload,
} from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "./firebase";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });
// Handles observe Identity for this feature.
export const observeIdentity = (
  next: (user: User | null) => void,
  error: (error: Error) => void,
) => {
  let stopped = false,
    pending = false;
  const unsubscribe = onIdTokenChanged(auth, next, error);
  // Handles resume for this feature.
  async function resume() {
    if (stopped || pending || document.hidden) return;
    pending = true;
    try {
      await auth.authStateReady();
      const user = auth.currentUser;
      if (!user || stopped) return;
      await user.getIdToken(true);
      if (!stopped && auth.currentUser === user) next(user);
    } catch (reason) {
      if (!stopped)
        error(
          reason instanceof Error ? reason : new Error("Unable to reconnect."),
        );
    } finally {
      pending = false;
    }
  }
  // Handles visible for this feature.
  const visible = () => {
    void resume();
  };
  window.addEventListener("pageshow", visible);
  window.addEventListener("online", visible);
  document.addEventListener("visibilitychange", visible);
  return () => {
    stopped = true;
    unsubscribe();
    window.removeEventListener("pageshow", visible);
    window.removeEventListener("online", visible);
    document.removeEventListener("visibilitychange", visible);
  };
};
// Called directly from the button click so browsers can open the popup.
// Handles google Sign In for this feature.
export const googleSignIn = () => signInWithPopup(auth, provider);
// Handles firebase Sign Out for this feature.
export const firebaseSignOut = () => signOut(auth);

// Handles email Sign In for this feature.
export const emailSignIn = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);
// Handles email Sign Up for this feature.
export async function emailSignUp(email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );
  await sendEmailVerification(credential.user);
  return credential;
}
// Handles reset Password for this feature.
export const resetPassword = (email: string) =>
  sendPasswordResetEmail(auth, email);
// Handles send Verification for this feature.
export async function sendVerification() {
  if (!auth.currentUser) throw new Error("Sign in first");
  await sendEmailVerification(auth.currentUser);
}
// Handles refresh Identity for this feature.
export async function refreshIdentity() {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  await auth.currentUser.getIdToken(true);
  return auth.currentUser;
}

// Handles auth Error Message for this feature.
export function authErrorMessage(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
      return "Sign-in was cancelled. Choose Continue with Google to try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups for this site and try again.";
    case "auth/cancelled-popup-request":
      return "Another sign-in window was opened. Finish there or try again.";
    case "auth/network-request-failed":
      return "Unable to connect. Check your internet connection and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorised for sign-in. Add it in Firebase Authentication settings.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled for this Firebase project.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is incorrect. Try again or reset your password.";
    case "auth/email-already-in-use":
      return "An account already uses this email. Sign in using its existing method. Accounts are not linked automatically.";
    case "auth/account-exists-with-different-credential":
      return "Use your existing sign-in method for this email. Linking accounts requires a verified signed-in session.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Choose a stronger password that meets the project's password requirements.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a little before trying again.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact the project administrator.";
    default:
      return "Sign-in could not be completed. Please try again.";
  }
}

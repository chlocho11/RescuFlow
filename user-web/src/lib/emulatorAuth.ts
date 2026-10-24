import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator, getAuth, onAuthStateChanged, PhoneAuthProvider, RecaptchaVerifier,
  signInWithCredential, signOut,
} from "firebase/auth";
import type { User } from "firebase/auth";

// This module is loaded only by the development route. Never fall back to live Auth.
if (!import.meta.env.DEV) throw new Error("Local authentication testing is development-only.");

const app = initializeApp({
  apiKey: "demo-api-key",
  authDomain: "demo-rescuflow.firebaseapp.com",
  projectId: "demo-rescuflow",
}, "phone-auth-test");
const auth = getAuth(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099");

export const observe = (callback: (user: User | null) => void) =>
  onAuthStateChanged(auth, callback);
export async function requestCode(phone: string) {
  // The emulator automatically uses a mock verifier; no live CAPTCHA is bypassed.
  const verifier = new RecaptchaVerifier(auth, "phone-auth-test-recaptcha", { size: "invisible" });
  try { return await new PhoneAuthProvider(auth).verifyPhoneNumber(phone, verifier); }
  finally { verifier.clear(); }
}
export const verifyCode = (id: string, code: string) =>
  signInWithCredential(auth, PhoneAuthProvider.credential(id, code));
export const logout = () => signOut(auth);

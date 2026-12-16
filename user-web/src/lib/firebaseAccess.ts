// Logic and data helpers for firebase Access.
import { auth } from "./firebase";
import type { User } from "firebase/auth";
const pending = new WeakMap<User, Promise<string>>();
// Handles same User for this feature.
function sameUser(user: User) {
  if (auth.currentUser !== user)
    throw new Error("Your account changed. Sign in again before continuing.");
}
// Handles connect for this feature.
async function connect(user: User): Promise<string> {
  const current = await user.getIdTokenResult();
  sameUser(user);
  if (current.claims.role === "authenticated") return current.token;
  if (current.claims.role !== undefined)
    throw new Error("Your account requires administrator assistance.");
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase connection settings.");
  const response = await fetch(`${url}/functions/v1/firebase-access`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${current.token}`,
      apikey: key,
      "Content-Type": "application/json",
    },
    body: "{}",
    signal: AbortSignal.timeout(30000),
  });
  sameUser(user);
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.connected !== true)
    throw new Error(
      "Unable to connect your account. Verify your email and try again.",
    );
  const refreshed = await user.getIdTokenResult(true);
  sameUser(user);
  if (refreshed.claims.role !== "authenticated")
    throw new Error("Account access is not ready. Please retry.");
  return refreshed.token;
}
// Handles firebase Access Token for this feature.
export async function firebaseAccessToken(): Promise<string | null> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;
  if (!user.emailVerified)
    throw new Error("Verify your email before continuing.");
  let task = pending.get(user);
  if (!task) {
    task = connect(user).finally(() => pending.delete(user));
    pending.set(user, task);
  }
  return await task;
}

// Logic and data helpers for supabase.
import { createClient } from "@supabase/supabase-js";
import { firebaseAccessToken } from "./firebaseAccess";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Missing Supabase settings in .env.local");
}

// Handles supabase for this feature.
export const supabase = createClient(url, key, {
  accessToken: firebaseAccessToken,
});

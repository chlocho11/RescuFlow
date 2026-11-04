import { createClient } from "@supabase/supabase-js";
import { firebaseAccessToken } from "./firebaseAccess";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error("Missing Supabase settings in .env.local");
}

export const supabase = createClient(url, key, {
  accessToken: firebaseAccessToken,
});

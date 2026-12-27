import { createClient } from "@supabase/supabase-js";
import { createCoalescedFetch } from "./supabase/coalescedFetch.js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Supabase credentials missing.");
}

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    global: { fetch: createCoalescedFetch({ baseUrl: supabaseUrl }) },
    auth: {
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);
import { createClient } from "@supabase/supabase-js";
import { createCoalescedFetch } from "./supabase/coalescedFetch.js";
import { createAuthCallbackTracker } from "./supabase/authCallbackState.js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Supabase credentials missing.");
}

// Subscribe immediately, not in a lazy route effect: initialization may finish
// before React mounts and PASSWORD_RECOVERY would otherwise be missed.
export const authCallbackTracker = createAuthCallbackTracker(
  window.location.href, () => window.location.href
);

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
// Keep the listener synchronous; no auth requests from this callback.
supabase.auth.onAuthStateChange((event, session) => {
  authCallbackTracker.observe(event, session);
});

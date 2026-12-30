// Capture the initial PKCE redirect before Supabase removes the one-time code.
// A stored session or a direct navigation to /reset-password is not recovery.
// This value is used only to bind the callback to the current SDK session,
// not for authorization; the service verifies the user through the Auth API.
export function getSessionIdentity(session) {
  try {
    const token = session?.access_token?.split(".")[1] || "";
    const payload = JSON.parse(atob(token.replace(/-/g, "+").replace(/_/g, "/")));
    const userId = session?.user?.id;
    return userId && payload.session_id
      ? { userId, sessionId: payload.session_id }
      : null;
  } catch {
    return null;
  }
}

export function createAuthCallbackTracker(initialHref, currentHref) {
  const start = new URL(initialHref);
  const route = start.pathname;
  const kind = route === "/reset-password" ? "recovery"
    : route === "/auth/confirmed" ? "confirmation"
    : route === "/signup" && start.searchParams.get("google_signup") === "1" ? "google-signup"
    : null;
  const errorKeys = ["error", "error_code", "error_description"];
  const hasError = url => errorKeys.some(key =>
    url.searchParams.has(key) || new URLSearchParams(url.hash.slice(1)).has(key));
  const attempted = Boolean(kind && (start.searchParams.has("code") || hasError(start)));
  const callback = Boolean(kind && start.searchParams.get("code") && !hasError(start));
  let candidate = null;
  let verified = null;
  let settled = false;
  let finish;
  const initialized = new Promise(resolve => { finish = resolve; });
  const expectedEvent = kind === "recovery" ? "PASSWORD_RECOVERY" : "SIGNED_IN";

  function observe(event, session) {
    const identity = getSessionIdentity(session);
    const different = existing => existing && identity && (existing.userId !== identity.userId || existing.sessionId !== identity.sessionId);
    if (event === "SIGNED_OUT" || different(verified) || different(candidate)) {
      verified = null;
      candidate = null;
    }
    if (!settled && callback && event === expectedEvent && identity) {
      candidate = identity;
    }
    if (event === "INITIAL_SESSION" && !settled) {
      const current = new URL(currentHref());
      // The SDK emits the callback event, then removes the code only on success.
      if (callback && candidate && identity && !different(candidate) && current.pathname === route
          && !current.searchParams.has("code") && !hasError(current)) {
        verified = { kind, ...identity };
      }
      settled = true;
      finish();
    }
  }

  async function wait(kindToVerify) {
    if (!callback || kind !== kindToVerify) return null;
    await initialized;
    return verified?.kind === kindToVerify && new URL(currentHref()).pathname === route ? { ...verified } : null;
  }
  function consume(kindToVerify) {
    if (verified?.kind === kindToVerify) verified = null;
  }
  return { observe, wait, consume, attempted: kindToVerify => kind === kindToVerify && attempted };
}

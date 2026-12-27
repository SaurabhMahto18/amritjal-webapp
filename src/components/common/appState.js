// Display-only state metadata; authorization still belongs to the route guards.
export const APP_STATES = Object.freeze({
  "not-found": {
    badge: "404",
    title: "Page not found",
    message: "This page may have moved or the link may no longer be available.",
    tone: "info",
  },
  error: {
    badge: "Unable to load",
    title: "Something went wrong",
    message: "This page could not load. Please try again.",
    tone: "error",
    retryLabel: "Try again",
  },
  offline: {
    badge: "Offline",
    title: "You're offline",
    message: "Check your Wi-Fi or mobile data, then try again.",
    tone: "offline",
    retryLabel: "Try again",
  },
  access: {
    badge: "Secure access",
    title: "Business access unavailable",
    message: "We could not verify your business access. Access remains blocked until verification succeeds.",
    tone: "access",
    retryLabel: "Retry verification",
  },
  "admin-access": {
    badge: "Secure access",
    title: "Admin access unavailable",
    message: "We could not verify your administrator access. Access remains blocked until verification succeeds.",
    tone: "access",
    retryLabel: "Retry verification",
  },
  "offline-access": {
    badge: "Offline",
    title: "You're offline",
    message: "Connect to the internet to verify your business access. Access remains blocked until verification succeeds.",
    tone: "offline",
    retryLabel: "Retry verification",
  },
  "offline-admin-access": {
    badge: "Offline",
    title: "You're offline",
    message: "Connect to the internet to verify your administrator access. Access remains blocked until verification succeeds.",
    tone: "offline",
    retryLabel: "Retry verification",
  },
});

export function resolveAppStateKind(kind = "error", online = true) {
  if (kind === "not-found") return kind;
  if (kind === "access") return online === false ? "offline-access" : kind;
  if (kind === "admin-access") return online === false ? "offline-admin-access" : kind;
  return online === false ? "offline" : "error";
}

// Definite session/permission failures retain the existing sign-in redirect.
// Transport/database/unknown failures remain locked with an explicit retry.
export function isAdminAuthorizationError(error) {
  const status = Number(error?.status);
  return status === 401 || status === 403 ||
    error?.name === "AuthSessionMissingError" ||
    ["42501", "PGRST301", "PGRST302", "session_not_found", "bad_jwt", "refresh_token_not_found"].includes(error?.code);
}

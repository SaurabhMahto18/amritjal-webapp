export const GOOGLE_SIGNUP_INTENT_KEY = "amrit_jal_google_signup_intent";
const MAX_AGE_MS = 15 * 60 * 1000;

export function beginGoogleSignupIntent(storage, businessName, acceptedTerms,
  now = Date.now(), nonce = globalThis.crypto.randomUUID()) {
  if (!acceptedTerms || !businessName || businessName.length > 120) {
    throw new Error("Business name and terms acceptance are required.");
  }
  storage.setItem(GOOGLE_SIGNUP_INTENT_KEY, JSON.stringify({
    nonce, businessName, acceptedTerms: true, createdAt: now,
  }));
  return nonce;
}
export function consumeGoogleSignupIntent(storage, nonce, now = Date.now()) {
  try {
    const value = JSON.parse(storage.getItem(GOOGLE_SIGNUP_INTENT_KEY) || "null");
    if (!nonce || nonce !== value?.nonce) return null;
    storage.removeItem(GOOGLE_SIGNUP_INTENT_KEY);
    const age = now - value.createdAt;
    if (!value.acceptedTerms || !Number.isFinite(age) || age < 0 || age > MAX_AGE_MS
        || typeof value.businessName !== "string" || !value.businessName.trim()
        || value.businessName.length > 120) return null;
    return { businessName: value.businessName.trim() };
  } catch {
    return null;
  }
}

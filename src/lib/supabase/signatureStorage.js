// Signature references are tenant-bound storage paths, never public/signed URLs.
export const SIGNATURE_BUCKET = "business-signatures";
export const SIGNATURE_URL_TTL_SECONDS = 300;
export const SIGNATURE_UNAVAILABLE = "Signature unavailable. Reload or upload a new signature in Settings.";

const PATH_PATTERN = /^([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})\/signature-[0-9]{1,16}\.(?:png|jpg|jpeg|webp)$/;

function getProjectOrigin(supabaseUrl) {
  try {
    const url = new URL(supabaseUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function normalizeSignatureObjectPath(value, { ownerId, businessId, supabaseUrl } = {}) {
  if (typeof value !== "string" || !ownerId || !businessId) return null;
  let path = value;
  if (value.startsWith("https://")) {
    const origin = getProjectOrigin(supabaseUrl);
    if (!origin) return null;
    const prefix = origin + "/storage/v1/object/public/" + SIGNATURE_BUCKET + "/";
    if (!value.startsWith(prefix)) return null;
    path = value.slice(prefix.length);
  }
  const match = PATH_PATTERN.exec(path);
  if (!match || match[0] !== path || match[1] !== String(ownerId) || match[2] !== String(businessId)) return null;
  return path;
}

function isExpectedSignedUrl(value, path, supabaseUrl) {
  try {
    const url = new URL(value);
    const origin = getProjectOrigin(supabaseUrl);
    const expectedPath = "/storage/v1/object/sign/" + SIGNATURE_BUCKET + "/" + path;
    return Boolean(origin)
      && typeof value === "string" && value.startsWith(origin + expectedPath + "?")
      && url.origin === origin
      && url.pathname === expectedPath
      && url.searchParams.getAll("token").length === 1
      && Boolean(url.searchParams.get("token"))
      && [...url.searchParams.keys()].length === 1
      && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

// Call only with an already verified owner/business context. Supabase Storage
// must enforce matching authenticated SELECT RLS; never fall back to public URLs.
export async function resolvePrivateSignature(value, { ownerId, businessId, supabaseUrl, storage } = {}) {
  if (!value) return { path: null, url: null, warning: "" };
  const path = normalizeSignatureObjectPath(value, { ownerId, businessId, supabaseUrl });
  if (!path) return { path: null, url: null, warning: SIGNATURE_UNAVAILABLE };
  try {
    const { data, error } = await storage.from(SIGNATURE_BUCKET).createSignedUrl(path, SIGNATURE_URL_TTL_SECONDS);
    if (error || !isExpectedSignedUrl(data?.signedUrl, path, supabaseUrl)) {
      return { path, url: null, warning: SIGNATURE_UNAVAILABLE };
    }
    return { path, url: data.signedUrl, warning: "" };
  } catch {
    return { path, url: null, warning: SIGNATURE_UNAVAILABLE };
  }
}

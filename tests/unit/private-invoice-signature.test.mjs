import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  normalizeSignatureObjectPath,
  resolvePrivateSignature,
  SIGNATURE_BUCKET,
  SIGNATURE_URL_TTL_SECONDS,
} from "../../src/lib/supabase/signatureStorage.js";

const origin = "https://fixture.supabase.invalid";
const ownerId = "owner-1111";
const businessId = "business-2222";
const context = { ownerId, businessId, supabaseUrl: origin };
const path = ownerId + "/" + businessId + "/signature-1798670000000.png";
const legacy = origin + "/storage/v1/object/public/" + SIGNATURE_BUCKET + "/" + path;
const signed = origin + "/storage/v1/object/sign/" + SIGNATURE_BUCKET + "/" + path + "?token=fixture";
function fakeStorage(result) {
  const calls = [];
  return {
    calls,
    storage: { from(bucket) { return { async createSignedUrl(objectPath, ttl) { calls.push({ bucket, objectPath, ttl }); return result; } }; } },
  };
}

test("canonical and same-project legacy references resolve to the same tenant-scoped object path", () => {
  assert.equal(normalizeSignatureObjectPath(path, context), path);
  assert.equal(normalizeSignatureObjectPath(legacy, context), path);
});

test("foreign tenant/owner, external, tokenized, traversal, malformed or arbitrary paths fail closed", () => {
  for (const value of [
    path.replace(ownerId, "foreign"), path.replace(businessId, "foreign"),
    legacy.replace(origin, "https://evil.invalid"), legacy + "?x=1", legacy + "#fragment",
    signed, origin + "/storage/v1/object/public/other-bucket/" + path,
    legacy.replace("signature-", "../signature-"), path.replace("signature-", "%2e%2e/signature-"),
    path.replace("signature-", "avatar-"), path.replace(".png", ".svg"),
    path + "\n", legacy + "\n", path.replace("/", "\\"), "",
  ]) assert.equal(normalizeSignatureObjectPath(value, context), null, value);
  assert.equal(normalizeSignatureObjectPath(path, { ...context, ownerId: null }), null);
});

test("signing uses exact bucket/path with short TTL and never signs or returns invalid references", async () => {
  const fixture = fakeStorage({ data: { signedUrl: signed }, error: null });
  assert.deepEqual(await resolvePrivateSignature(legacy, { ...context, storage: fixture.storage }), { path, url: signed, warning: "" });
  assert.deepEqual(fixture.calls, [{ bucket: SIGNATURE_BUCKET, objectPath: path, ttl: SIGNATURE_URL_TTL_SECONDS }]);
  assert.ok(SIGNATURE_URL_TTL_SECONDS > 0 && SIGNATURE_URL_TTL_SECONDS <= 300);
  const rejected = await resolvePrivateSignature("https://evil.invalid/signature.png", { ...context, storage: fixture.storage });
  assert.equal(rejected.url, null); assert.ok(rejected.warning);
  assert.equal(fixture.calls.length, 1);
});

test("storage permission failures and malformed sign responses omit the image without public fallback", async () => {
  for (const result of [
    { error: new Error("denied") },
    { data: { signedUrl: legacy } },
    { data: { signedUrl: signed.replace(origin, "https://evil.invalid") } },
    { data: { signedUrl: signed.replace(businessId, "foreign") } },
    { data: { signedUrl: signed + "&download=other" } },
    { data: { signedUrl: signed.replace("/storage/", "/a/../storage/") } },
  ]) {
    const fixture = fakeStorage(result);
    const actual = await resolvePrivateSignature(path, { ...context, storage: fixture.storage });
    assert.equal(actual.path, path); assert.equal(actual.url, null); assert.ok(actual.warning);
  }
  const empty = fakeStorage({});
  assert.deepEqual(await resolvePrivateSignature(null, { ...context, storage: empty.storage }), { path: null, url: null, warning: "" });
  assert.equal(empty.calls.length, 0);
});

test("settings and invoice image paths use private resolution; stored payload is path only", () => {
  const settings = readFileSync(new URL("../../src/features/settings/components/AdditionalDetailsForm.jsx", import.meta.url), "utf8");
  assert.match(settings, /resolvePrivateSignature\(uploadedPath/);
  assert.match(settings, /signature_image_url: nextSignaturePath/);
  assert.doesNotMatch(settings, /getPublicUrl|signature_image_url: uploadedPreview/);
  for (const name of ["StandardInvoicePrint", "ReportStyleInvoicePrint"]) {
    const page = readFileSync(new URL("../../src/features/invoices/print/" + name + ".jsx", import.meta.url), "utf8");
    assert.match(page, /resolvePrivateSignature\(/);
    assert.match(page, /src=\{data\.signature\.url\}/);
    assert.doesNotMatch(page, /src=\{settings\??\.signature_image_url\}/);
    assert.match(page, /omits the signature image/);
  }
});

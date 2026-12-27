import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_STATES, resolveAppStateKind, isAdminAuthorizationError } from "../../src/components/common/appState.js";
import en from "../../src/i18n/locales/en.json" with { type: "json" };
import hi from "../../src/i18n/locales/hi.json" with { type: "json" };
import hinglish from "../../src/i18n/locales/hinglish.json" with { type: "json" };

test("online verification failures are not mislabeled as offline; 404 is independent", () => {
  assert.equal(resolveAppStateKind("error", true), "error");
  assert.equal(resolveAppStateKind("error", false), "offline");
  assert.equal(resolveAppStateKind("access", true), "access");
  assert.equal(resolveAppStateKind("access", false), "offline-access");
  assert.equal(resolveAppStateKind("admin-access", true), "admin-access");
  assert.equal(resolveAppStateKind("admin-access", false), "offline-admin-access");
  assert.equal(resolveAppStateKind("not-found", false), "not-found");
  assert.equal(resolveAppStateKind("unknown", true), "error");
});

test("all three catalogs cover every displayed app-state label", () => {
  for (const state of Object.values(APP_STATES)) {
    for (const key of [state.badge, state.title, state.message, state.retryLabel].filter(Boolean)) {
      for (const dictionary of [en, hi, hinglish]) assert.ok(Object.hasOwn(dictionary, key), key);
    }
  }
});

test("explicit missing/invalid auth and permission denial retain login redirect; transport failures do not authorize", () => {
  for (const err of [{status:401}, {status:403}, {name:"AuthSessionMissingError"}, {code:"42501"}, {code:"PGRST301"}]) {
    assert.equal(isAdminAuthorizationError(err), true);
  }
  for (const err of [new TypeError("Failed to fetch"), {status:503}, {code:"XX000"}, undefined]) {
    assert.equal(isAdminAuthorizationError(err), false);
  }
});

test("route guards still deny protected content while unverified and never render raw accessError", () => {
  const owner = readFileSync(new URL("../../src/features/auth/components/ProtectedRoute.jsx", import.meta.url), "utf8");
  const admin = readFileSync(new URL("../../src/features/admin/components/ProtectedAdminRoute.jsx", import.meta.url), "utf8");
  assert.ok(owner.includes("if (!isAuthenticated)"));
  assert.ok(owner.includes("if (!businessAccess && (accessLoading || !accessError))"));
  assert.ok(owner.includes("if (accessError || !businessAccess)"));
  assert.ok(owner.includes('kind="access" onRetry={refreshBusinessAccess}'));
  assert.ok(!owner.includes("{accessError}"));
  assert.ok(owner.includes("if (isBusinessSuspended)"));
  assert.ok(owner.indexOf("if (accessError || !businessAccess)") < owner.indexOf("<Outlet />"));
  assert.ok(admin.includes('result.isAdmin ? "authorized" : "unauthorized"'));
  assert.ok(admin.includes('if (status === "unauthorized")'));
  assert.ok(admin.includes('to="/admin/login"'));
  assert.ok(admin.includes('if (status !== "authorized")'));
  assert.ok(admin.indexOf('if (status !== "authorized")') < admin.indexOf("<Outlet />"));
  assert.ok(admin.includes("request !== latestRequest"));
  assert.ok(admin.includes("++latestRequest;"));
});

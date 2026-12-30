import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mobilePresentation } from "../../src/app/mobilePresentation.js";

test("every workspace route has a mobile presentation profile; dashboard and printing retain their own layout",()=>{
  const routes=["/dashboard","/deliveries","/deliveries/new","/deliveries/bulk","/customers","/customers/new","/customers/import","/customers/id","/customers/id/edit","/monthly-card","/groups","/products","/products/id","/jars","/events","/events/id","/routes","/load-unload","/employees","/employees/id","/employees/id/edit","/employee-payments","/leaves","/payments","/payments/new","/ledger","/invoices","/invoices/new","/invoices/id/edit","/invoices/id","/invoices/printer-settings","/expenses","/expenses/new","/wallet-transactions","/reports","/reports/bulk","/imports/monthly","/subscription","/subscription/my-plan","/subscription/upgrade","/subscription/history","/subscription/checkout","/subscription/payment-submission","/subscription/payment-status","/support","/announcements","/sms","/whatsapp","/settings"];
  for(const r of routes){const profile=mobilePresentation(r);assert.ok(profile.page&&profile.theme&&profile.module,r)}
  assert.equal(mobilePresentation("/dashboard").page,"dashboard");
  assert.equal(mobilePresentation("/customers/id/edit").page,"form");
  assert.equal(mobilePresentation("/deliveries/bulk").page,"register");
  assert.equal(mobilePresentation("/invoices/id/print/thermal").page,"print");
  assert.equal(mobilePresentation("/invoices/id/print/standard").page,"print");
});
test("mobile styles are screen-only, scoped, retain safe areas, and exclude print",()=>{
  const css=readFileSync(new URL("../../src/styles/mobile-workspace.css",import.meta.url),"utf8");
  assert.match(css,/@media screen and \(max-width: 767px\)/);
  assert.match(css,/not\(\[data-theme-document\]\)/);
  assert.match(css,/not\(\[data-aj-mobile-page="dashboard"\]\)/);
  assert.match(css,/safe-area-inset-bottom/);
  assert.match(css,/data-aj-mobile-field-grid="customer"/);
  assert.match(css,/data-aj-mobile-field-grid="payment"/);
  assert.doesNotMatch(css,/display:\s*none/);
});

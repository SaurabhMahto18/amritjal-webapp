import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolveFeatureTier,canAccessFeature,canAccessDashboardTab,canAccessCustomerSection} from "../../src/features/subscription/services/featureAccess.js";
const now=Date.parse("2027-01-01T12:00:00Z");
const active={status:"active",starts_at:"2026-12-01T00:00:00Z",ends_at:"2027-02-01T00:00:00Z"};
const sub=(code,extra={})=>({...active,subscription_plans:{code},...extra});
test("Free Start keeps only basic routes; deep links and encoded aliases cannot bypass locks",()=>{
  const tier=resolveFeatureTier(sub("free_start"),now);
  assert.equal(tier,"free");
  for(const path of ["/dashboard","/customers","/customers/new","/customers/user-id/edit","/products","/products/id","/deliveries","/deliveries/new","/payments/new","/support","/settings","/subscription","/subscription/checkout"])assert.equal(canAccessFeature(tier,path),true,path);
  for(const path of ["/deliveries/bulk","/customers/import","/CUSTOMERS/IMPORT/","/customers/%69mport","/customers/%252e%252e","/customers/a%2F..","/customers/a%5Cb","/reports/bulk","/invoices/abc/print/thermal","/security-deposits","/groups","/employees","/events","/ledger","/jars","/whatsapp","/sms","/expenses","/wallet-transactions","/imports/monthly"])assert.equal(canAccessFeature(tier,path),false,path);
  assert.equal(canAccessDashboardTab(tier,"finance"),false);assert.equal(canAccessDashboardTab(tier,"today"),true);
  assert.equal(canAccessCustomerSection(tier,"Security Deposit"),false);assert.equal(canAccessCustomerSection(tier,"Payments"),true);
});
test("valid paid, gifted paid and valid override retain access; expiry and unknown fail closed",()=>{
  for(const code of ["growth_starter","growth","growth_pro","growth_business","growth_enterprise","scale"])assert.equal(resolveFeatureTier(sub(code),now),"premium");
  assert.equal(resolveFeatureTier(sub("growth_pro",{is_complimentary:true}),now),"premium");
  assert.equal(resolveFeatureTier(sub("free_start",{full_access_override:true,access_expires_at:"2027-02-01T00:00:00Z"}),now),"premium");
  assert.equal(resolveFeatureTier(sub("free_start",{full_access_override:true,access_expires_at:"2026-12-31"}),now),"free");
  assert.equal(resolveFeatureTier(sub("growth",{status:"cancelled"}),now),"premium");
  for(const candidate of [null,sub("unknown"),sub("growth",{ends_at:"2026-12-31"}),sub("growth",{status:"trialing",trial_ends_at:"2026-12-31"}),sub("growth",{starts_at:null}),sub("growth",{status:"suspended"}),sub("growth",{ends_at:"bogus"})])assert.equal(resolveFeatureTier(candidate,now),"restricted");
  assert.equal(canAccessFeature("premium","/reports/bulk"),true);
});
test("authentication gate, sidebar and dashboard share plan access; blocked route redirects",()=>{
  const read=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");
  const route=read("src/features/auth/components/ProtectedRoute.jsx"),boundary=read("src/features/subscription/services/FeatureAccessBoundary.jsx"),sidebar=read("src/components/layout/Sidebar.jsx"),dash=read("src/features/dashboard/pages/DashboardPage.jsx");
  assert.match(route,/<FeatureAccessBoundary/);
  assert.match(boundary,/eq\("business_id",businessId\)/);
  assert.match(boundary,/<Navigate to="\/subscription" replace/);
  assert.match(sidebar,/data-feature-locked=/);
  assert.match(dash,/featureAccess.canAccess\(quickCreate.path\)/);
  assert.match(dash,/featureAccess.canTab\("finance"\)/);
});
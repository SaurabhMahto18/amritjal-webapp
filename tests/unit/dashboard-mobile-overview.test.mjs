import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../../src/features/dashboard/pages/DashboardPage.jsx",import.meta.url),"utf8");
test("mobile overview matches the native flat directory and quick create without duplicating desktop controls",()=>{
  assert.match(source,/useSyncExternalStore\(subscribeMobileOverview, getMobileOverview/);
  assert.match(source,/isMobileOverview \? <MobileOverview[\s\S]*? : <>/);
  const body=source.split("function MobileOverview(")[1].split("function DashboardActivityDetails(")[0];
  for(const label of ["Today's payment received","Customers","View business reports"])assert.ok(body.includes(label),label);
  assert.doesNotMatch(body,/jv-native-operations|Customer due|Today Jars:/);
  assert.doesNotMatch(body,/jv-native-quick-scroll/);
  const groups=source.split("const MOBILE_FEATURE_GROUPS = [")[1].split("// Render only")[0];
  const routes=[...groups.matchAll(/\["[^"]+", "(\/[^"]+)",/g)].map(m=>m[1]);
  assert.equal(routes.length,25);
  assert.equal(new Set(routes).size,25);
  const order=body.match(/const featureOrder = \[([^\]]+)\]/)[1].match(/"\/[^"]+"/g).map(x=>JSON.parse(x));
  assert.deepEqual([...order].sort(),[...routes].sort());
  assert.match(body,/className="jv-native-features-grid"/);
  assert.match(body,/className="jv-native-ring"/);
  assert.match(source,/<DashboardActivityDetails mobile=\{isMobileOverview\} open=\{activityOpen\}/);
  assert.match(source,/open&&<div className="mt-3 space-y-4">/);
  assert.match(source,/isMobileOverview&&<nav className="jv-native-top-tabs"/);
  assert.match(source,/!isMobileOverview && <nav/);
});
test("mobile dock has four navigation links and a staggered real form quick action menu",()=>{const dock=readFileSync(new URL("../../src/app/AppLayout.jsx",import.meta.url),"utf8");const css=readFileSync(new URL("../../src/app/mobile-owner-dock.css",import.meta.url),"utf8");assert.match(dock,/aria-expanded=\{open\}/);assert.match(dock,/mobileQuickAction:path/);assert.equal([...dock.split("const MOBILE_CREATE = ")[1].split(";")[0].matchAll(/"\/[a-z]+"/g)].length,8);assert.match(source,/QUICK_ACTIONS.find\(action=>action.path===path\)/);assert.match(source,/setQuickCreate\(item\)/);assert.match(css,/animation-delay:calc\(var\(--i\) \* 45ms\)/);assert.match(css,/prefers-reduced-motion/);});

test("hidden responsive navigation is not mounted and mobile initially requests only the small summary",()=>{const layout=readFileSync(new URL("../../src/app/AppLayout.jsx",import.meta.url),"utf8");assert.match(layout,/isDesktop && <aside/);assert.match(layout,/!isDesktop && mobileMenuOpen/);assert.match(layout,/isPhone && <MobileOwnerDock/);assert.match(source,/needsFull=!isMobileOverview\|\|activeTab!=="today"\|\|activityOpen/);assert.match(source,/getDashboardSummary\(\{mode\}\)/);assert.match(source,/summary\.scope!=="home"/);});

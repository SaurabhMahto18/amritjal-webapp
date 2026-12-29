import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source=readFileSync(new URL("../../src/features/dashboard/pages/DashboardPage.jsx",import.meta.url),"utf8");
test("mobile overview restores the grouped directory and quick create without duplicating desktop controls",()=>{
  assert.match(source,/useSyncExternalStore\(subscribeMobileOverview, getMobileOverview/);
  assert.match(source,/isMobileOverview \? <MobileOverview[\s\S]*? : <>/);
  const body=source.split("function MobileOverview(")[1].split("function DashboardActivityDetails(")[0];
  for(const label of ["Collected today","Customer due","Today Jars:","Quick Create"])assert.ok(body.includes(label),label);
  assert.match(body,/summary\?\.todayReturnedJarCount/);
  assert.match(body,/onClick=\{\(\) => onQuickCreate\(item\)\}/);
  const groups=source.split("const MOBILE_FEATURE_GROUPS = [")[1].split("// Render only")[0];
  const routes=[...groups.matchAll(/\["[^"]+", "(\/[^"]+)",/g)].map(m=>m[1]);
  assert.equal(routes.length,24);
  assert.equal(new Set(routes).size,24);
  assert.match(source,/<DashboardActivityDetails mobile=\{isMobileOverview\}>/);
});
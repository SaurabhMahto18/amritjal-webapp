import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "@babel/parser";
import {
  APP_REFERENCE_PLANS,
  referencePlanCatalog,
  resolvePublicPlanCatalog,
} from "../../src/features/landing/pages/product/publicPlanCatalog.js";

test("landing reference plans match the main app fallback without added plans or prices", () => {
  const source = readFileSync(new URL("../../src/features/subscription/pages/PublicSubscriptionPage.jsx", import.meta.url), "utf8");
  const program = parse(source, { sourceType: "module", plugins: ["jsx"] }).program;
  const declaration = program.body.flatMap((node) => node.type === "VariableDeclaration" ? node.declarations : [])
    .find(({ id }) => id.type === "Identifier" && id.name === "FALLBACK_PLANS");
  assert.equal(declaration.init.type, "ArrayExpression");
  const canonical = declaration.init.elements.map((element) => Object.fromEntries(element.properties.map(({ key, value }) => {
    assert.ok(["StringLiteral", "NumericLiteral", "BooleanLiteral", "NullLiteral"].includes(value.type));
    return [key.name, value.type === "NullLiteral" ? null : value.value];
  })));
  assert.deepEqual(APP_REFERENCE_PLANS, canonical);
  assert.equal(referencePlanCatalog().plans.length, 6);
  assert.ok(referencePlanCatalog().plans.every((plan) => plan.reference));
  assert.ok(!referencePlanCatalog().plans.some(({ id }) => id === "growth_enterprise"));
});

test("active public catalog supersedes all reference data without silently merging", () => {
  const current = resolvePublicPlanCatalog([
    { code: "growth_enterprise", name: "Current Enterprise", description: "Active plan", max_customers: 1500, price_monthly: "1500.50", price_yearly: 15500, is_active: true, is_custom: false },
    { code: "retired", name: "Retired", max_customers: 100, price_monthly: 99, is_active: false },
  ]);
  assert.deepEqual(current, {status:"live",plans:[{ id:"growth_enterprise",name:"Current Enterprise",description:"Active plan",customers:1500,monthly:1500.5,yearly:15500,isCustom:false,popular:false,reference:false }]});
});

test("empty catalog renders explicitly marked app reference prices", () => {
  const result = resolvePublicPlanCatalog([]);
  assert.equal(result.status,"reference");
  assert.equal(result.plans[0].monthly,0);
  assert.equal(result.plans.at(-1).isCustom,true);
});

test("missing or invalid non-custom prices and capacity are unavailable, not free or custom", () => {
  const result = resolvePublicPlanCatalog([
    { code:"unknown_new_plan", name:"New plan", is_active:true, is_custom:false, max_customers:"", price_monthly:null, price_yearly:-1 },
    { code:"zero", name:"Zero plan", is_active:true, is_custom:false, max_customers:25, price_monthly:0, price_yearly:"0" },
  ]);
  assert.equal(result.plans[0].isCustom,false);
  assert.equal(result.plans[0].customers,null);
  assert.equal(result.plans[0].monthly,null);
  assert.equal(result.plans[0].yearly,null);
  assert.equal(result.plans[1].monthly,0);
  assert.equal(result.plans[1].yearly,0);
  assert.throws(() => resolvePublicPlanCatalog(null));
  assert.throws(() => resolvePublicPlanCatalog([{code:"a",name:"",is_active:true}]));
  assert.throws(() => resolvePublicPlanCatalog([{code:"a",name:"A",is_active:true},{code:"a",name:"Duplicate",is_active:true}]));
});

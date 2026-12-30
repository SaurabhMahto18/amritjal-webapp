import test from "node:test";
import assert from "node:assert/strict";
import { catalogPrice, catalogCapacity, catalogCanChoose, catalogOffers, resolveSubscriptionCatalog, catalogCanSubmitPayment, samePayablePlan } from "../../src/features/subscription/services/subscriptionCatalog.js";
const live = { id:"id-1",code:"growth",name:"Growth",is_active:true,max_customers:100,price_monthly:109,price_yearly:"1090.50",is_custom:false };
const reference = [{ code:"starter",name:"Starter",price_monthly:59,price_yearly:590 }];
test("empty, inactive-only or fallback rows cannot be checkout offers", () => {
  assert.deepEqual(resolveSubscriptionCatalog([],reference),{status:"reference",plans:reference});
  assert.deepEqual(resolveSubscriptionCatalog([{...live,is_active:false}],reference),{status:"reference",plans:reference});
  assert.equal(catalogCanChoose(live,"monthly",true),false);
  assert.equal(catalogCanChoose(reference[0],"monthly"),false);
  assert.deepEqual(catalogOffers(reference,"https://example.com"),[]);
});
test("active server rows supplant fallback, malformed and duplicate rows fail", () => {
  assert.deepEqual(resolveSubscriptionCatalog([live,{...live,is_active:false}],reference),{status:"live",plans:[live]});
  assert.throws(()=>resolveSubscriptionCatalog([live,live],reference));
  assert.throws(()=>resolveSubscriptionCatalog([{...live,id:null}],reference));
});
test("zero or decimal prices stay real, invalid plans cannot be published/purchased", () => {
  assert.equal(catalogPrice(live,"yearly"),1090.5);
  assert.equal(catalogCanChoose({...live,price_monthly:0},"monthly"),true);
  const invalid={...live,price_monthly:null,price_yearly:-1};
  for(const bad of [null,undefined,"",false,-1,"garbage",Infinity]) assert.equal(catalogPrice({...live,price_monthly:bad},"monthly"),null);
  assert.equal(catalogCanChoose(invalid,"monthly"),false);
  assert.deepEqual(catalogOffers([invalid],"https://example.com"),[]);
  assert.deepEqual(catalogOffers([live],"https://example.com").map(x=>x.price),[109,1090.5]);
  assert.equal(catalogCapacity({...live,max_customers:null}),null);
  assert.equal(catalogCanChoose({...live,max_customers:0},"monthly"),false);
});
test("custom contact remains available without payment offer", () => {
  const custom={...live,is_custom:true,max_customers:null,price_monthly:null,price_yearly:null};
  assert.equal(catalogCanChoose(custom,"monthly",true),true);
  assert.deepEqual(catalogOffers([custom],"https://example.com"),[]);
});

test("checkout blocks zero, custom, invalid and stale plan; amount and capacity must match fresh server row", () => {
  assert.equal(catalogCanSubmitPayment(live,"growth","monthly"),true);
  assert.equal(catalogCanSubmitPayment(live,"old-code","monthly"),false);
  assert.equal(catalogCanSubmitPayment({...live,price_monthly:0},"growth","monthly"),false);
  assert.equal(catalogCanSubmitPayment({...live,is_custom:true},"growth","monthly"),false);
  assert.equal(catalogCanSubmitPayment({...live,is_active:false},"growth","monthly"),false);
  assert.equal(samePayablePlan(live,{...live},"growth","monthly"),true);
  assert.equal(samePayablePlan(live,{...live,price_monthly:110},"growth","monthly"),false);
  assert.equal(samePayablePlan(live,{...live,max_customers:110},"growth","monthly"),false);
  assert.equal(samePayablePlan(live,{...live,id:"other"},"growth","monthly"),false);
});

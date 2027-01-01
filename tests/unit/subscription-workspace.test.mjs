import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const page=readFileSync(new URL("../../src/features/subscription/pages/PublicSubscriptionPage.jsx",import.meta.url),"utf8");
const css=readFileSync(new URL("../../src/features/subscription/pages/subscription-workspace.css",import.meta.url),"utf8");
test("subscription uses one responsive payment row, keeps payment operations and safeguards",()=>{
 assert.equal((page.match(/function PaymentRow\(/g)||[]).length,1);
 assert.ok(page.includes("visible.slice(0,preview?3:maxRows).map(payment=><PaymentRow"));
 assert.ok(page.includes("onUploadProof(payment)")&&page.includes("onEditPending(payment)")&&page.includes("onDeletePending(payment)"));
 assert.ok(page.includes("window.confirm(")&&page.includes("updatePendingPayment(editingPayment.id"));
 assert.ok(page.includes('catalogCanChoose(plan, cycle, catalogStatus !== "live")'));
 assert.ok(page.includes('data-locked={tier==="free"}'));
 assert.ok(page.includes("location.state?.lockedFeature?\"plans\":\"overview\""));
 assert.ok(!page.includes('setMeta("robots", "index, follow")'));
});
test("subscription styling includes responsive, dark and reduced motion states",()=>{
 assert.ok(css.includes("max-width:767px")&&css.includes('html[data-theme="dark"]')&&css.includes("prefers-reduced-motion"));
 assert.ok(css.includes(".jv-sub-plan-grid")&&css.includes(".jv-capacity-ring"));
});

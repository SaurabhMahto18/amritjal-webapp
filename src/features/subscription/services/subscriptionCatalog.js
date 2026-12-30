// Only live and valid catalog rows may be represented as purchase offers.
function finiteNonnegative(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const result = Number(value);
  return Number.isFinite(result) && result >= 0 ? result : null;
}
export function catalogPrice(plan, cycle) {
  if (!["monthly", "yearly"].includes(cycle)) return null;
  return finiteNonnegative(cycle === "yearly" ? plan?.price_yearly : plan?.price_monthly);
}
export function catalogCapacity(plan) {
  const n = finiteNonnegative(plan?.max_customers);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
export function catalogCanChoose(plan, cycle, reference = false) {
  if (plan?.is_custom === true) return true; // Contact sales, no checkout.
  return !reference && plan?.is_active === true &&
    typeof plan.id === "string" && plan.id.trim().length > 0 &&
    catalogPrice(plan, cycle) !== null && catalogCapacity(plan) !== null;
}
export function resolveSubscriptionCatalog(rows, fallback) {
  if (!Array.isArray(rows)) throw new Error("Invalid catalog response");
  const active = rows.filter((row) => row?.is_active === true);
  const codes = new Set();
  for (const plan of active) {
    if (typeof plan.code !== "string" || !plan.code.trim() ||
        typeof plan.name !== "string" || !plan.name.trim() ||
        typeof plan.id !== "string" || !plan.id.trim() || codes.has(plan.code.trim())) {
      throw new Error("Invalid catalog entry");
    }
    codes.add(plan.code.trim());
  }
  return active.length ? { status:"live", plans:active } : { status:"reference", plans:fallback };
}
export function catalogOffers(plans, url) {
  return plans.flatMap((plan) => ["monthly", "yearly"].flatMap((cycle) => {
    if (plan.is_custom || !catalogCanChoose(plan, cycle)) return [];
    return [{
      "@type": "Offer",
      name: `${plan.name} ${cycle === "monthly" ? "Monthly" : "Yearly"}`,
      price: catalogPrice(plan, cycle),
      priceCurrency: "INR",
      url,
    }];
  }));
}

// A manual transfer requires an actual payable server plan. Zero-cost plans
// must not generate a bank/UPI transfer or UTR request.
export function catalogCanSubmitPayment(plan, code, cycle) {
  return typeof code === "string" && code.length > 0 && plan?.code === code &&
    plan.is_custom !== true && catalogCanChoose(plan, cycle) && catalogPrice(plan, cycle) > 0;
}
export function samePayablePlan(previous, current, code, cycle) {
  return catalogCanSubmitPayment(previous, code, cycle) && catalogCanSubmitPayment(current, code, cycle) &&
    previous.id === current.id && catalogPrice(previous, cycle) === catalogPrice(current, cycle) &&
    catalogCapacity(previous) === catalogCapacity(current);
}

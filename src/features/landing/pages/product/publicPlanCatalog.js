// Keep this transparent reference catalog exactly aligned with
// PublicSubscriptionPage.jsx's FALLBACK_PLANS. The drift test enforces equality.
// Prices are never considered live unless the existing active catalog reader
// returns them; no plan-specific entitlement is inferred here.
export const APP_REFERENCE_PLANS = Object.freeze([
  { code: "free_start", name: "Free Start", description: "Everything you need to get started.", max_customers: 25, price_monthly: 0, price_yearly: 0 },
  { code: "growth_starter", name: "Growth Starter", description: "For growing businesses getting organised.", max_customers: 50, price_monthly: 59, price_yearly: 590 },
  { code: "growth", name: "Growth", description: "More room for your expanding business.", max_customers: 100, price_monthly: 109, price_yearly: 1090 },
  { code: "growth_pro", name: "Growth Pro", description: "For established businesses with higher volume.", max_customers: 250, price_monthly: 349, price_yearly: 3490 },
  { code: "growth_business", name: "Growth Business", description: "For large and growing operations.", max_customers: 500, price_monthly: 699, price_yearly: 6990 },
  { code: "scale", name: "Scale", description: "A tailored plan for high-volume operations.", max_customers: null, is_custom: true, price_monthly: null, price_yearly: null },
].map(Object.freeze));

function nonnegativePrice(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

function positiveCapacity(value) {
  const count = nonnegativePrice(value);
  return Number.isSafeInteger(count) && count > 0 ? count : null;
}

function normalizeRows(rows, reference) {
  if (!Array.isArray(rows)) throw new Error("Unexpected plan catalog response");
  const active = reference ? rows : rows.filter((row) => row?.is_active === true);
  const codes = new Set();
  return active.map((row) => {
    const code = typeof row.code === "string" ? row.code.trim() : "";
    const name = typeof row.name === "string" ? row.name.trim() : "";
    if (!code || !name || codes.has(code)) throw new Error("Invalid plan catalog entry");
    codes.add(code);
    return {
      id: code,
      name,
      description: typeof row.description === "string" ? row.description : "",
      customers: positiveCapacity(row.max_customers),
      monthly: nonnegativePrice(row.price_monthly),
      yearly: nonnegativePrice(row.price_yearly),
      isCustom: row.is_custom === true,
      popular: code === "growth",
      reference,
    };
  });
}

export function referencePlanCatalog() {
  return { status: "reference", plans: normalizeRows(APP_REFERENCE_PLANS, true) };
}

export function resolvePublicPlanCatalog(rows) {
  const plans = normalizeRows(rows, false);
  return plans.length ? { status: "live", plans } : referencePlanCatalog();
}

import { supabase } from "../../../lib/supabase/client";

const MONEY_IN_TOKENS = new Set([
  "in",
  "cr",
  "credit",
  "money_in",
  "money-in",
  "income",
  "deposit",
  "received",
  "payment_received",
  "collection",
  "sale",
  "topup",
  "top_up",
  "refund",
  "add",
]);

const MONEY_OUT_TOKENS = new Set([
  "out",
  "dr",
  "debit",
  "money_out",
  "money-out",
  "expense",
  "withdrawal",
  "withdraw",
  "paid",
  "payout",
  "purchase",
  "deduct",
  "charge",
]);

function resolveDirection(item, signedAmount) {
  // 1. Check dedicated credit / debit columns if present
  const creditCol = Number(item.credit ?? item.credit_amount ?? 0);
  const debitCol = Number(item.debit ?? item.debit_amount ?? 0);

  if (creditCol > 0 && debitCol === 0) return "in";
  if (debitCol > 0 && creditCol === 0) return "out";

  // 2. Check explicit type / direction / category fields
  const rawType = String(
    item.transaction_type ??
      item.type ??
      item.direction ??
      item.entry_type ??
      item.transaction_key ??
      ""
  )
    .trim()
    .toLowerCase();

  if (rawType) {
    // Exact token match first
    if (MONEY_IN_TOKENS.has(rawType)) return "in";
    if (MONEY_OUT_TOKENS.has(rawType)) return "out";

    // Word-boundary / underscore split match (avoids matching "in" inside "maintenance")
    const parts = rawType.split(/[\s_\-:]+/);
    if (parts.some((part) => MONEY_OUT_TOKENS.has(part))) return "out";
    if (parts.some((part) => MONEY_IN_TOKENS.has(part))) return "in";
  }

  // 3. Fallback to amount sign (+ = credit/in, - = debit/out)
  if (signedAmount < 0) return "out";
  if (signedAmount > 0) return "in";

  return "unknown";
}

export async function getWalletTransactions() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please login again.");

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  if (businessError) throw businessError;

  const { data, error } = await supabase
    .from("wallet_transactions")
    .select("*")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((item) => {
    const rawAmount = Number(
      item.amount ??
        item.transaction_amount ??
        item.total_amount ??
        item.credit_amount ??
        item.credit ??
        item.debit_amount ??
        item.debit ??
        0
    );

    const direction = resolveDirection(item, rawAmount);
    const amount = Math.abs(Number.isFinite(rawAmount) ? rawAmount : 0);

    const date =
      item.transaction_date ??
      item.date ??
      item.created_at ??
      null;

    return {
      id: item.id,
      amount,
      date,
      type: direction,
      title:
        item.title ??
        item.transaction_name ??
        item.customer_name ??
        (direction === "in"
          ? "Money Received"
          : direction === "out"
          ? "Money Paid"
          : "Wallet Transaction"),
      description:
        item.description ??
        item.note ??
        item.notes ??
        item.remarks ??
        item.reference ??
        "",
      key:
        item.transaction_key ??
        item.reference ??
        item.title ??
        item.id,
      raw: item,
    };
  });
}

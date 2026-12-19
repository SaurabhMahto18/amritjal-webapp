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
  const creditCol = Number(item.credit ?? item.credit_amount ?? 0);
  const debitCol = Number(item.debit ?? item.debit_amount ?? 0);

  if (creditCol > 0 && debitCol === 0) return "in";
  if (debitCol > 0 && creditCol === 0) return "out";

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
    if (MONEY_IN_TOKENS.has(rawType)) return "in";
    if (MONEY_OUT_TOKENS.has(rawType)) return "out";

    const parts = rawType.split(/[\s_\-:]+/);
    if (parts.some((part) => MONEY_OUT_TOKENS.has(part))) return "out";
    if (parts.some((part) => MONEY_IN_TOKENS.has(part))) return "in";
  }

  if (signedAmount < 0) return "out";
  if (signedAmount > 0) return "in";

  return "unknown";
}

async function getAuthenticatedBusiness() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please login again.");

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", user.id)
    .single();

  if (businessError) throw businessError;

  return { user, business };
}

function mapWalletTransaction(item) {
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
  const date = item.transaction_date ?? item.date ?? item.created_at ?? null;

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
    key: item.transaction_key ?? item.reference ?? item.title ?? item.id,
    raw: item,
  };
}

export async function getWalletTransactions() {
  const { business } = await getAuthenticatedBusiness();

  const { data, error } = await supabase
    .from("wallet_transactions")
    .select("*")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map(mapWalletTransaction);
}

export async function getWalletSummary() {
  const { business } = await getAuthenticatedBusiness();

  const { data, error } = await supabase
    .from("wallet_transactions")
    .select("*")
    .eq("business_id", business.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const transactions = (data || []).map(mapWalletTransaction);

  const totals = transactions.reduce(
    (acc, tx) => {
      if (tx.type === "in") acc.totalIn += tx.amount;
      else if (tx.type === "out") acc.totalOut += tx.amount;
      return acc;
    },
    { totalIn: 0, totalOut: 0 }
  );

  const computedBalance = totals.totalIn - totals.totalOut;
  const explicitBalance =
    business?.wallet_balance ?? business?.walletBalance ?? business?.balance ?? null;

  const hasExplicitBalance =
    explicitBalance !== null &&
    explicitBalance !== undefined &&
    Number.isFinite(Number(explicitBalance));

  return {
    businessId: business.id,
    balance: hasExplicitBalance ? Number(explicitBalance) : computedBalance,
    computedBalance,
    isLinked: hasExplicitBalance,
    totalIn: totals.totalIn,
    totalOut: totals.totalOut,
    transactionCount: transactions.length,
    transactions,
  };
}

export async function getWalletBalance() {
  const summary = await getWalletSummary();
  return summary.balance;
}

export async function getSecurityDepositSummary({ includeArchived = false } = {}) {
  const { business } = await getAuthenticatedBusiness();

  let query = supabase
    .from("customers")
    .select("id, security_deposit, archived_at")
    .eq("business_id", business.id);

  if (!includeArchived) {
    query = query.is("archived_at", null);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = data || [];
  let totalDeposit = 0;
  let depositedCustomers = 0;

  for (const row of rows) {
    const amount = Number(row.security_deposit ?? 0);
    if (Number.isFinite(amount) && amount > 0) {
      totalDeposit += amount;
      depositedCustomers += 1;
    }
  }

  return {
    businessId: business.id,
    totalDeposit,
    customerCount: rows.length,
    depositedCustomers,
  };
}
import { supabase } from "../../../lib/supabase/client.js";
import { readCompletePages } from "../../deliveries/services/readCompletePages.js";

/* =========================================
   DATABASE COLUMNS
========================================= */

const CUSTOMER_COLUMNS = `
  id, business_id, name, phone, group_id,
  opening_balance, security_deposit, status, archived
`;

const DELIVERY_COLUMNS = "*";

const PAYMENT_COLUMNS = `
  id, customer_id, payment_date,
  amount, method, purpose, created_at
`;

const PRODUCT_COLUMNS = `
  id, name, sku, description, unit, jar_size_l,
  sale_price, cost_price, is_returnable_jar, status
`;

const EXPENSE_COLUMNS = `
  id, description, category, amount, expense_date,
  payment_method, notes, created_at
`;

const INVOICE_COLUMNS = "*";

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

const numberValue = (value) => {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
};

const roundMoney = (value) => Number(numberValue(value).toFixed(2));

const getBusinessDate = (timeZone = "Asia/Kolkata") => {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map(({ type, value }) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day}`;
  } catch {
    const now = new Date();

    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, "0"),
      String(now.getDate()).padStart(2, "0"),
    ].join("-");
  }
};

const throwQueryError = (section, error) => {
  if (!error) return;

  throw new Error(
    `Dashboard ${section}: ${error.message || "Unknown database error"}`
  );
};

/* =========================================
   WALLET & SECURITY DEPOSIT HELPERS
========================================= */

function resolveWalletDirection(item, signedAmount) {
  const creditCol = numberValue(item.credit ?? item.credit_amount);
  const debitCol = numberValue(item.debit ?? item.debit_amount);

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

async function getWalletSummarySafe(businessId) {
  const { data, error } = await supabase
    .from("wallet_transactions")
    .select("*")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Unable to load wallet transactions:", error.message);
    return {
      balance: null,
      totalIn: 0,
      totalOut: 0,
      transactionCount: 0,
      isLinked: false,
    };
  }

  const rows = data || [];
  let totalIn = 0;
  let totalOut = 0;

  for (const item of rows) {
    const rawAmount = numberValue(
      item.amount ??
        item.transaction_amount ??
        item.total_amount ??
        item.credit_amount ??
        item.credit ??
        item.debit_amount ??
        item.debit
    );
    const direction = resolveWalletDirection(item, rawAmount);
    const absAmount = Math.abs(rawAmount);

    if (direction === "in") totalIn += absAmount;
    else if (direction === "out") totalOut += absAmount;
  }

  return {
    balance: roundMoney(totalIn - totalOut),
    totalIn: roundMoney(totalIn),
    totalOut: roundMoney(totalOut),
    transactionCount: rows.length,
    isLinked: true,
  };
}

function buildSecurityDepositSummary(customers) {
  const activeRows = customers.filter(
    (customer) => customer.archived !== true && !customer.archived_at
  );

  let totalDeposit = 0;
  let depositedCustomers = 0;

  for (const customer of activeRows) {
    const deposit = numberValue(customer.security_deposit);
    if (deposit > 0) {
      totalDeposit += deposit;
      depositedCustomers += 1;
    }
  }

  return {
    totalDeposit: roundMoney(totalDeposit),
    depositedCustomers,
    customerCount: activeRows.length,
  };
}

/* =========================================
   FINANCE TREND
========================================= */

function getMonthKey(date) {
  if (!date || typeof date !== "string") return null;

  const match = date.slice(0, 7).match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;

  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;

  return `${match[1]}-${match[2]}`;
}

function getYearKey(date) {
  if (!date || typeof date !== "string") return null;

  const match = date.slice(0, 4).match(/^\d{4}$/);
  return match ? match[0] : null;
}

function getLastMonths(count = 12) {
  const now = new Date();

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - count + index + 1,
      1
    );

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    return {
      key: `${year}-${month}`,
      label: new Intl.DateTimeFormat("en-IN", {
        month: "short",
        year: "2-digit",
      }).format(date),
    };
  });
}

function getLastYears(count = 5) {
  const currentYear = new Date().getFullYear();

  return Array.from({ length: count }, (_, index) => {
    const year = currentYear - count + index + 1;

    return {
      key: String(year),
      label: String(year),
    };
  });
}

function buildFinanceTrend(deliveries, payments, expenses) {
  const createBuckets = (periods) =>
    new Map(
      periods.map((period) => [
        period.key,
        {
          key: period.key,
          label: period.label,
          earning: 0,
          payment: 0,
          expense: 0,
          netCollection: 0,
        },
      ])
    );

  const monthly = createBuckets(getLastMonths(12));
  const yearly = createBuckets(getLastYears(5));

  const addValue = (date, field, amount) => {
    const monthKey = getMonthKey(date);
    const yearKey = getYearKey(date);
    const value = numberValue(amount);

    if (monthKey && monthly.has(monthKey)) {
      monthly.get(monthKey)[field] += value;
    }

    if (yearKey && yearly.has(yearKey)) {
      yearly.get(yearKey)[field] += value;
    }
  };

  deliveries.forEach((item) => addValue(item.delivery_date, "earning", item.amount));
  payments.forEach((item) => addValue(item.payment_date, "payment", item.amount));
  expenses.forEach((item) => addValue(item.expense_date, "expense", item.amount));

  const finalize = (buckets) =>
    Array.from(buckets.values()).map((item) => ({
      ...item,
      netCollection: item.payment - item.expense,
    }));

  return {
    monthly: finalize(monthly),
    yearly: finalize(yearly),
  };
}

/* =========================================
   EXPENSE CATEGORY SUMMARY
========================================= */

function buildExpenseCategorySummary(expenses) {
  const categories = new Map();

  expenses.forEach((expense) => {
    const category = expense.category?.trim() || "Uncategorized";
    const current = categories.get(category) || {
      category,
      totalAmount: 0,
      transactionCount: 0,
    };

    current.totalAmount += numberValue(expense.amount);
    current.transactionCount += 1;

    categories.set(category, current);
  });

  return Array.from(categories.values())
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .map((item) => ({
      ...item,
      totalAmount: roundMoney(item.totalAmount),
    }));
}

/* =========================================
   TOP SELLING PRODUCTS
========================================= */

function buildTopSellingProducts(deliveryItems, products) {
  const productMap = new Map(products.map((product) => [product.id, product]));
  const sales = new Map();

  deliveryItems.forEach((item) => {
    const product = productMap.get(item.product_id);
    if (!product) return;

    const delivered = numberValue(item.quantity_delivered);
    const returned = numberValue(item.quantity_returned);
    const netQuantity = Math.max(0, delivered - returned);
    const unitPrice = numberValue(item.unit_price);

    const current = sales.get(item.product_id) || {
      productId: item.product_id,
      productName: product.name,
      sku: product.sku || "",
      unit: product.unit || "",
      quantityDelivered: 0,
      quantityReturned: 0,
      netQuantity: 0,
      grossSales: 0,
      returnedValue: 0,
      netSales: 0,
      deliveryCount: 0,
    };

    current.quantityDelivered += delivered;
    current.quantityReturned += returned;
    current.netQuantity += netQuantity;
    current.grossSales += numberValue(item.line_total);
    current.returnedValue += returned * unitPrice;
    current.netSales += netQuantity * unitPrice;
    current.deliveryCount += 1;

    sales.set(item.product_id, current);
  });

  return Array.from(sales.values())
    .sort((a, b) => b.netSales - a.netSales)
    .slice(0, 10)
    .map((item) => ({
      ...item,
      quantityDelivered: Number(item.quantityDelivered.toFixed(3)),
      quantityReturned: Number(item.quantityReturned.toFixed(3)),
      netQuantity: Number(item.netQuantity.toFixed(3)),
      grossSales: roundMoney(item.grossSales),
      returnedValue: roundMoney(item.returnedValue),
      netSales: roundMoney(item.netSales),
    }));
}

/* =========================================
   EVENTS
========================================= */

function getEventDate(event) {
  return (
    event.event_date ||
    event.start_date ||
    event.starts_at ||
    event.event_at ||
    event.date ||
    null
  );
}

function getEventTitle(event) {
  return (
    event.title ||
    event.name ||
    event.event_name ||
    event.event_title ||
    "Business event"
  );
}

function getEventStartTime(event) {
  return event.start_time || event.starts_at || event.event_time || null;
}

function getEventEndTime(event) {
  return event.end_time || event.ends_at || null;
}

function buildTodayEvents(events, today) {
  return events
    .filter((event) => {
      const date = getEventDate(event);
      return date && String(date).slice(0, 10) === today;
    })
    .map((event) => ({
      id: event.id,
      title: getEventTitle(event),
      date: getEventDate(event),
      startTime: getEventStartTime(event),
      endTime: getEventEndTime(event),
      location: event.location || event.venue || "",
      description: event.description || event.notes || "",
      status: event.status || "",
      eventType: event.event_type || event.type || "",
    }))
    .sort((a, b) => {
      const timeA = a.startTime ? new Date(a.startTime).getTime() : 0;
      const timeB = b.startTime ? new Date(b.startTime).getTime() : 0;
      return timeA - timeB;
    });
}

/* =========================================
   BUSINESS HELPERS
========================================= */

async function getCurrentBusiness() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Authentication failed: ${authError.message}`);
  }

  if (!user) {
    throw new Error("Please sign in to view the dashboard.");
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .select("id, name, currency_code, timezone")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load business: ${error.message}`);
  }

  if (!business) {
    throw new Error("No business is linked to this account.");
  }

  return business;
}

async function fetchBusinessRows(
  businessId,
  tableName,
  columns = "*",
  options = {}
) {
  const makeQuery = (opts={}) => {let query=supabase.from(tableName).select(columns,opts).eq("business_id",businessId);if(options.paymentPurpose)query=query.eq("purpose",options.paymentPurpose);if(options.dateField&&options.date)query=query.eq(options.dateField,options.date);if(options.orderBy)query=query.order(options.orderBy,{ascending:options.ascending??false});return query.order("id",{ascending:true});};
  if(options.limit){const {data,error}=await makeQuery().limit(options.limit);throwQueryError(tableName,error);return data||[];}
  return readCompletePages(makeQuery,1000);
}

/* =========================================
   CURRENT SUBSCRIPTION / PLAN LIMITS
========================================= */

function isSubscriptionAccessValid(subscription) {
  if (!subscription) return false;

  const now = Date.now();
  const startsAt = subscription.starts_at
    ? new Date(subscription.starts_at).getTime()
    : NaN;
  const endsAt = subscription.ends_at
    ? new Date(subscription.ends_at).getTime()
    : null;
  const trialEndsAt = subscription.trial_ends_at
    ? new Date(subscription.trial_ends_at).getTime()
    : null;

  if (!Number.isFinite(startsAt) || startsAt > now) {
    return false;
  }

  if (subscription.status === "active") {
    return endsAt === null || endsAt > now;
  }

  if (subscription.status === "cancelled") {
    return endsAt !== null && endsAt > now;
  }

  if (subscription.status === "trialing") {
    const trialValid =
      trialEndsAt !== null
        ? trialEndsAt > now
        : endsAt !== null && endsAt > now;

    return trialValid && (endsAt === null || endsAt > now);
  }

  return false;
}

async function getBusinessSubscription(businessId) {
  const { data, error } = await supabase
    .from("business_subscriptions")
    .select(`
      id,
      status,
      active_customer_count,
      custom_customer_limit,
      full_access_override,
      access_expires_at,
      is_complimentary,
      starts_at,
      ends_at,
      trial_ends_at,
      billing_cycle,
      subscription_plans (
        id,
        code,
        name,
        description,
        max_customers,
        is_custom
      )
    `)
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) {
    console.warn("Unable to load business subscription:", error.message);

    return {
      exists: false,
      accessValid: false,
      activeCount: 0,
      limit: null,
      remaining: null,
      unlimited: false,
      status: "unavailable",
      planName: "Subscription unavailable",
      isComplimentary: false,
      overrideActive: false,
      plan: null,
    };
  }

  if (!data) {
    return {
      exists: false,
      accessValid: false,
      activeCount: 0,
      limit: null,
      remaining: null,
      unlimited: false,
      status: "missing",
      planName: "No subscription",
      isComplimentary: false,
      overrideActive: false,
      plan: null,
    };
  }

  const accessValid = isSubscriptionAccessValid(data);
  const overrideActive =
    Boolean(data.full_access_override) &&
    (!data.access_expires_at ||
      new Date(data.access_expires_at).getTime() > Date.now());

  const rawPlan = Array.isArray(data.subscription_plans)
    ? data.subscription_plans[0]
    : data.subscription_plans;

  const effectiveLimit =
    data.custom_customer_limit ?? rawPlan?.max_customers ?? null;

  const activeCount = Math.max(0, Number(data.active_customer_count || 0));
  const unlimited = overrideActive && accessValid;
  const numericLimit = effectiveLimit == null ? null : Number(effectiveLimit);

  return {
    exists: true,
    accessValid,
    activeCount,
    limit: numericLimit,
    remaining:
      unlimited || numericLimit === null
        ? null
        : Math.max(numericLimit - activeCount, 0),
    unlimited,
    status: data.status || "unknown",
    planName: rawPlan?.name || "Current plan",
    isComplimentary: Boolean(data.is_complimentary),
    overrideActive,
    billingCycle: data.billing_cycle || null,
    startsAt: data.starts_at || null,
    endsAt: data.ends_at || null,
    trialEndsAt: data.trial_ends_at || null,
    accessExpiresAt: data.access_expires_at || null,
    plan: rawPlan
      ? {
          id: rawPlan.id,
          code: rawPlan.code,
          name: rawPlan.name,
          description: rawPlan.description,
          maxCustomers:
            rawPlan.max_customers == null
              ? null
              : Number(rawPlan.max_customers),
          isCustom: Boolean(rawPlan.is_custom),
        }
      : null,
  };
}

/* =========================================
   MAIN DASHBOARD SUMMARY
========================================= */

async function getMobileHomeSummary(){
  const business=await getCurrentBusiness(),businessId=business.id,today=getBusinessDate(business.timezone||"Asia/Kolkata");
  const [customers,payments,subscription]=await Promise.all([
    fetchBusinessRows(businessId,"customers","id,status,archived"),
    fetchBusinessRows(businessId,"payments","id,customer_id,amount,purpose,payment_date",{paymentPurpose:"customer_payment",dateField:"payment_date",date:today}),
    getBusinessSubscription(businessId),
  ]);
  const customerPayments=payments.filter(p=>p.purpose==="customer_payment"&&p.customer_id&&p.payment_date===today);
  return {scope:"home",business:{id:business.id,name:business.name,currencyCode:business.currency_code||"INR",timezone:business.timezone||"Asia/Kolkata"},today,subscription,activeCustomers:customers.filter(c=>c.status==="active"&&c.archived!==true).length,totalCustomers:customers.length,todayCollection:roundMoney(customerPayments.reduce((n,p)=>n+numberValue(p.amount),0)),todayPaymentCount:customerPayments.length};
}

async function getDashboardSummary(options={}) {
  if(options.mode==="home")return getMobileHomeSummary();
  const business = await getCurrentBusiness();
  const businessId = business.id;

  const subscriptionPromise = getBusinessSubscription(businessId);
  const walletPromise = getWalletSummarySafe(businessId);
  const today = getBusinessDate(business.timezone || "Asia/Kolkata");

  const [
    customers,
    deliveries,
    payments,
    products,
    expenses,
    invoices,
    deliveryItems,
    events,
    subscription,
    walletSummary,
  ] = await Promise.all([
    fetchBusinessRows(businessId, "customers", CUSTOMER_COLUMNS, {
      orderBy: "name",
      ascending: true,
    }),
    fetchBusinessRows(businessId, "deliveries", DELIVERY_COLUMNS, {
      orderBy: "delivery_date",
      ascending: false,
    }),
    fetchBusinessRows(businessId, "payments", PAYMENT_COLUMNS, {
      paymentPurpose: "customer_payment",
      orderBy: "payment_date",
      ascending: false,
    }),
    fetchBusinessRows(businessId, "products", PRODUCT_COLUMNS, {
      orderBy: "name",
      ascending: true,
    }),
    fetchBusinessRows(businessId, "expenses", EXPENSE_COLUMNS, {
      orderBy: "expense_date",
      ascending: false,
    }),
    fetchBusinessRows(businessId, "invoices", INVOICE_COLUMNS, {
      orderBy: "invoice_date",
      ascending: false,
    }),
    fetchBusinessRows(
      businessId,
      "delivery_items",
      `
        id, delivery_id, product_id,
        quantity_delivered, quantity_returned,
        unit_price, line_total
      `
    ),
    fetchBusinessRows(businessId, "business_events", "*"),
    subscriptionPromise,
    walletPromise,
  ]);

  const customerMap = new Map(
    customers.map((customer) => [customer.id, customer])
  );

  const activeCustomers = customers.filter(
    (customer) => customer.status === "active" && customer.archived !== true
  );

  const securityDepositSummary = buildSecurityDepositSummary(customers);

  const customerPayments = payments.filter(
    (payment) => payment.purpose === "customer_payment" && payment.customer_id
  );

  const todaysDeliveries = deliveries.filter(
    (delivery) => delivery.delivery_date === today
  );
  const todaysPayments = customerPayments.filter(
    (payment) => payment.payment_date === today
  );
  const todaysExpenses = expenses.filter(
    (expense) => expense.expense_date === today
  );

  const todayDeliveryCount = todaysDeliveries.length;
  const todayJarCount = todaysDeliveries.reduce(
    (total, delivery) => total + numberValue(delivery.jar_quantity),
    0
  );
  const todayReturnedJarCount = todaysDeliveries.reduce((total, delivery) => total + numberValue(delivery.jars_received), 0);
  const todayDeliveryValue = todaysDeliveries.reduce(
    (total, delivery) => total + numberValue(delivery.amount),
    0
  );
  const todayCollection = todaysPayments.reduce(
    (total, payment) => total + numberValue(payment.amount),
    0
  );
  const todayExpenses = todaysExpenses.reduce(
    (total, expense) => total + numberValue(expense.amount),
    0
  );

  const openingBalance = customers.reduce(
    (total, customer) => total + numberValue(customer.opening_balance),
    0
  );
  const totalDeliveryValue = deliveries.reduce(
    (total, delivery) => total + numberValue(delivery.amount),
    0
  );
  const totalPaymentsReceived = customerPayments.reduce(
    (total, payment) => total + numberValue(payment.amount),
    0
  );
  const outstandingBalance =
    openingBalance + totalDeliveryValue - totalPaymentsReceived;

  const totalExpenses = expenses.reduce(
    (total, expense) => total + numberValue(expense.amount),
    0
  );

  const financeTrend = buildFinanceTrend(
    deliveries,
    customerPayments,
    expenses
  );
  const expensesByCategory = buildExpenseCategorySummary(expenses);
  const topSellingProducts = buildTopSellingProducts(deliveryItems, products);
  const todayEvents = buildTodayEvents(events, today);

  const recentDeliveries = todaysDeliveries
    .slice()
    .sort(
      (a, b) =>
        new Date(b.created_at || b.delivery_date).getTime() -
        new Date(a.created_at || a.delivery_date).getTime()
    )
    .slice(0, 5)
    .map((delivery) => ({
      id: delivery.id,
      customerId: delivery.customer_id,
      customerName:
        customerMap.get(delivery.customer_id)?.name || "Unknown customer",
      quantity: numberValue(delivery.jar_quantity),
      returnedQuantity: numberValue(delivery.jars_received),
      amount: numberValue(delivery.amount),
      date: delivery.delivery_date,
      deliveryDate: delivery.delivery_date,
      notes: delivery.notes || "",
    }));

  const recentPayments = todaysPayments
    .slice()
    .sort(
      (a, b) =>
        new Date(b.created_at || b.payment_date).getTime() -
        new Date(a.created_at || a.payment_date).getTime()
    )
    .slice(0, 5)
    .map((payment) => ({
      id: payment.id,
      customerId: payment.customer_id,
      customerName:
        customerMap.get(payment.customer_id)?.name || "Unknown customer",
      amount: numberValue(payment.amount),
      method: payment.method || "other",
      date: payment.payment_date,
      paymentDate: payment.payment_date,
    }));

  const recentExpenses = expenses.slice(0, 5).map((expense) => ({
    id: expense.id,
    description: expense.description || "",
    category: expense.category || "",
    amount: numberValue(expense.amount),
    date: expense.expense_date,
    expenseDate: expense.expense_date,
    paymentMethod: expense.payment_method || "",
    notes: expense.notes || "",
  }));

  const validInvoices = invoices.filter(
    (invoice) => !["void", "draft"].includes(invoice.status)
  );

  const totalInvoiceValue = validInvoices.reduce(
    (total, invoice) => total + numberValue(invoice.total_amount),
    0
  );
  const totalInvoicePaid = validInvoices.reduce(
    (total, invoice) => total + numberValue(invoice.amount_paid),
    0
  );
  const invoiceOutstanding = validInvoices.reduce(
    (total, invoice) =>
      total +
      Math.max(
        0,
        numberValue(invoice.total_amount) - numberValue(invoice.amount_paid)
      ),
    0
  );

  const invoiceSummary = {
    totalInvoices: validInvoices.length,
    totalAmount: roundMoney(totalInvoiceValue),
    totalPaid: roundMoney(totalInvoicePaid),
    outstanding: roundMoney(invoiceOutstanding),
  };

  const productSummary = products.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    description: product.description,
    unit: product.unit,
    jarSizeLitres: numberValue(product.jar_size_l),
    salePrice: numberValue(product.sale_price),
    costPrice: numberValue(product.cost_price),
    isReturnableJar: product.is_returnable_jar,
    status: product.status,
    stockQuantity: null,
  }));

  const recentInvoices = invoices.slice(0, 5).map((invoice) => ({
    id: invoice.id,
    customerId: invoice.customer_id,
    customerName:
      customerMap.get(invoice.customer_id)?.name || "Unknown customer",
    invoiceNumber: invoice.invoice_number,
    invoiceDate: invoice.invoice_date,
    date: invoice.invoice_date,
    dueDate: invoice.due_date,
    totalAmount: numberValue(invoice.total_amount),
    amountPaid: numberValue(invoice.amount_paid),
    outstandingAmount: Math.max(
      0,
      numberValue(invoice.total_amount) - numberValue(invoice.amount_paid)
    ),
    status: invoice.status,
  }));

  return {
    business: {
      id: business.id,
      name: business.name,
      currencyCode: business.currency_code || "INR",
      timezone: business.timezone || "Asia/Kolkata",
    },

    today,

    subscription: subscription
      ? {
          ...subscription,
          activeCustomerCount: subscription.activeCount,
          customerLimit: subscription.limit,
          customerUsagePercent:
            subscription.unlimited || subscription.limit == null
              ? null
              : subscription.limit > 0
                ? Math.min(
                    100,
                    (subscription.activeCount / subscription.limit) * 100
                  )
                : null,
        }
      : null,

    /* Wallet & Security Deposit */

    walletBalance: walletSummary.balance,
    walletLinked: walletSummary.isLinked,
    walletSummary,

    securityDepositTotal: securityDepositSummary.totalDeposit,
    securityDepositCount: securityDepositSummary.depositedCustomers,
    securityDepositSummary,

    /* Today */

    todayCollection,
    todayPaymentCount: todaysPayments.length,
    todayExpenses,
    todayExpenseCount: todaysExpenses.length,

    activeCustomers: activeCustomers.length,
    totalCustomers: customers.length,

    todayDeliveryCount,
    todayJarCount,
    todayReturnedJarCount,
    todayDeliveryValue,

    outstandingBalance,

    todayEvents,
    eventsToday: todayEvents,
    todayEventCount: todayEvents.length,

    recentDeliveries,
    recentPayments,

    allDeliveries: deliveries,
    allDeliveryItems: deliveryItems,
    customerGroups: customers.map(({id,group_id})=>({id,group_id})),
    allEvents: events.map(event=>({id:event.id,date:getEventDate(event),status:event.status})),
    allInvoices: invoices,
    allExpenses: expenses,
    allPayments: customerPayments,

    /* Finance */

    totalDeliveryValue,
    totalPaymentsReceived,
    openingBalance,
    totalExpenses,

    financeTrend,
    expensesByCategory,
    topSellingProducts,

    totalInvoiceValue,
    totalInvoicePaid,
    invoiceOutstanding,
    invoiceSummary,

    /* Account */

    productCount: products.length,
    products: productSummary,

    /* Recent records */

    recentExpenses,
    invoices: recentInvoices,
  };
}

async function getMobileGroups(){const business=await getCurrentBusiness();return fetchBusinessRows(business.id,"customer_groups","id,name",{orderBy:"name",ascending:true});}

const dashboardService = {
  getMobileGroups,
  getDashboardSummary,
};

export { getDashboardSummary };
export default dashboardService;
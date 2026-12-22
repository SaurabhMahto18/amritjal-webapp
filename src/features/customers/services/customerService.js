import { supabase } from "../../../lib/supabase/client";

const businessIdCache = new Map();

const BUSINESS_CACHE_TTL = 5 * 60 * 1000;

const normalizePhone = (phone) =>
  String(phone || "").replace(/\D/g, "").slice(-10);

const today = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

// ==========================================
// DATABASE MAPPING
// ==========================================

function fromDatabase(row) {
  if (!row) return null;

  return {
    id: row.id,
    businessId: row.business_id,
    code: row.code || row.customer_code || "",
    name: row.name || "",
    phone: row.phone || "",
    alternatePhone: row.alternate_phone || "",
    billingPhone: row.billing_phone || "",
    sameBillingPhone:
      !row.billing_phone || row.billing_phone === row.phone,
    email: row.email || "",
    address: row.address || "",
    area: row.area || "",
    village: row.village || "",
    district: row.district || "",
    state: row.state || "",
    postalCode: row.postal_code || "",
    landmark: row.landmark || "",
    customerGroupId: row.group_id || "",
    jarRate: Number(row.jar_rate ?? 0),
    openingBalance: Number(row.opening_balance ?? 0),
    securityDeposit: Number(row.security_deposit ?? 0),
    creditLimit: Number(row.credit_limit ?? 0),
    dueDays: Number(row.due_days ?? 0),
    shift: row.delivery_shift || "Morning",
    paymentReminder: row.payment_reminder || "Monthly",
    notes: row.notes || "",
    status: row.status || "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ==========================================
// CUSTOMER VALIDATION
// ==========================================

function validateCustomer(
  input,
  customers,
  excludeId = null,
  allowMissingPhone = false
) {
  const name = String(input?.name || "").trim();

  if (!name) {
    throw new Error("Customer name is required.");
  }

  const rawPhone = String(input?.phone ?? "").replace(/\D/g, "");

  if (!allowMissingPhone && !rawPhone) {
    throw new Error("Mobile number is required.");
  }

  if (rawPhone && rawPhone.length !== 10) {
    throw new Error(
      "Mobile number must contain exactly 10 digits."
    );
  }

  const phone = rawPhone || null;

  if (phone) {
    const duplicatePhone = customers.some(
      (customer) =>
        customer.id !== excludeId &&
        normalizePhone(customer.phone) === phone
    );

    if (duplicatePhone) {
      throw new Error(
        "This mobile number is already registered."
      );
    }
  }

  const rawAlternatePhone = String(input?.alternatePhone ?? "").replace(
    /\D/g,
    ""
  );

  if (rawAlternatePhone && rawAlternatePhone.length !== 10) {
    throw new Error(
      "Alternate mobile number must contain exactly 10 digits."
    );
  }

  const sameBillingPhone = input?.sameBillingPhone !== false;

  const rawBillingPhone = sameBillingPhone
    ? phone || ""
    : String(input?.billingPhone ?? "").replace(/\D/g, "");

  if (!allowMissingPhone && !sameBillingPhone && !rawBillingPhone) {
    throw new Error("Billing mobile number is required.");
  }

  if (rawBillingPhone && rawBillingPhone.length !== 10) {
    throw new Error(
      "Billing mobile number must contain exactly 10 digits."
    );
  }

  const email = String(input?.email || "").trim();

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Please enter a valid email address.");
  }

  const customerGroupId = String(
    input?.customerGroupId || ""
  ).trim();

  if (!customerGroupId) {
    throw new Error("Please select a customer group.");
  }

  const allowedShifts = [
    "Morning",
    "Afternoon",
    "Evening",
    "Night",
  ];

  const shift = String(input?.shift || "Morning").trim() || "Morning";

  if (!allowedShifts.includes(shift)) {
    throw new Error("Please select a valid delivery shift.");
  }

  const allowedReminders = [
    "Daily",
    "Weekly",
    "Monthly",
  ];

  const paymentReminder =
    String(input?.paymentReminder || "Monthly").trim() || "Monthly";

  if (!allowedReminders.includes(paymentReminder)) {
    throw new Error(
      "Please select a valid payment reminder."
    );
  }

  const jarRate = Number(input?.jarRate ?? 0);
  const openingBalance = Number(input?.openingBalance ?? 0);
  const securityDeposit = Number(input?.securityDeposit ?? 0);
  const creditLimit = Number(input?.creditLimit ?? 0);
  const dueDays = Number(input?.dueDays ?? 0);

  if (!Number.isFinite(jarRate) || jarRate < 0) {
    throw new Error(
      "Jar rate must be a valid non-negative number."
    );
  }

  if (!Number.isFinite(openingBalance)) {
    throw new Error(
      "Opening balance must be a valid number."
    );
  }

  if (
    !Number.isFinite(securityDeposit) ||
    securityDeposit < 0
  ) {
    throw new Error(
      "Security deposit must be a valid non-negative number."
    );
  }

  if (!Number.isFinite(creditLimit) || creditLimit < 0) {
    throw new Error(
      "Credit limit must be a valid non-negative number."
    );
  }

  if (!Number.isFinite(dueDays) || dueDays < 0) {
    throw new Error(
      "Due days must be a valid non-negative number."
    );
  }

  return {
    name,
    phone: phone || null,
    alternate_phone: rawAlternatePhone || null,
    billing_phone: rawBillingPhone || null,
    email: email || null,
    group_id: customerGroupId,
    address: String(input?.address || "").trim() || null,
    area: String(input?.area || "").trim() || null,
    village: String(input?.village || "").trim() || null,
    district: String(input?.district || "").trim() || null,
    state: String(input?.state || "").trim() || null,
    postal_code: String(input?.postalCode || "").trim() || null,
    landmark: String(input?.landmark || "").trim() || null,
    jar_rate: jarRate,
    opening_balance: openingBalance,
    security_deposit: securityDeposit,
    credit_limit: creditLimit,
    due_days: dueDays,
    delivery_shift: shift,
    payment_reminder: paymentReminder,
    notes: String(input?.notes || "").trim() || null,
  };
}

// ==========================================
// PRODUCT ASSIGNMENT VALIDATION
// ==========================================

function validateProductAssignment(unitPrice, defaultQuantity) {
  const price = Number(unitPrice);
  const quantity = Number(defaultQuantity);

  if (!Number.isFinite(price) || price < 0) {
    throw new Error(
      "Product rate must be a valid non-negative number."
    );
  }

  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error(
      "Default quantity must be a valid non-negative number."
    );
  }

  return {
    unit_price: price,
    default_quantity: quantity,
  };
}

// ==========================================
// BUSINESS HELPERS
// ==========================================

async function getCurrentBusinessId() {
  const {
    data: sessionData,
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  const user = sessionData.session?.user;

  if (!user) {
    businessIdCache.clear();
    throw new Error("Please log in to manage customers.");
  }

  const cached = businessIdCache.get(user.id);

  if (
    cached &&
    Date.now() - cached.cachedAt < BUSINESS_CACHE_TTL
  ) {
    return cached.businessId;
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!business?.id) {
    throw new Error(
      "No business is linked to this account. Please configure your business before managing customers."
    );
  }

  businessIdCache.set(user.id, {
    businessId: business.id,
    cachedAt: Date.now(),
  });

  return business.id;
}

// ==========================================
// SUBSCRIPTION ERROR HANDLING
// ==========================================

function getSubscriptionErrorMessage(error) {
  const message = String(error?.message || "");

  if (message.toLowerCase().includes("customer limit reached")) {
    return "Customer limit reached. Your current plan does not allow more active customers. Please upgrade your plan or contact support.";
  }

  if (
    message.toLowerCase().includes(
      "subscription has expired or is inactive"
    )
  ) {
    return "Your subscription is expired or inactive. Please renew your subscription or contact support.";
  }

  if (message.toLowerCase().includes("no subscription found")) {
    return "No active subscription was found for your business. Please contact support.";
  }

  if (
    message.toLowerCase().includes(
      "no customer limit is configured"
    )
  ) {
    return "Your plan's customer limit is not configured. Please contact support.";
  }

  return message || "Unable to complete customer operation.";
}

function throwCustomerServiceError(error) {
  const message = getSubscriptionErrorMessage(error);
  const normalizedError = new Error(message);

  normalizedError.code = error?.code;
  normalizedError.details = error?.details;
  normalizedError.hint = error?.hint;

  throw normalizedError;
}

function isSubscriptionBlockingError(error) {
  const message = String(error?.message || "").toLowerCase();

  return (
    message.includes("customer limit reached") ||
    message.includes("subscription has expired or is inactive") ||
    message.includes("no subscription found") ||
    message.includes("no customer limit is configured")
  );
}

// ==========================================
// SUBSCRIPTION ACCESS VALIDATION
// ==========================================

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

// ==========================================
// CUSTOMER GROUP VALIDATION
// ==========================================

async function validateCustomerGroup(businessId, groupId) {
  if (!groupId) {
    throw new Error("Customer group is required.");
  }

  const { data, error } = await supabase
    .from("customer_groups")
    .select("id")
    .eq("id", groupId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error(
      "Selected customer group does not belong to this business."
    );
  }

  return data.id;
}

// ==========================================
// CUSTOMER DATA HELPERS
// ==========================================

async function getAllRows() {
  const businessId = await getCurrentBusinessId();

  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("business_id", businessId)
    .order("name", {
      ascending: true,
    });

  if (error) throw error;

  const customerRows = data || [];

  const groupIds = [
    ...new Set(
      customerRows
        .map((customer) => customer.group_id)
        .filter(Boolean)
    ),
  ];

  let groupMap = new Map();

  if (groupIds.length > 0) {
    const { data: groups, error: groupError } = await supabase
      .from("customer_groups")
      .select("id, name")
      .eq("business_id", businessId)
      .in("id", groupIds);

    if (groupError) throw groupError;

    groupMap = new Map(
      (groups || []).map((group) => [
        group.id,
        group.name,
      ])
    );
  }

  return customerRows.map((row) => ({
    ...fromDatabase(row),
    groupId: row.group_id || "",
    groupName: groupMap.get(row.group_id) || "General",
  }));
}

// ==========================================
// CUSTOMER UPDATE EVENTS
// ==========================================

function notifyCustomersUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("amrit-jal-customers-updated")
    );
  }
}

function notifyProductAssignmentsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("amrit-jal-product-assignments-updated")
    );
  }
}

function notifyCustomerLeavesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("amrit-jal-customer-leaves-updated")
    );
  }
}

function notifyInvoicesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new Event("amrit-jal-invoices-updated")
    );
  }
}

// ==========================================
// CUSTOMER SERVICE
// ==========================================

export const customerService = {
  // ==========================================
  // SUBSCRIPTION USAGE
  // ==========================================

  async getSubscriptionUsage() {
    const businessId = await getCurrentBusinessId();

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
        subscription_plans (
          name,
          max_customers
        )
      `)
      .eq("business_id", businessId)
      .maybeSingle();

    if (error) throw error;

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
      };
    }

    const accessValid = isSubscriptionAccessValid(data);

    const overrideActive =
      Boolean(data.full_access_override) &&
      (
        !data.access_expires_at ||
        new Date(data.access_expires_at).getTime() > Date.now()
      );

    const plan = data.subscription_plans;

    const effectiveLimit =
      data.custom_customer_limit ??
      plan?.max_customers ??
      null;

    const unlimited = overrideActive && accessValid;

    const activeCount = Number(
      data.active_customer_count || 0
    );

    return {
      exists: true,
      accessValid,
      activeCount,
      limit: effectiveLimit,
      remaining: unlimited
        ? null
        : effectiveLimit === null
          ? null
          : Math.max(effectiveLimit - activeCount, 0),
      unlimited,
      status: data.status,
      planName: plan?.name || "Current plan",
      isComplimentary: Boolean(data.is_complimentary),
      overrideActive,
    };
  },

  // ==========================================
  // GET ALL CUSTOMERS
  // ==========================================

  async getAll() {
    return getAllRows();
  },

  // ==========================================
  // GET CUSTOMER BY ID
  // ==========================================

  async getById(id) {
    if (!id) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .eq("id", id)
      .eq("business_id", businessId)
      .maybeSingle();

    if (error) throw error;

    return fromDatabase(data);
  },

  // ==========================================
  // SYNC CUSTOMER INVOICES WITH PAYMENTS
  // ==========================================

  async syncCustomerInvoicesWithPayments(customerId, overrideTotalPaid = null) {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    let totalPaid = Number(overrideTotalPaid);

    if (overrideTotalPaid === null || !Number.isFinite(totalPaid)) {
      const { data: payments, error: payError } = await supabase
        .from("payments")
        .select("amount, status")
        .eq("business_id", businessId)
        .eq("customer_id", customerId);

      if (payError) throw payError;

      totalPaid = (payments || [])
        .filter((p) => String(p.status || "completed").toLowerCase() !== "void")
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    }

    const { data: invoices, error: invError } = await supabase
      .from("invoices")
      .select("id, total_amount, amount_paid, status, invoice_date, created_at")
      .eq("business_id", businessId)
      .eq("customer_id", customerId)
      .neq("status", "void")
      .order("invoice_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (invError) throw invError;

    let remaining = Math.max(0, totalPaid);
    const updatedInvoices = [];

    for (const inv of invoices || []) {
      const total = Number(inv.total_amount || 0);
      const settled = Math.min(total, remaining);
      remaining = Math.max(0, remaining - settled);

      const nextStatus =
        total > 0 && settled >= total
          ? "paid"
          : settled > 0
            ? "partial"
            : "unpaid";

      const prevPaid = Number(inv.amount_paid || 0);
      const prevStatus = String(inv.status || "").toLowerCase();

      if (settled !== prevPaid || nextStatus !== prevStatus) {
        const { data: updated, error: updateError } = await supabase
          .from("invoices")
          .update({
            amount_paid: settled,
            status: nextStatus,
            updated_at: new Date().toISOString(),
          })
          .eq("id", inv.id)
          .eq("business_id", businessId)
          .select("*")
          .single();

        if (updateError) throw updateError;
        updatedInvoices.push(updated);
      } else {
        updatedInvoices.push(inv);
      }
    }

    notifyInvoicesUpdated();

    return {
      totalPaid,
      advanceAmount: remaining,
      invoices: updatedInvoices,
    };
  },

  // ==========================================
  // CUSTOMER ACCOUNT SUMMARY (DUE / ADVANCE)
  // ==========================================

  async getCustomerAccountSummary(customerId) {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const [customerRow, deliveriesRes, invoicesRes, paymentsRes] =
      await Promise.all([
        this.getById(customerId),
        supabase
          .from("deliveries")
          .select("total_amount, status")
          .eq("business_id", businessId)
          .eq("customer_id", customerId),
        supabase
          .from("invoices")
          .select("total_amount, amount_paid, status")
          .eq("business_id", businessId)
          .eq("customer_id", customerId)
          .neq("status", "void"),
        supabase
          .from("payments")
          .select("amount, status")
          .eq("business_id", businessId)
          .eq("customer_id", customerId),
      ]);

    const openingBalance = Number(customerRow?.openingBalance || 0);

    const totalDelivered = (deliveriesRes.data || [])
      .filter((d) => String(d.status || "").toLowerCase() !== "cancelled")
      .reduce((sum, d) => sum + Number(d.total_amount || 0), 0);

    const totalBilled = (invoicesRes.data || []).reduce(
      (sum, inv) => sum + Number(inv.total_amount || 0),
      0
    );

    const totalPaid = (paymentsRes.data || [])
      .filter((p) => String(p.status || "completed").toLowerCase() !== "void")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const baseCharges = Math.max(totalBilled, openingBalance + totalDelivered);
    const netBalance = baseCharges - totalPaid;

    return {
      openingBalance,
      totalDelivered,
      totalBilled,
      totalPaid,
      isAdvance: netBalance < 0,
      dueAmount: Math.max(0, netBalance),
      advanceAmount: Math.max(0, -netBalance),
    };
  },

  // ==========================================
  // BULK CUSTOMER IMPORT
  // ==========================================

  async importCustomers(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("No customer rows found to import.");
    }

    const businessId = await getCurrentBusinessId();

    const existingCustomers = await getAllRows();

    let { data: groups, error: groupError } = await supabase
      .from("customer_groups")
      .select("id, name")
      .eq("business_id", businessId)
      .order("created_at", { ascending: true });

    if (groupError) throw groupError;

    // Auto-create "General" group if business has no groups yet
    if (!groups || groups.length === 0) {
      const { data: defaultGroup, error: createGroupErr } = await supabase
        .from("customer_groups")
        .insert({
          business_id: businessId,
          name: "General",
        })
        .select("id, name")
        .single();

      if (createGroupErr) throw createGroupErr;
      groups = defaultGroup ? [defaultGroup] : [];
    }

    const fallbackGroupId =
      groups.find(
        (g) => String(g.name || "").trim().toLowerCase() === "general"
      )?.id ||
      groups[0]?.id ||
      "";

    const groupById = new Map(
      groups.map((group) => [String(group.id), group.id])
    );

    const groupByName = new Map();

    for (const group of groups) {
      const key = String(group.name || "")
        .trim()
        .toLowerCase();

      if (!key) continue;

      const matches = groupByName.get(key) || [];
      matches.push(group.id);
      groupByName.set(key, matches);
    }

    const knownCustomers = [...existingCustomers];

    const summary = {
      inserted: 0,
      skipped: 0,
      invalid: 0,
      blocked: false,
      blockReason: "",
      skippedRows: [],
      invalidRows: [],
    };

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index] || {};

      const rowNumber = Number(row._rowNumber || index + 1);
      const name = String(row.name || "").trim();

      try {
        const groupValue = String(
          row.customerGroupId ||
            row.customerGroup ||
            row.groupName ||
            row.group ||
            ""
        ).trim();

        let groupId = groupValue ? groupById.get(groupValue) : fallbackGroupId;

        if (!groupId && groupValue) {
          const matches =
            groupByName.get(groupValue.toLowerCase()) || [];

          if (matches.length > 1) {
            throw new Error(
              `Multiple customer groups named "${groupValue}" exist. Use the group ID instead.`
            );
          }

          groupId = matches[0];
        }

        if (!groupId) {
          throw new Error(
            `Customer group "${groupValue}" was not found.`
          );
        }

        const rawPhone = String(row.phone ?? "").replace(/\D/g, "");
        const rawBillingPhone = String(row.billingPhone ?? "").replace(
          /\D/g,
          ""
        );

        const sameBillingPhone =
          !rawBillingPhone || rawBillingPhone === rawPhone;

        const input = {
          ...row,
          name,
          phone: rawPhone,
          alternatePhone: row.alternatePhone ?? "",
          customerGroupId: groupId,
          sameBillingPhone,
          billingPhone: rawBillingPhone || rawPhone,
          jarRate: row.jarRate ?? 0,
          openingBalance: row.openingBalance ?? 0,
          securityDeposit: row.securityDeposit ?? 0,
          creditLimit: row.creditLimit ?? 0,
          dueDays: row.dueDays ?? 0,
          shift: row.shift || "Morning",
          paymentReminder: row.paymentReminder || "Monthly",
        };

        const customerData = validateCustomer(
          input,
          knownCustomers,
          null,
          true
        );

        const { data: created, error } = await supabase
          .from("customers")
          .insert({
            business_id: businessId,
            code: `AJ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            ...customerData,
            status: "active",
            archived: false,
          })
          .select("*")
          .single();

        if (error) throw error;

        knownCustomers.push(fromDatabase(created));
        summary.inserted += 1;
      } catch (error) {
        const reason =
          error?.message || "Unable to import this row.";

        const rowInfo = {
          rowNumber,
          name,
          reason,
        };

        if (isSubscriptionBlockingError(error)) {
          summary.blocked = true;
          summary.blockReason = getSubscriptionErrorMessage(error);

          summary.invalid += 1;
          summary.invalidRows.push({
            ...rowInfo,
            reason: summary.blockReason,
          });

          break;
        }

        const isDuplicate =
          reason.toLowerCase().includes("already registered") ||
          error?.code === "23505";

        if (isDuplicate) {
          summary.skipped += 1;
          summary.skippedRows.push(rowInfo);
        } else {
          summary.invalid += 1;
          summary.invalidRows.push(rowInfo);
        }
      }
    }

    if (summary.inserted > 0) {
      notifyCustomersUpdated();
    }

    return summary;
  },

  // ==========================================
  // CREATE CUSTOMER
  // ==========================================

  async create(input) {
    const businessId = await getCurrentBusinessId();

    const customers = await getAllRows();

    const data = validateCustomer(input, customers);

    await validateCustomerGroup(
      businessId,
      data.group_id
    );

    const { data: created, error } = await supabase
      .from("customers")
      .insert({
        business_id: businessId,
        code: `AJ-${crypto.randomUUID()
          .slice(0, 8)
          .toUpperCase()}`,
        ...data,
        status: "active",
        archived: false,
      })
      .select("*")
      .single();

    if (error) throwCustomerServiceError(error);

    notifyCustomersUpdated();

    return fromDatabase(created);
  },

  // ==========================================
  // UPDATE CUSTOMER
  // ==========================================

  async update(id, input) {
    if (!id) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const customers = await getAllRows();

    const existing = customers.find(
      (customer) => customer.id === id
    );

    if (!existing) {
      throw new Error("Customer not found.");
    }

    const data = validateCustomer(
      input,
      customers,
      id
    );

    await validateCustomerGroup(
      businessId,
      data.group_id
    );

    const { data: updated, error } = await supabase
      .from("customers")
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("business_id", businessId)
      .select("*")
      .single();

    if (error) throwCustomerServiceError(error);

    notifyCustomersUpdated();

    return fromDatabase(updated);
  },

  // ==========================================
  // PERMANENTLY DELETE CUSTOMER (AND ALL RELATED RECORDS)
  // ==========================================

  async deleteMany(ids) {
    const customerIds = [
      ...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean)),
    ];

    if (customerIds.length === 0) {
      throw new Error("At least one Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    // 1. Delete invoice_lines & invoices
    const { data: invoices, error: invFetchErr } = await supabase
      .from("invoices")
      .select("id")
      .eq("business_id", businessId)
      .in("customer_id", customerIds);

    if (invFetchErr) throwCustomerServiceError(invFetchErr);

    const invoiceIds = (invoices || []).map((inv) => inv.id);
    if (invoiceIds.length > 0) {
      const { error: linesErr } = await supabase
        .from("invoice_lines")
        .delete()
        .eq("business_id", businessId)
        .in("invoice_id", invoiceIds);
      if (linesErr) throwCustomerServiceError(linesErr);

      const { error: invDelErr } = await supabase
        .from("invoices")
        .delete()
        .eq("business_id", businessId)
        .in("id", invoiceIds);
      if (invDelErr) throwCustomerServiceError(invDelErr);
    }

    // 2. Delete jar_transactions BEFORE deliveries (prevents null business_id trigger error)
    const { error: jarTxErr } = await supabase
      .from("jar_transactions")
      .delete()
      .eq("business_id", businessId)
      .in("customer_id", customerIds);
    if (jarTxErr) throwCustomerServiceError(jarTxErr);

    // 3. Delete delivery_items & deliveries
    const { data: deliveries, error: delFetchErr } = await supabase
      .from("deliveries")
      .select("id")
      .eq("business_id", businessId)
      .in("customer_id", customerIds);

    if (delFetchErr) throwCustomerServiceError(delFetchErr);

    const deliveryIds = (deliveries || []).map((d) => d.id);
    if (deliveryIds.length > 0) {
      const { error: delItemsErr } = await supabase
        .from("delivery_items")
        .delete()
        .eq("business_id", businessId)
        .in("delivery_id", deliveryIds);
      if (delItemsErr) throwCustomerServiceError(delItemsErr);

      const { error: delErr } = await supabase
        .from("deliveries")
        .delete()
        .eq("business_id", businessId)
        .in("id", deliveryIds);
      if (delErr) throwCustomerServiceError(delErr);
    }

    // 4. Clean up any jar_transactions re-inserted by delivery delete trigger
    await supabase
      .from("jar_transactions")
      .delete()
      .eq("business_id", businessId)
      .in("customer_id", customerIds);

    // 5. Delete payments, rate plans & leaves
    const { error: payErr } = await supabase
      .from("payments")
      .delete()
      .eq("business_id", businessId)
      .in("customer_id", customerIds);
    if (payErr) throwCustomerServiceError(payErr);

    const { error: rateErr } = await supabase
      .from("customer_rate_plans")
      .delete()
      .eq("business_id", businessId)
      .in("customer_id", customerIds);
    if (rateErr) throwCustomerServiceError(rateErr);

    const { error: leaveErr } = await supabase
      .from("customer_leaves")
      .delete()
      .eq("business_id", businessId)
      .in("customer_id", customerIds);
    if (leaveErr) throwCustomerServiceError(leaveErr);

    // 6. Finally delete customer(s)
    const { error: deleteError } = await supabase
      .from("customers")
      .delete()
      .eq("business_id", businessId)
      .in("id", customerIds);

    if (deleteError) {
      throwCustomerServiceError(deleteError);
    }

    notifyCustomersUpdated();
    notifyInvoicesUpdated();

    return {
      success: true,
      deletedCount: customerIds.length,
    };
  },

  async delete(id) {
    if (!id) {
      throw new Error("Customer ID is required.");
    }

    await this.deleteMany([id]);

    return {
      success: true,
      customerId: id,
    };
  },

  // ==========================================
  // AVAILABLE PRODUCTS
  // ==========================================

  async getAvailableProducts() {
    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("products")
      .select(`
        id,
        name,
        sku,
        unit,
        sale_price,
        is_returnable_jar,
        status
      `)
      .eq("business_id", businessId)
      .eq("status", "active")
      .order("name");

    if (error) throw error;

    return (data || []).map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku || "",
      unit: product.unit || "",
      salePrice: Number(product.sale_price || 0),
      isReturnableJar: Boolean(
        product.is_returnable_jar
      ),
      status: product.status,
    }));
  },

  // ==========================================
  // GET ASSIGNED PRODUCTS
  // ==========================================

  async getAssignedProducts(customerId) {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const { data: plans, error: planError } =
      await supabase
        .from("customer_rate_plans")
        .select(`
          id,
          customer_id,
          product_id,
          unit_price,
          default_quantity,
          effective_from,
          effective_to
        `)
        .eq("business_id", businessId)
        .eq("customer_id", customerId)
        .is("effective_to", null)
        .order("effective_from", {
          ascending: false,
        });

    if (planError) throw planError;

    if (!plans?.length) return [];

    const productIds = [
      ...new Set(plans.map((plan) => plan.product_id)),
    ];

    const { data: products, error: productError } =
      await supabase
        .from("products")
        .select(`
          id,
          name,
          sku,
          unit,
          sale_price,
          is_returnable_jar,
          status
        `)
        .eq("business_id", businessId)
        .in("id", productIds);

    if (productError) throw productError;

    const productMap = new Map(
      (products || []).map((product) => [
        product.id,
        product,
      ])
    );

    return plans.map((plan) => {
      const product = productMap.get(plan.product_id);

      return {
        id: plan.id,
        customerId: plan.customer_id,
        productId: plan.product_id,
        productName: product?.name || "Unknown Product",
        sku: product?.sku || "",
        unit: product?.unit || "",
        salePrice: Number(product?.sale_price || 0),
        unitPrice: Number(plan.unit_price || 0),
        defaultQuantity: Number(
          plan.default_quantity || 0
        ),
        isReturnableJar: Boolean(
          product?.is_returnable_jar
        ),
        productStatus: product?.status || "unknown",
        effectiveFrom: plan.effective_from,
        effectiveTo: plan.effective_to,
      };
    });
  },

  // ==========================================
  // ASSIGN PRODUCT
  // ==========================================

  async assignProduct(
    customerId,
    productId,
    unitPrice,
    defaultQuantity = 1
  ) {
    if (!customerId || !productId) {
      throw new Error("Customer and product are required.");
    }

    const businessId = await getCurrentBusinessId();

    const values = validateProductAssignment(
      unitPrice,
      defaultQuantity
    );

    const { data: customer, error: customerError } =
      await supabase
        .from("customers")
        .select("id")
        .eq("id", customerId)
        .eq("business_id", businessId)
        .maybeSingle();

    if (customerError) throw customerError;

    if (!customer) {
      throw new Error("Customer not found.");
    }

    const { data: product, error: productError } =
      await supabase
        .from("products")
        .select("id, status")
        .eq("id", productId)
        .eq("business_id", businessId)
        .maybeSingle();

    if (productError) throw productError;

    if (!product || product.status !== "active") {
      throw new Error(
        "Selected product is unavailable or inactive."
      );
    }

    const { data: existing, error: existingError } =
      await supabase
        .from("customer_rate_plans")
        .select("id")
        .eq("business_id", businessId)
        .eq("customer_id", customerId)
        .eq("product_id", productId)
        .is("effective_to", null)
        .maybeSingle();

    if (existingError) throw existingError;

    let result;

    if (existing?.id) {
      const { data, error } = await supabase
        .from("customer_rate_plans")
        .update({
          ...values,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)
        .eq("business_id", businessId)
        .select("*")
        .single();

      if (error) throw error;

      result = data;
    } else {
      const { data, error } = await supabase
        .from("customer_rate_plans")
        .insert({
          business_id: businessId,
          customer_id: customerId,
          product_id: productId,
          ...values,
          effective_from: today(),
          effective_to: null,
        })
        .select("*")
        .single();

      if (error) throw error;

      result = data;
    }

    notifyProductAssignmentsUpdated();

    return result;
  },

  // ==========================================
  // UPDATE PRODUCT ASSIGNMENT
  // ==========================================

  async updateProductAssignment(
    assignmentId,
    unitPrice,
    defaultQuantity
  ) {
    if (!assignmentId) {
      throw new Error(
        "Product assignment ID is required."
      );
    }

    const businessId = await getCurrentBusinessId();

    const values = validateProductAssignment(
      unitPrice,
      defaultQuantity
    );

    const { data, error } = await supabase
      .from("customer_rate_plans")
      .update({
        ...values,
        updated_at: new Date().toISOString(),
      })
      .eq("id", assignmentId)
      .eq("business_id", businessId)
      .is("effective_to", null)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error(
        "Active product assignment not found."
      );
    }

    notifyProductAssignmentsUpdated();

    return data;
  },

  // ==========================================
  // DEACTIVATE PRODUCT ASSIGNMENT
  // ==========================================

  async deactivateProductAssignment(assignmentId) {
    if (!assignmentId) {
      throw new Error(
        "Product assignment ID is required."
      );
    }

    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("customer_rate_plans")
      .update({
        effective_to: today(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", assignmentId)
      .eq("business_id", businessId)
      .is("effective_to", null)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error(
        "Active product assignment not found."
      );
    }

    notifyProductAssignmentsUpdated();
  },

  // ==========================================
  // CUSTOMER LEAVES
  // ==========================================

  async getCustomerLeaves(customerId) {
    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("customer_leaves")
      .select("*")
      .eq("business_id", businessId)
      .eq("customer_id", customerId)
      .order("from_date", { ascending: false });

    if (error) throw error;

    return (data || []).map((leave) => ({
      id: leave.id,
      customerId: leave.customer_id,
      fromDate: leave.from_date,
      toDate: leave.to_date,
      shift: leave.shift || "All",
      reason: leave.reason || "",
      status: leave.status || "approved",
      createdAt: leave.created_at,
    }));
  },

  // ==========================================
  // CREATE CUSTOMER LEAVE
  // ==========================================

  async createCustomerLeave(leaveData) {
    if (!leaveData || typeof leaveData !== "object") {
      throw new Error("Leave details are required.");
    }

    const businessId = await getCurrentBusinessId();

    const customerId = leaveData.customerId;
    const fromDate = String(leaveData.fromDate || "");
    const toDate = String(leaveData.toDate || "");
    const shift = leaveData.shift || "All";
    const reason = String(leaveData.reason || "").trim();

    if (!customerId) {
      throw new Error("Customer ID is required.");
    }

    const isValidDate = (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

      const date = new Date(`${value}T00:00:00.000Z`);

      return (
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
      );
    };

    if (!isValidDate(fromDate) || !isValidDate(toDate)) {
      throw new Error("Please enter valid leave dates.");
    }

    if (toDate < fromDate) {
      throw new Error("End date cannot be before start date.");
    }

    const allowedShifts = [
      "All",
      "Morning",
      "Afternoon",
      "Evening",
      "Night",
    ];

    if (!allowedShifts.includes(shift)) {
      throw new Error("Please select a valid leave shift.");
    }

    const { data: customer, error: customerError } =
      await supabase
        .from("customers")
        .select("id")
        .eq("id", customerId)
        .eq("business_id", businessId)
        .maybeSingle();

    if (customerError) throw customerError;

    if (!customer) {
      throw new Error("Customer not found.");
    }

    const { data: existingLeaves, error: existingError } =
      await supabase
        .from("customer_leaves")
        .select("id, from_date, to_date, shift")
        .eq("business_id", businessId)
        .eq("customer_id", customerId)
        .in("status", ["approved", "pending"])
        .lte("from_date", toDate)
        .gte("to_date", fromDate);

    if (existingError) throw existingError;

    const hasOverlap = (existingLeaves || []).some((leave) => {
      return (
        leave.shift === "All" ||
        shift === "All" ||
        leave.shift === shift
      );
    });

    if (hasOverlap) {
      throw new Error(
        "An active leave already exists for this date and shift."
      );
    }

    const { data, error } = await supabase
      .from("customer_leaves")
      .insert({
        business_id: businessId,
        customer_id: customerId,
        from_date: fromDate,
        to_date: toDate,
        shift,
        reason: reason || null,
        status: "approved",
      })
      .select("*")
      .single();

    if (error) throw error;

    notifyCustomerLeavesUpdated();

    return {
      id: data.id,
      customerId: data.customer_id,
      fromDate: data.from_date,
      toDate: data.to_date,
      shift: data.shift || "All",
      reason: data.reason || "",
      status: data.status,
      createdAt: data.created_at,
    };
  },

  // ==========================================
  // CANCEL CUSTOMER LEAVE
  // ==========================================

  async cancelCustomerLeave(leaveId) {
    if (!leaveId) {
      throw new Error("Leave ID is required.");
    }

    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("customer_leaves")
      .update({
        status: "cancelled",
        updated_at: new Date().toISOString(),
      })
      .eq("id", leaveId)
      .eq("business_id", businessId)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error("Customer leave not found.");
    }

    notifyCustomerLeavesUpdated();

    return {
      success: true,
      leaveId: data.id,
    };
  },

  // ==========================================
  // CHECK CUSTOMER LEAVE BEFORE DELIVERY
  // ==========================================

  async isCustomerOnLeave(
    customerId,
    deliveryDate,
    deliveryShift = "Morning"
  ) {
    if (!customerId || !deliveryDate) {
      throw new Error(
        "Customer ID and delivery date are required."
      );
    }

    const businessId = await getCurrentBusinessId();

    const { data, error } = await supabase
      .from("customer_leaves")
      .select("id, shift, from_date, to_date")
      .eq("business_id", businessId)
      .eq("customer_id", customerId)
      .eq("status", "approved")
      .lte("from_date", deliveryDate)
      .gte("to_date", deliveryDate);

    if (error) throw error;

    return (data || []).some((leave) => {
      return (
        leave.shift === "All" ||
        leave.shift === deliveryShift
      );
    });
  },
};

export default customerService;

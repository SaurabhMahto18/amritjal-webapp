import { supabase } from "../../../lib/supabase";
import { toNumber } from "../utils/invoiceUtils";
import { DEFAULT_JAR_RATES } from "../utils/invoiceConstants";

/**
 * Convert database invoice fields into a consistent UI shape.
 * Includes advanceAmount when customer payments exceed billed total.
 */
function normalizeInvoice(invoice, extraAdvance = 0) {
  if (!invoice) return null;

  const totalAmount = toNumber(invoice.total_amount);
  const amountPaid = toNumber(invoice.amount_paid);
  const discountAmount = toNumber(invoice.discount_amount);
  const taxAmount = toNumber(invoice.tax_amount);
  const subtotal = toNumber(invoice.subtotal);
  const remainingAmount = Math.max(0, totalAmount - amountPaid);
  const advanceAmount = Math.max(0, toNumber(extraAdvance));

  const rawStatus = String(invoice.status || "").trim().toLowerCase();
  const isVoided =
    rawStatus.includes("void") || rawStatus.includes("cancel");
  const isPaid = !isVoided && totalAmount > 0 && remainingAmount <= 0;
  const isPartial = !isVoided && !isPaid && amountPaid > 0;

  const resolvedStatus = isVoided
    ? invoice.status
    : rawStatus === "draft" && amountPaid <= 0
    ? "draft"
    : isPaid
    ? "paid"
    : isPartial
    ? "partial"
    : "unpaid";

  const customerName =
    invoice.customers?.name ||
    invoice.customer_name ||
    "Customer";

  const customerPhone =
    invoice.customers?.phone ||
    invoice.customer_phone ||
    "";

  const customerAddress =
    invoice.customers?.address ||
    invoice.customers?.area ||
    invoice.customer_address ||
    "";

  return {
    ...invoice,

    invoiceNumber: invoice.invoice_number,
    invoiceDate: invoice.invoice_date,
    dueDate: invoice.due_date || null,
    startDate: invoice.period_start,
    endDate: invoice.period_end,

    customerName,
    customerPhone,
    customerAddress,

    subtotal,
    taxAmount,
    tax_amount: taxAmount,
    discount: discountAmount,
    discount_amount: discountAmount,

    totalAmount,
    total_amount: totalAmount,
    amountToPay: totalAmount,
    amount_to_pay: totalAmount,

    paidAmount: amountPaid,
    paid_amount: amountPaid,
    amount_paid: amountPaid,

    remainingAmount,
    balanceDue: remainingAmount,
    advanceAmount,
    advance_amount: advanceAmount,

    // Compatibility with older UI labels
    additionalCharges: subtotal,

    isPaid,
    isVoided,
    status: resolvedStatus,
  };
}

/**
 * Sync customer payments into the invoices table (FIFO: oldest invoice first)
 * without sending unsupported enum strings to Supabase.
 */
export async function syncCustomerInvoicesWithPayments(businessId, customerId) {
  if (!businessId || !customerId) return new Map();

  const [{ data: payments, error: payError }, { data: invoices, error: invError }] =
    await Promise.all([
      supabase
        .from("payments")
        .select("amount, purpose")
        .eq("business_id", businessId)
        .eq("customer_id", customerId),
      supabase
        .from("invoices")
        .select("id, total_amount, amount_paid, status, invoice_date, created_at")
        .eq("business_id", businessId)
        .eq("customer_id", customerId)
        .neq("status", "void")
        .order("invoice_date", { ascending: true })
        .order("created_at", { ascending: true }),
    ]);

  if (payError) throw payError;
  if (invError) throw invError;

  const totalPaid = (payments || [])
    .filter((p) => !p.purpose || p.purpose === "customer_payment")
    .reduce((sum, p) => sum + toNumber(p.amount), 0);

  let remainingPool = Math.max(0, totalPaid);
  const allocationByInvoiceId = new Map();
  const list = invoices || [];

  for (let i = 0; i < list.length; i += 1) {
    const inv = list[i];
    const total = toNumber(inv.total_amount);
    const settled = Math.min(total, remainingPool);
    remainingPool = Math.max(0, remainingPool - settled);

    const isLast = i === list.length - 1;
    const advanceAmount = isLast ? remainingPool : 0;

    const prevPaid = toNumber(inv.amount_paid);
    const prevStatus = String(inv.status || "").trim().toLowerCase();
    const shouldMarkPaid = total > 0 && settled >= total && prevStatus !== "paid";

    const effectiveDbStatus =
      total > 0 && settled >= total ? "paid" : inv.status;

    if (settled !== prevPaid || shouldMarkPaid) {
      const patch = {
        amount_paid: settled,
        updated_at: new Date().toISOString(),
      };

      if (shouldMarkPaid) {
        patch.status = "paid";
      }

      await supabase
        .from("invoices")
        .update(patch)
        .eq("id", inv.id)
        .eq("business_id", businessId);
    }

    allocationByInvoiceId.set(String(inv.id), {
      amount_paid: settled,
      status: effectiveDbStatus,
      advanceAmount,
    });
  }

  return allocationByInvoiceId;
}

/**
 * Preview only. The actual invoice number is generated
 * inside the database transaction.
 */
export async function getNextInvoiceNumber(businessId) {
  if (!businessId) {
    throw new Error("Business ID is required.");
  }

  const { data, error } = await supabase
    .from("invoices")
    .select("invoice_number")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) throw error;

  const rawLast = String(data?.[0]?.invoice_number ?? "");
  const numericMatch = rawLast.match(/(\d+)$/);
  const lastNumber = numericMatch
    ? Number(numericMatch[1])
    : toNumber(rawLast);

  return lastNumber + 1;
}

/**
 * Build separate invoice lines for each lost-jar category.
 */
function buildExtraLines(invoiceData, settings) {
  const thermalQuantity = Math.max(
    0,
    toNumber(invoiceData?.thermal_jar_lost_qty)
  );

  const capsuleQuantity = Math.max(
    0,
    toNumber(invoiceData?.capsule_jar_lost_qty)
  );

  const dispenserQuantity = Math.max(
    0,
    toNumber(invoiceData?.dispenser_jar_lost_qty)
  );

  const thermalRate = toNumber(
    settings?.thermal_jar_charge ?? DEFAULT_JAR_RATES.thermal
  );

  const capsuleRate = toNumber(
    settings?.capsule_jar_charge ?? DEFAULT_JAR_RATES.capsule
  );

  const dispenserRate = toNumber(
    settings?.dispenser_jar_charge ?? DEFAULT_JAR_RATES.dispenser
  );

  const lines = [];

  if (thermalQuantity > 0) {
    lines.push({
      description: "Lost 20L Thermal Jar",
      quantity: thermalQuantity,
      unit_price: thermalRate,
      line_total: thermalQuantity * thermalRate,
    });
  }

  if (capsuleQuantity > 0) {
    lines.push({
      description: "Lost 20L Capsule Jar",
      quantity: capsuleQuantity,
      unit_price: capsuleRate,
      line_total: capsuleQuantity * capsuleRate,
    });
  }

  if (dispenserQuantity > 0) {
    lines.push({
      description: "Lost Dispenser Jar",
      quantity: dispenserQuantity,
      unit_price: dispenserRate,
      line_total: dispenserQuantity * dispenserRate,
    });
  }

  const additionalCharges = Math.max(
    0,
    toNumber(invoiceData?.additional_charges)
  );

  if (additionalCharges > 0) {
    lines.push({
      description: "Additional charges",
      quantity: 1,
      unit_price: additionalCharges,
      line_total: additionalCharges,
    });
  }

  return lines;
}

/**
 * Create invoice using the discount-aware atomic PostgreSQL RPC,
 * then immediately apply any existing customer advance/payments.
 */
export async function createInvoice({
  businessId,
  customerId,
  invoiceData,
  deliveryIds = [],
  settings = {},
}) {
  if (!businessId) {
    throw new Error("Business ID is required.");
  }

  if (!customerId) {
    throw new Error("Please select a customer.");
  }

  if (!invoiceData?.invoice_date) {
    throw new Error("Invoice date is required.");
  }

  if (!invoiceData?.period_start || !invoiceData?.period_end) {
    throw new Error("Billing period dates are required.");
  }

  if (invoiceData.period_start > invoiceData.period_end) {
    throw new Error("Billing start date cannot be after end date.");
  }

  if (!Array.isArray(deliveryIds) || deliveryIds.length === 0) {
    throw new Error("No delivery records were selected.");
  }

  const uniqueDeliveryIds = [...new Set(deliveryIds)];

  if (uniqueDeliveryIds.length !== deliveryIds.length) {
    throw new Error("Duplicate delivery records were selected.");
  }

  const rawDiscount = invoiceData?.discount_amount ?? 0;
  const discountAmount = Number(rawDiscount);

  if (
    rawDiscount === "" ||
    !Number.isFinite(discountAmount) ||
    discountAmount < 0
  ) {
    throw new Error("Discount must be a valid non-negative amount.");
  }

  const extraLines = buildExtraLines(invoiceData, settings);

  const { data, error } = await supabase.rpc("create_invoice_atomic", {
    p_business_id: businessId,
    p_customer_id: customerId,
    p_invoice_date: invoiceData.invoice_date,
    p_period_start: invoiceData.period_start,
    p_period_end: invoiceData.period_end,
    p_delivery_ids: uniqueDeliveryIds,
    p_extra_lines: extraLines,
    p_notes: invoiceData.notes?.trim() || null,
    p_discount_amount: discountAmount,
  });

  if (error) {
    console.error("Invoice creation failed:", error);
    throw new Error(error.message || "Unable to create invoice.");
  }

  const invoice = Array.isArray(data) ? data[0] : data;

  if (!invoice?.id) {
    throw new Error(
      "Invoice creation response did not contain an invoice ID."
    );
  }

  const allocations = await syncCustomerInvoicesWithPayments(
    businessId,
    customerId
  );
  const alloc = allocations.get(String(invoice.id));

  window.dispatchEvent(new Event("amrit-jal-invoices-updated"));

  return normalizeInvoice(
    {
      ...invoice,
      amount_paid: alloc ? alloc.amount_paid : invoice.amount_paid,
      status: alloc ? alloc.status : invoice.status,
    },
    alloc?.advanceAmount || 0
  );
}

/**
 * Update invoice lines and totals safely while preserving valid DB enum status.
 */
export async function updateInvoice({
  invoiceId,
  businessId,
  invoiceData,
  items,
}) {
  if (!invoiceId || !businessId) {
    throw new Error("Invoice and business are required.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one invoice item is required.");
  }

  const { data: existing, error: fetchError } = await supabase
    .from("invoices")
    .select("id, customer_id, status, amount_paid, tax_amount")
    .eq("id", invoiceId)
    .eq("business_id", businessId)
    .single();

  if (fetchError || !existing) {
    throw new Error(fetchError?.message || "Invoice not found.");
  }

  const preparedLines = items.map((item) => {
    const qty = Math.max(0, toNumber(item.quantity));
    const unitPrice = Math.max(0, toNumber(item.unit_price ?? item.rate));
    const lineTotal = Number((qty * unitPrice).toFixed(2));

    return {
      business_id: businessId,
      invoice_id: invoiceId,
      product_id: item.product_id || null,
      source_delivery_item_id: item.source_delivery_item_id || null,
      description: String(item.description || "Water jar delivery").trim(),
      quantity: qty,
      unit_price: unitPrice,
      line_total: lineTotal,
    };
  });

  const subtotal = Number(
    preparedLines.reduce((sum, l) => sum + l.line_total, 0).toFixed(2)
  );
  const discountAmount = Math.max(0, toNumber(invoiceData?.discount_amount));
  const taxAmount = Math.max(0, toNumber(existing.tax_amount));
  const totalAmount = Math.max(
    0,
    Number((subtotal + taxAmount - discountAmount).toFixed(2))
  );
  const amountPaid = Math.max(0, toNumber(existing.amount_paid));

  const { error: deleteLinesError } = await supabase
    .from("invoice_lines")
    .delete()
    .eq("invoice_id", invoiceId)
    .eq("business_id", businessId);

  if (deleteLinesError) {
    throw new Error(
      deleteLinesError.message || "Failed to update invoice items."
    );
  }

  const { error: insertLinesError } = await supabase
    .from("invoice_lines")
    .insert(preparedLines);

  if (insertLinesError) {
    throw new Error(
      insertLinesError.message || "Failed to save updated items."
    );
  }

  const updatePayload = {
    invoice_date: invoiceData.invoice_date,
    period_start: invoiceData.period_start,
    period_end: invoiceData.period_end,
    due_date: invoiceData.due_date || null,
    notes: invoiceData.notes?.trim() || null,
    subtotal,
    discount_amount: discountAmount,
    total_amount: totalAmount,
    updated_at: new Date().toISOString(),
  };

  // Keep existing valid enum status, or upgrade to "paid" if settled
  if (totalAmount > 0 && amountPaid >= totalAmount) {
    updatePayload.status = "paid";
  } else if (existing.status) {
    updatePayload.status = existing.status;
  }

  const { data: updated, error: updateError } = await supabase
    .from("invoices")
    .update(updatePayload)
    .eq("id", invoiceId)
    .eq("business_id", businessId)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new Error(updateError?.message || "Unable to update invoice.");
  }

  let alloc = null;
  if (updated.customer_id) {
    const allocations = await syncCustomerInvoicesWithPayments(
      businessId,
      updated.customer_id
    );
    alloc = allocations.get(String(updated.id));
  }

  window.dispatchEvent(new Event("amrit-jal-invoices-updated"));

  return normalizeInvoice(
    {
      ...updated,
      amount_paid: alloc ? alloc.amount_paid : updated.amount_paid,
      status: alloc ? alloc.status : updated.status,
    },
    alloc?.advanceAmount || 0
  );
}

/**
 * Load invoice list for a business with customer info joined
 * and auto-sync customer payment allocations into invoices table.
 */
export async function getInvoices(
  businessId,
  { customerId = "", startDate = "", endDate = "", status = "" } = {}
) {
  if (!businessId) {
    throw new Error("Business ID is required.");
  }

  let query = supabase
    .from("invoices")
    .select("*, customers(name, phone, address, area)")
    .eq("business_id", businessId)
    .order("invoice_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (customerId) {
    query = query.eq("customer_id", customerId);
  }

  if (startDate) {
    query = query.gte("invoice_date", startDate);
  }

  if (endDate) {
    query = query.lte("invoice_date", endDate);
  }

  const filterStatus = String(status || "").trim().toLowerCase();
  if (filterStatus && filterStatus !== "unpaid" && filterStatus !== "partial") {
    query = query.eq("status", filterStatus);
  }

  const [{ data, error }, { data: paymentsData }] = await Promise.all([
    query,
    customerId
      ? supabase
          .from("payments")
          .select("customer_id, amount, purpose")
          .eq("business_id", businessId)
          .eq("customer_id", customerId)
      : supabase
          .from("payments")
          .select("customer_id, amount, purpose")
          .eq("business_id", businessId),
  ]);

  if (error) throw error;

  const rows = data ?? [];

  const paidPoolByCustomer = new Map();
  for (const pay of paymentsData || []) {
    if (pay.purpose && pay.purpose !== "customer_payment") continue;
    const cid = String(pay.customer_id || "");
    if (!cid) continue;
    paidPoolByCustomer.set(
      cid,
      (paidPoolByCustomer.get(cid) || 0) + toNumber(pay.amount)
    );
  }

  const byCustomer = new Map();
  for (const inv of rows) {
    if (String(inv.status || "").toLowerCase() === "void") continue;
    const cid = String(inv.customer_id || "");
    if (!byCustomer.has(cid)) byCustomer.set(cid, []);
    byCustomer.get(cid).push(inv);
  }

  const allocationMap = new Map();
  const dbUpdates = [];

  byCustomer.forEach((custInvoices, cid) => {
    const sorted = [...custInvoices].sort((a, b) => {
      const da = new Date(a.invoice_date || a.created_at || 0).getTime();
      const db = new Date(b.invoice_date || b.created_at || 0).getTime();
      return da - db;
    });

    let pool = paidPoolByCustomer.get(cid) || 0;

    sorted.forEach((inv, idx) => {
      const total = toNumber(inv.total_amount);
      const settled = Math.min(total, Math.max(0, pool));
      pool = Math.max(0, pool - settled);

      const isLast = idx === sorted.length - 1;
      const advanceAmount = isLast ? pool : 0;

      const prevPaid = toNumber(inv.amount_paid);
      const prevStatus = String(inv.status || "").trim().toLowerCase();
      const shouldMarkPaid =
        total > 0 && settled >= total && prevStatus !== "paid";
      const effectiveDbStatus =
        total > 0 && settled >= total ? "paid" : inv.status;

      if (settled !== prevPaid || shouldMarkPaid) {
        const patch = {
          amount_paid: settled,
          updated_at: new Date().toISOString(),
        };

        if (shouldMarkPaid) {
          patch.status = "paid";
        }

        dbUpdates.push(
          supabase
            .from("invoices")
            .update(patch)
            .eq("id", inv.id)
            .eq("business_id", businessId)
        );
      }

      allocationMap.set(String(inv.id), {
        amount_paid: settled,
        status: effectiveDbStatus,
        advanceAmount,
      });
    });
  });

  if (dbUpdates.length > 0) {
    await Promise.allSettled(dbUpdates);
  }

  const normalized = rows.map((inv) => {
    const alloc = allocationMap.get(String(inv.id));
    return normalizeInvoice(
      {
        ...inv,
        amount_paid: alloc ? alloc.amount_paid : inv.amount_paid,
        status: alloc ? alloc.status : inv.status,
      },
      alloc?.advanceAmount || 0
    );
  });

  if (filterStatus === "unpaid" || filterStatus === "partial") {
    return normalized.filter((inv) => inv.status === filterStatus);
  }

  return normalized;
}

/**
 * Fetch invoice lines and their source delivery information.
 */
async function getInvoiceLines(invoiceId, businessId) {
  const { data: lines, error } = await supabase
    .from("invoice_lines")
    .select(`
      id,
      business_id,
      invoice_id,
      product_id,
      description,
      quantity,
      unit_price,
      line_total,
      source_delivery_item_id,
      created_at
    `)
    .eq("invoice_id", invoiceId)
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const invoiceLines = lines ?? [];

  const sourceIds = [
    ...new Set(
      invoiceLines
        .map((line) => line.source_delivery_item_id)
        .filter(Boolean)
    ),
  ];

  let sourceMap = new Map();

  if (sourceIds.length > 0) {
    const { data: sourceItems, error: sourceError } = await supabase
      .from("delivery_items")
      .select(`
        id,
        delivery_id,
        product_id,
        quantity_delivered,
        unit_price,
        line_total
      `)
      .eq("business_id", businessId)
      .in("id", sourceIds);

    if (sourceError) throw sourceError;

    const deliveryIds = [
      ...new Set(
        (sourceItems ?? [])
          .map((item) => item.delivery_id)
          .filter(Boolean)
      ),
    ];

    let deliveryDateMap = new Map();

    if (deliveryIds.length > 0) {
      const { data: deliveries, error: deliveryError } = await supabase
        .from("deliveries")
        .select("id, delivery_date")
        .eq("business_id", businessId)
        .in("id", deliveryIds);

      if (deliveryError) throw deliveryError;

      deliveryDateMap = new Map(
        (deliveries ?? []).map((delivery) => [
          delivery.id,
          delivery.delivery_date,
        ])
      );
    }

    sourceMap = new Map(
      (sourceItems ?? []).map((item) => [
        item.id,
        {
          ...item,
          delivery_date: deliveryDateMap.get(item.delivery_id) ?? null,
        },
      ])
    );
  }

  return invoiceLines.map((line) => {
    const source = line.source_delivery_item_id
      ? sourceMap.get(line.source_delivery_item_id)
      : null;

    const quantity = toNumber(line.quantity);
    const rate = toNumber(line.unit_price);
    const amount = toNumber(line.line_total);

    return {
      ...line,

      delivery_date: source?.delivery_date ?? null,
      quantity,
      rate,
      amount,

      unit_price: rate,
      line_total: amount,
    };
  });
}

/**
 * Load one invoice with its line items, customer details,
 * and synced payment/advance status.
 */
export async function getInvoiceById(invoiceId, businessId) {
  if (!invoiceId || !businessId) {
    throw new Error("Invoice ID and business ID are required.");
  }

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("*, customers(name, phone, address, area)")
    .eq("id", invoiceId)
    .eq("business_id", businessId)
    .single();

  if (invoiceError) throw invoiceError;

  const [items, allocations] = await Promise.all([
    getInvoiceLines(invoiceId, businessId),
    invoice?.customer_id
      ? syncCustomerInvoicesWithPayments(businessId, invoice.customer_id)
      : Promise.resolve(new Map()),
  ]);

  const alloc = allocations.get(String(invoice.id));

  return {
    ...normalizeInvoice(
      {
        ...invoice,
        amount_paid: alloc ? alloc.amount_paid : invoice.amount_paid,
        status: alloc ? alloc.status : invoice.status,
      },
      alloc?.advanceAmount || 0
    ),
    items,
  };
}

/**
 * Get invoices for one customer.
 */
export async function getCustomerInvoices(businessId, customerId) {
  if (!businessId || !customerId) {
    throw new Error("Business ID and customer ID are required.");
  }

  return getInvoices(businessId, { customerId });
}

/**
 * Delete an invoice, clean up lines, and re-allocate customer payments
 * across any remaining invoices.
 */
export async function deleteInvoice(invoiceId, businessId) {
  if (!invoiceId || !businessId) {
    throw new Error("Invoice ID and business ID are required.");
  }

  const { data: existing } = await supabase
    .from("invoices")
    .select("customer_id")
    .eq("id", invoiceId)
    .eq("business_id", businessId)
    .maybeSingle();

  const { error: linesError } = await supabase
    .from("invoice_lines")
    .delete()
    .eq("invoice_id", invoiceId)
    .eq("business_id", businessId);

  if (linesError) throw linesError;

  const { error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", invoiceId)
    .eq("business_id", businessId);

  if (error) throw error;

  if (existing?.customer_id) {
    await syncCustomerInvoicesWithPayments(businessId, existing.customer_id);
  }

  window.dispatchEvent(new Event("amrit-jal-invoices-updated"));
  return true;
}

const invoiceService = {
  getNextInvoiceNumber,
  createInvoice,
  getInvoices,
  getInvoiceById,
  getCustomerInvoices,
  updateInvoice,
  deleteInvoice,
  syncCustomerInvoicesWithPayments,
};

export default invoiceService;

import { supabase } from "../../../lib/supabase";

const TABLE = "events";

async function getBusinessId() {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData?.user) {
    throw new Error("Please sign in to continue.");
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", authData.user.id)
    .maybeSingle();

  if (error) throw error;

  if (!business?.id) {
    throw new Error("Business profile not found.");
  }

  return business.id;
}

const numeric = (value) => Number(value || 0);

function normalizeEvent(row) {
  const delivered = numeric(row.delivered);
  const received = numeric(row.received);
  const customerAddress =
    row.customers?.address ||
    row.customers?.area ||
    row.customer_address ||
    "";

  return {
    id: row.id,
    customerId: row.customer_id,
    customerName:
      row.customers?.name ||
      row.customer_name ||
      "Unknown customer",
    customerPhone:
      row.customers?.phone ||
      row.customer_phone ||
      "",
    customerAddress,
    eventName: row.event_name || "",
    eventAddress: row.event_address || customerAddress,
    sameAsCustomerAddress:
      row.same_as_customer_address ??
      (!row.event_address || row.event_address === customerAddress),
    agentEnabled: row.agent_enabled ?? true,
    ratePerJar:
      row.rate_per_jar !== null && row.rate_per_jar !== undefined
        ? Number(row.rate_per_jar)
        : "",
    startOn: row.start_on,
    endOn: row.end_on,
    status: row.status || "pending",
    paymentStatus: row.payment_status || "pending",
    eventInvoice: numeric(row.event_invoice),
    dueAmount: numeric(row.due_amount),
    advanceAmount: numeric(row.advance_amount),
    eventPayment: numeric(row.event_payment),
    delivered,
    received,
    unreceived: Math.max(
      0,
      numeric(row.unreceived ?? delivered - received)
    ),
    notes: row.notes || "",
    createdAt: row.created_at,
  };
}

/**
 * Ensures a valid customer_id exists and syncs edited customer
 * name, phone, and address back to the customers table.
 */
async function resolveAndSyncCustomer(businessId, input) {
  const cleanName = String(input.customerName || "").trim();
  const cleanPhone = String(input.customerPhone || "")
    .replace(/\D/g, "")
    .slice(0, 10);
  const cleanAddress = String(input.customerAddress || "").trim();

  let customerId = input.customerId || null;

  // 1. If existing customerId is provided, sync updated contact details
  if (customerId) {
    if (cleanName) {
      const customerUpdates = {
        name: cleanName,
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        ...(cleanAddress ? { address: cleanAddress } : {}),
      };

      const { error: updateErr } = await supabase
        .from("customers")
        .update(customerUpdates)
        .eq("id", customerId)
        .eq("business_id", businessId);

      if (updateErr) {
        console.warn("Customer profile sync warning:", updateErr.message);
      }
    }
    return customerId;
  }

  // 2. Try matching by phone number within the same business
  if (cleanPhone) {
    const { data: existingByPhone } = await supabase
      .from("customers")
      .select("id")
      .eq("business_id", businessId)
      .eq("phone", cleanPhone)
      .maybeSingle();

    if (existingByPhone?.id) {
      customerId = existingByPhone.id;

      if (cleanName || cleanAddress) {
        await supabase
          .from("customers")
          .update({
            ...(cleanName ? { name: cleanName } : {}),
            ...(cleanAddress ? { address: cleanAddress } : {}),
          })
          .eq("id", customerId)
          .eq("business_id", businessId);
      }

      return customerId;
    }
  }

  // 3. Create a new customer record if not found
  if (!cleanName) {
    throw new Error("Customer name is required.");
  }

  const { data: createdCustomer, error: createErr } = await supabase
    .from("customers")
    .insert({
      business_id: businessId,
      name: cleanName,
      phone: cleanPhone || null,
      address: cleanAddress || null,
    })
    .select("id")
    .single();

  if (createErr) throw createErr;

  return createdCustomer.id;
}

const eventService = {
  // GET CUSTOMERS
  async getCustomers() {
    const businessId = await getBusinessId();

    const { data, error } = await supabase
      .from("customers")
      .select("id, name, phone, address, area")
      .eq("business_id", businessId)
      .order("name");

    if (error) throw error;

    return data || [];
  },

  // GET ALL EVENTS
  async getAll() {
    const businessId = await getBusinessId();

    const { data, error } = await supabase
      .from(TABLE)
      .select(`
        id,
        business_id,
        customer_id,
        event_name,
        event_address,
        same_as_customer_address,
        agent_enabled,
        rate_per_jar,
        start_on,
        end_on,
        status,
        payment_status,
        event_invoice,
        due_amount,
        advance_amount,
        event_payment,
        delivered,
        received,
        unreceived,
        notes,
        created_at,
        customers(name, phone, address, area)
      `)
      .eq("business_id", businessId)
      .order("start_on", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []).map(normalizeEvent);
  },

  // CREATE EVENT
  async create(input) {
    const businessId = await getBusinessId();
    const customerId = await resolveAndSyncCustomer(businessId, input);

    const delivered = numeric(input.delivered);
    const received = numeric(input.received);
    const eventAddress = (
      input.sameAsCustomerAddress
        ? input.customerAddress
        : input.eventAddress || input.customerAddress
    )?.trim() || null;

    const payload = {
      business_id: businessId,
      customer_id: customerId,
      event_name: input.eventName.trim(),
      event_address: eventAddress,
      same_as_customer_address: Boolean(input.sameAsCustomerAddress ?? true),
      agent_enabled: Boolean(input.agentEnabled ?? true),
      rate_per_jar:
        input.ratePerJar === "" ||
        input.ratePerJar === null ||
        input.ratePerJar === undefined
          ? null
          : numeric(input.ratePerJar),
      start_on: input.startOn,
      end_on: input.endOn,
      status: input.status || "pending",
      payment_status: input.paymentStatus || "pending",
      event_invoice: numeric(input.eventInvoice),
      due_amount: numeric(input.dueAmount),
      advance_amount: numeric(input.advanceAmount),
      event_payment: numeric(input.eventPayment),
      delivered,
      received,
      unreceived: Math.max(0, delivered - received),
      notes: input.notes?.trim() || null,
    };

    const { data, error } = await supabase
      .from(TABLE)
      .insert(payload)
      .select("id")
      .single();

    if (error) throw error;

    return data;
  },

  // UPDATE EVENT
  async update(id, input) {
    const businessId = await getBusinessId();
    const customerId = await resolveAndSyncCustomer(businessId, input);

    const eventAddress = (
      input.sameAsCustomerAddress
        ? input.customerAddress
        : input.eventAddress || input.customerAddress
    )?.trim() || null;

    const payload = {
      customer_id: customerId,
      event_name: input.eventName.trim(),
      event_address: eventAddress,
      same_as_customer_address: Boolean(input.sameAsCustomerAddress ?? true),
      agent_enabled: Boolean(input.agentEnabled ?? true),
      rate_per_jar:
        input.ratePerJar === "" ||
        input.ratePerJar === null ||
        input.ratePerJar === undefined
          ? null
          : numeric(input.ratePerJar),
      start_on: input.startOn,
      end_on: input.endOn,
    };

    if (input.status !== undefined) {
      payload.status = input.status;
    }

    if (input.paymentStatus !== undefined) {
      payload.payment_status = input.paymentStatus;
    }

    if (input.eventInvoice !== undefined) {
      payload.event_invoice = numeric(input.eventInvoice);
    }

    if (input.dueAmount !== undefined) {
      payload.due_amount = numeric(input.dueAmount);
    }

    if (input.advanceAmount !== undefined) {
      payload.advance_amount = numeric(input.advanceAmount);
    }

    if (input.eventPayment !== undefined) {
      payload.event_payment = numeric(input.eventPayment);
    }

    if (input.delivered !== undefined || input.received !== undefined) {
      const delivered = numeric(input.delivered);
      const received = numeric(input.received);
      payload.delivered = delivered;
      payload.received = received;
      payload.unreceived = Math.max(0, delivered - received);
    }

    if (input.notes !== undefined) {
      payload.notes = input.notes?.trim() || null;
    }

    const { error } = await supabase
      .from(TABLE)
      .update(payload)
      .eq("id", id)
      .eq("business_id", businessId);

    if (error) throw error;
  },

  // DELETE EVENT + RELATED RECORDS
  async remove(id) {
    if (!id) {
      throw new Error("Event ID is required.");
    }

    const { data, error } = await supabase.rpc(
      "delete_event_with_related_records",
      {
        p_event_id: id,
      }
    );

    if (error) throw error;

    if (!data?.success) {
      throw new Error(
        data?.message || "Event could not be deleted."
      );
    }

    return data;
  },
};

export default eventService;

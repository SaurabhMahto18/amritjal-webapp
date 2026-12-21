import { supabase } from "../../../lib/supabase/client";
import { getCurrentBusinessId } from "../../auth/services/businessAccessService";
import { customerService } from "../../customers/services/customerService";

const TABLES = {
  logs: "whatsapp_message_logs",
  customers: "customers",
  deliveries: "deliveries",
  payments: "payments",
  jars: "jar_transactions",
  businesses: "businesses",
};

const today = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export function normalizeWhatsAppPhone(rawPhone) {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return digits;
}

export function buildWhatsAppUrl(phone, message) {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) return "";
  return `https://wa.me{normalized}?text=${encodeURIComponent(message || "")}`;
}

export const whatsappService = {
  async getBusinessProfile() {
    const businessId = await getCurrentBusinessId();
    const { data, error } = await supabase
      .from(TABLES.businesses)
      .select("id, name, phone, address")
      .eq("id", businessId)
      .maybeSingle();

    if (error) throw error;
    return data || { id: businessId, name: "Amrit Jal" };
  },

  async getAudienceSummary() {
    const businessId = await getCurrentBusinessId();
    const currentDate = today();

    const [
      customers,
      deliveriesRes,
      paymentsRes,
      jarsRes,
      todayLogsRes,
    ] = await Promise.all([
      customerService.getAll(),
      supabase
        .from(TABLES.deliveries)
        .select("id, customer_id, delivery_date, amount, jar_quantity, jars_received, delivery_shift, status")
        .eq("business_id", businessId),
      supabase
        .from(TABLES.payments)
        .select("customer_id, amount")
        .eq("business_id", businessId),
      supabase
        .from(TABLES.jars)
        .select("customer_id, movement_type, quantity")
        .eq("business_id", businessId),
      supabase
        .from(TABLES.logs)
        .select("*")
        .eq("business_id", businessId)
        .gte("sent_at", `${currentDate}T00:00:00`)
        .order("sent_at", { ascending: false }),
    ]);

    for (const res of [deliveriesRes, paymentsRes, jarsRes, todayLogsRes]) {
      if (res.error) throw res.error;
    }

    const activeCustomers = (customers || []).filter(
      (c) => c.status !== "inactive"
    );

    // 1. Financial balances per customer
    const billedMap = new Map();
    const todayDeliveryMap = new Map();

    for (const d of deliveriesRes.data || []) {
      const status = String(d.status || "").toLowerCase();
      if (status === "cancelled") continue;

      billedMap.set(
        d.customer_id,
        (billedMap.get(d.customer_id) || 0) + Number(d.amount || 0)
      );

      if (String(d.delivery_date || "").slice(0, 10) === currentDate) {
        const prev = todayDeliveryMap.get(d.customer_id) || {
          delivered: 0,
          received: 0,
          amount: 0,
          shifts: [],
        };
        prev.delivered += Number(d.jar_quantity || 0);
        prev.received += Number(d.jars_received || 0);
        prev.amount += Number(d.amount || 0);
        if (d.delivery_shift && !prev.shifts.includes(d.delivery_shift)) {
          prev.shifts.push(d.delivery_shift);
        }
        todayDeliveryMap.set(d.customer_id, prev);
      }
    }

    const paidMap = new Map();
    for (const p of paymentsRes.data || []) {
      paidMap.set(
        p.customer_id,
        (paidMap.get(p.customer_id) || 0) + Number(p.amount || 0)
      );
    }

    // 2. Due returnable jars per customer
    const dueJarsMap = new Map();
    for (const j of jarsRes.data || []) {
      const qty = Number(j.quantity || 0);
      const current = dueJarsMap.get(j.customer_id) || 0;
      if (j.movement_type === "delivered") {
        dueJarsMap.set(j.customer_id, current + qty);
      } else if (j.movement_type === "returned") {
        dueJarsMap.set(j.customer_id, current - qty);
      }
    }

    // 3. Sent today map
    const sentTodayByCustomer = new Map();
    for (const log of todayLogsRes.data || []) {
      const list = sentTodayByCustomer.get(log.customer_id) || [];
      list.push(log);
      sentTodayByCustomer.set(log.customer_id, list);
    }

    const enrichedCustomers = activeCustomers.map((customer) => {
      const opening = Number(customer.openingBalance || 0);
      const totalBilled = billedMap.get(customer.id) || 0;
      const totalPaid = paidMap.get(customer.id) || 0;
      const netAmount = opening + totalBilled - totalPaid;

      const dueAmount = Math.max(0, Number(netAmount.toFixed(2)));
      const advanceAmount = Math.max(0, Number((-netAmount).toFixed(2)));
      const dueJars = Math.max(0, dueJarsMap.get(customer.id) || 0);
      const todayDelivery = todayDeliveryMap.get(customer.id) || null;
      const sentLogs = sentTodayByCustomer.get(customer.id) || [];
      const whatsappPhone = normalizeWhatsAppPhone(
        customer.billingPhone || customer.phone
      );

      return {
        ...customer,
        whatsappPhone,
        hasValidPhone: whatsappPhone.length >= 10,
        dueAmount,
        advanceAmount,
        dueJars,
        todayDelivery,
        sentTodayCount: sentLogs.length,
        lastSentToday: sentLogs[0] || null,
      };
    });

    return {
      customers: enrichedCustomers,
      todayLogs: todayLogsRes.data || [],
    };
  },

  async logMessageSent({
    customerId,
    phone,
    templateKey,
    messageText,
    channel = "wa_click_to_chat",
  }) {
    const businessId = await getCurrentBusinessId();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const { data, error } = await supabase
      .from(TABLES.logs)
      .insert({
        business_id: businessId,
        customer_id: customerId,
        phone: normalizeWhatsAppPhone(phone),
        template_key: templateKey || "custom",
        message_text: messageText,
        channel,
        status: "sent",
        sent_by: session?.user?.id || null,
      })
      .select("*")
      .single();

    if (error) throw error;
    return data;
  },

  async getRecentLogs(limit = 30) {
    const businessId = await getCurrentBusinessId();
    const { data, error } = await supabase
      .from(TABLES.logs)
      .select(`
        id,
        customer_id,
        phone,
        template_key,
        message_text,
        channel,
        status,
        sent_at,
        customers(name, code, area)
      `)
      .eq("business_id", businessId)
      .order("sent_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },
};

export default whatsappService;

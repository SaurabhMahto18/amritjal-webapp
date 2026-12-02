
import { supabase } from "../../../lib/supabase";

async function getCurrentBusiness() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;

  if (!user) {
    throw new Error("Please log in to access support.");
  }

  const { data: business, error } = await supabase
    .from("businesses")
    .select("id, name")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!business?.id) {
    throw new Error("No business is linked to this account.");
  }

  return {
    user,
    business,
  };
}

async function verifyTicketOwnership(ticketId, businessId) {
  if (!ticketId) {
    throw new Error("Ticket ID is required.");
  }

  const { data, error } = await supabase
    .from("support_tickets")
    .select("id")
    .eq("id", ticketId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error("Support ticket not found.");
  }

  return data;
}

export const supportService = {
  // ==========================================
  // GET BUSINESS SUPPORT TICKETS
  // ==========================================

  async getTickets() {
    const { business } = await getCurrentBusiness();

    const { data, error } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("business_id", business.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) throw error;

    return data || [];
  },

  // ==========================================
  // GET TICKET CONVERSATION
  // ==========================================

  async getTicketMessages(ticketId) {
    const { business } = await getCurrentBusiness();

    await verifyTicketOwnership(ticketId, business.id);

    const { data, error } = await supabase
      .from("support_ticket_messages")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", {
        ascending: true,
      });

    if (error) throw error;

    return data || [];
  },

  // ==========================================
  // CREATE SUPPORT TICKET
  // ==========================================

  async createTicket(values) {
    const { business } = await getCurrentBusiness();

    const subject = String(values?.subject || "").trim();
    const description = String(values?.description || "").trim();
    const category = String(values?.category || "").trim();
    const priority = String(values?.priority || "medium").trim();

    if (!subject) {
      throw new Error("Ticket subject is required.");
    }

    if (!description) {
      throw new Error("Ticket description is required.");
    }

    const allowedCategories = [
      "general",
      "billing",
      "subscription",
      "technical",
      "account",
      "feature_request",
      "other",
    ];

    const allowedPriorities = [
      "low",
      "medium",
      "high",
      "urgent",
    ];

    if (!allowedCategories.includes(category)) {
      throw new Error("Please select a valid ticket category.");
    }

    if (!allowedPriorities.includes(priority)) {
      throw new Error("Please select a valid ticket priority.");
    }

    if (subject.length > 150) {
      throw new Error("Subject cannot exceed 150 characters.");
    }

    if (description.length > 5000) {
      throw new Error("Description cannot exceed 5000 characters.");
    }

    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        business_id: business.id,
        subject,
        description,
        category,
        priority,
        status: "open",
      })
      .select("*")
      .single();

    if (error) throw error;

    return data;
  },

  // ==========================================
  // SEND BUSINESS REPLY
  // ==========================================

  async sendReply(ticketId, message) {
    const { user, business } = await getCurrentBusiness();

    await verifyTicketOwnership(ticketId, business.id);

    const cleanMessage = String(message || "").trim();

    if (!cleanMessage) {
      throw new Error("Reply message cannot be empty.");
    }

    if (cleanMessage.length > 5000) {
      throw new Error("Reply cannot exceed 5000 characters.");
    }

    const { data, error } = await supabase
      .from("support_ticket_messages")
      .insert({
        ticket_id: ticketId,
        sender_id: user.id,
        sender_role: "business",
        message: cleanMessage,
      })
      .select("*")
      .single();

    if (error) throw error;

    return data;
  },
};

export default supportService;


import { useCallback, useEffect, useState } from "react";
import { supportService } from "../services/supportService";

export function useSupportTickets() {
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replying, setReplying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTickets = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await supportService.getTickets();
      setTickets(Array.isArray(data) ? data : []);

      return data;
    } catch (err) {
      setError(err?.message || "Unable to load support tickets.");
      throw err;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const openTicket = useCallback(async (ticket) => {
    if (!ticket?.id) return;

    setSelectedTicket(ticket);
    setMessages([]);
    setError("");
    setSuccess("");
    setDetailLoading(true);

    try {
      const data = await supportService.getTicketMessages(ticket.id);
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.message || "Unable to load ticket conversation.");
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeTicket = useCallback(() => {
    setSelectedTicket(null);
    setMessages([]);
    setError("");
    setSuccess("");
  }, []);

  const createTicket = useCallback(async (values) => {
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const createdTicket = await supportService.createTicket(values);

      setSuccess("Your support ticket has been submitted.");

      await loadTickets({ silent: true });

      return createdTicket;
    } catch (err) {
      setError(err?.message || "Unable to create support ticket.");
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, [loadTickets]);

  const sendReply = useCallback(async (message) => {
    if (!selectedTicket?.id) {
      throw new Error("Please select a support ticket.");
    }

    try {
      setReplying(true);
      setError("");
      setSuccess("");

      await supportService.sendReply(selectedTicket.id, message);

      const [updatedMessages, updatedTickets] = await Promise.all([
        supportService.getTicketMessages(selectedTicket.id),
        supportService.getTickets(),
      ]);

      setMessages(Array.isArray(updatedMessages) ? updatedMessages : []);
      setTickets(Array.isArray(updatedTickets) ? updatedTickets : []);

      const updatedTicket = updatedTickets?.find(
        (ticket) => ticket.id === selectedTicket.id
      );

      if (updatedTicket) {
        setSelectedTicket(updatedTicket);
      }

      setSuccess("Your reply has been sent.");
    } catch (err) {
      setError(err?.message || "Unable to send your reply.");
      throw err;
    } finally {
      setReplying(false);
    }
  }, [selectedTicket]);

  const clearMessages = useCallback(() => {
    setError("");
    setSuccess("");
  }, []);

  useEffect(() => {
    loadTickets().catch(() => {});
  }, [loadTickets]);

  return {
    tickets,
    selectedTicket,
    messages,

    loading,
    detailLoading,
    submitting,
    replying,
    refreshing,

    error,
    success,

    loadTickets,
    openTicket,
    closeTicket,
    createTicket,
    sendReply,
    clearMessages,
  };
}

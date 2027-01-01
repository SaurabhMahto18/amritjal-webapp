import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CreditCard,
  Info,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  ReceiptText,
  RefreshCw,
  Share2,
  Truck,
  UserRound,
} from "lucide-react";

import useEvents from "../hooks/useEvents";

import EventBookingTab from "../components/tabs/EventBookingTab";
import EventDeliveryTab from "../components/tabs/EventDeliveryTab";
import EventPaymentTab from "../components/tabs/EventPaymentTab";
import EventInvoicesTab from "../components/tabs/EventInvoicesTab";
import EventInfoTab from "../components/tabs/EventInfoTab";
import EventBookingModal from "../components/EventBookingModal";

import deliveryService from "../../deliveries/services/deliveryService";

const TABS = [
  { id: "booking", label: "Booking", icon: Package },
  { id: "delivery", label: "Delivery", icon: Truck },
  { id: "payment", label: "Payment", icon: CreditCard },
  { id: "invoices", label: "Invoices", icon: ReceiptText },
  { id: "details", label: "Details", icon: Info },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "Date not set";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export default function EventDetailsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { eventId } = useParams();
  const navigate = useNavigate();

  const { events = [], customers = [], loading, error } = useEvents();

  const [activeTab, setActiveTab] = useState("booking");

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);

  const [bookings, setBookings] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState("");
  const [savingBooking, setSavingBooking] = useState(false);

  /* ---------------------------------------------
     Current event & customer details
  --------------------------------------------- */

  const event = useMemo(
    () => events.find((item) => String(item.id) === String(eventId)),
    [events, eventId]
  );

  const customer = useMemo(
    () =>
      customers.find(
        (item) =>
          String(item.id) === String(event?.customerId || event?.customer_id)
      ),
    [customers, event]
  );

  const customerName =
    event?.customerName ||
    event?.customer_name ||
    customer?.name ||
    "Customer";

  const customerPhone =
    event?.customerPhone || event?.customer_phone || customer?.phone || "";

  const address =
    event?.eventAddress ||
    event?.event_address ||
    event?.customerAddress ||
    customer?.address ||
    customer?.area ||
    "Address not added";

  const eventName = event?.eventName || event?.event_name || "Event";
  const eventDate =
    event?.eventDate || event?.event_date || event?.date || "";

  const bookingStats = useMemo(() => {
    const totalAmount = bookings.reduce(
      (sum, b) => sum + Number(b.amount || b.totalAmount || 0),
      0
    );
    const confirmedCount = bookings.filter(
      (b) => String(b.status || "").toLowerCase() === "confirmed"
    ).length;
    return {
      count: bookings.length,
      confirmedCount,
      totalAmount,
    };
  }, [bookings]);

  /* ---------------------------------------------
     Load event-specific bookings & employees
  --------------------------------------------- */

  const loadBookings = useCallback(async () => {
    if (!event?.id) return;

    setRecordsLoading(true);
    setRecordsError("");

    try {
      const deliveryRows = await deliveryService.getAll({
        eventId: event.id,
      });

      setBookings(deliveryRows || []);
      return deliveryRows || [];
    } catch (err) {
      setRecordsError(err?.message || "Unable to load event bookings.");
      throw err;
    } finally {
      setRecordsLoading(false);
    }
  }, [event?.id]);

  const loadEmployees = useCallback(async () => {
    try {
      const rows = await deliveryService.getEmployees();
      setEmployees(rows || []);
    } catch (err) {
      setRecordsError(err?.message || "Unable to load employees.");
    }
  }, []);

  useEffect(() => {
    if (!event?.id) return;

    void loadBookings().catch(() => {});
    void loadEmployees();
  }, [event?.id, loadBookings, loadEmployees]);

  /* ---------------------------------------------
     SEO metadata
  --------------------------------------------- */

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.content;
    const previousRobots = robotsMeta?.content;

    document.title = `${eventName} | Event Details | JalVyapar`;

    if (descriptionMeta) {
      descriptionMeta.content = `Manage bookings, deliveries, payments and details for ${eventName}.`;
    }
    if (robotsMeta) {
      robotsMeta.content = "noindex, nofollow, noarchive";
    }

    return () => {
      document.title = previousTitle;
      if (descriptionMeta && previousDescription !== undefined) {
        descriptionMeta.content = previousDescription;
      }
      if (robotsMeta && previousRobots !== undefined) {
        robotsMeta.content = previousRobots;
      }
    };
  }, [eventName]);

  /* ---------------------------------------------
     Quick Share & Contact Helpers
  --------------------------------------------- */

  const cleanPhone = String(customerPhone || "").replace(/\D/g, "");
  const whatsappNumber =
    cleanPhone.length === 10
      ? `91${cleanPhone}`
      : cleanPhone.length > 10
      ? cleanPhone
      : "";

  const handleShareEventSummary = () => {
    const summaryText = [
      `*Amrit Jal — Event Order Summary*`,
      `Event: *${eventName}*`,
      `Customer: ${customerName}${customerPhone ? ` (${customerPhone})` : ""}`,
      eventDate ? `Date: ${formatDate(eventDate)}` : "",
      `Venue: ${address}`,
      `Bookings: ${bookingStats.count} (${formatCurrency(
        bookingStats.totalAmount
      )})`,
    ]
      .filter(Boolean)
      .join("\n");

    const url = whatsappNumber
      ? `https://wa.me{whatsappNumber}?text=${encodeURIComponent(summaryText)}`
      : `https://wa.me{encodeURIComponent(summaryText)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  /* ---------------------------------------------
     Booking modal & CRUD actions
  --------------------------------------------- */

  const openCreateBooking = useCallback(() => {
    setEditingBooking(null);
    setRecordsError("");
    setBookingModalOpen(true);
  }, []);

  const openEditBooking = useCallback((booking) => {
    setEditingBooking(booking);
    setRecordsError("");
    setBookingModalOpen(true);
  }, []);

  const closeBookingModal = useCallback(() => {
    if (savingBooking) return;
    setBookingModalOpen(false);
    setEditingBooking(null);
  }, [savingBooking]);

  const handleSaveBooking = useCallback(
    async (payload) => {
      if (!event?.id) {
        throw new Error("Event not found.");
      }

      setSavingBooking(true);
      setRecordsError("");

      try {
        if (editingBooking?.id) {
          await deliveryService.update(editingBooking.id, {
            ...payload,
            eventId: event.id,
          });
        } else {
          await deliveryService.create({
            ...payload,
            eventId: event.id,
          });
        }

        setBookingModalOpen(false);
        setEditingBooking(null);
        await loadBookings();
      } catch (err) {
        setRecordsError(err?.message || "Unable to save event booking.");
        throw err;
      } finally {
        setSavingBooking(false);
      }
    },
    [event?.id, editingBooking, loadBookings]
  );

  const handleConfirmBooking = useCallback(
    async (booking) => {
      if (!booking?.id) {
        throw new Error("Booking ID is missing.");
      }

      setRecordsError("");

      try {
        await deliveryService.confirmEventBooking(booking.id);
        await loadBookings();
        return true;
      } catch (err) {
        setRecordsError(err?.message || "Unable to confirm this booking.");
        throw err;
      }
    },
    [loadBookings]
  );

  const handleDeleteBooking = useCallback(async (booking) => {
    if (!booking?.id) {
      throw new Error("Booking ID is missing.");
    }

    setRecordsError("");

    try {
      await deliveryService.delete(booking.id);
      setBookings((previous) =>
        previous.filter((item) => item.id !== booking.id)
      );
      return true;
    } catch (err) {
      setRecordsError(err?.message || "Unable to delete this booking.");
      throw err;
    }
  }, []);

  /* ---------------------------------------------
     Loading & Not Found states
  --------------------------------------------- */

  if (loading && !event) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#FAF9F5]">
        <div className="flex items-center gap-2.5 text-xs font-semibold text-[#20223A] sm:text-sm">
          <RefreshCw size={18} className="animate-spin text-[#4F46E5]" />
          <span>{amritStaticT("Loading event workspace...")}</span>
        </div>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF9F5] px-5 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
          <CalendarDays size={28} />
        </div>

        <h1 className="mt-3.5 text-lg font-extrabold text-[#20223A]">{amritStaticT("Event not found")}</h1>

        <p className="mt-1 max-w-xs text-xs text-slate-500 sm:text-sm">
          This event may have been removed or is no longer available.
        </p>

        <button
          type="button"
          onClick={() => navigate("/events")}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] sm:text-sm"
        >
          <ArrowLeft size={16} />{amritStaticT("Back to Events")}</button>
      </main>
    );
  }

  /* ---------------------------------------------
     Tab content
  --------------------------------------------- */

  const content = {
    booking: (
      <div className="space-y-3">
        {recordsError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{recordsError}</span>
          </div>
        )}

        <EventBookingTab
          event={event}
          bookings={bookings}
          loading={recordsLoading}
          onAddBooking={openCreateBooking}
          onEditBooking={openEditBooking}
          onDeleteBooking={handleDeleteBooking}
          onConfirmBooking={handleConfirmBooking}
        />
      </div>
    ),

    delivery: (
      <EventDeliveryTab
        event={event}
        customer={customer}
        bookings={bookings}
        loading={recordsLoading}
        error={recordsError}
        onRefresh={loadBookings}
      />
    ),

    payment: <EventPaymentTab event={event} customer={customer} />,

    invoices: <EventInvoicesTab event={event} customer={customer} />,

    details: (
      <EventInfoTab
        event={event}
        customer={customer}
        customers={customers}
      />
    ),
  };

  return (
    <main className="min-h-[100dvh] bg-[#FAF9F5] text-[#20223A]">
      <div className="mx-auto max-w-6xl space-y-3 px-2.5 pt-2.5 pb-[calc(92px+env(safe-area-inset-bottom))] sm:space-y-4 sm:px-6 sm:pt-5 sm:pb-10">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Compact Executive Event Banner */}
        <section data-aj-mobile-summary className="overflow-hidden rounded-2xl border border-[#20223A]/15 bg-[#20223A] text-white shadow-sm">
          <div className="p-3.5 sm:p-5">
            {/* Top Row: Back + Quick Actions */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigate("/events")}
                className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                <ArrowLeft size={14} />
                <span>{amritStaticT("Events")}</span>
              </button>

              <div className="flex items-center gap-1.5">
                {customerPhone && (
                  <a
                    href={`tel:${customerPhone}`}
                    aria-label={amritStaticT("Call customer")}
                    title={amritStaticT("Call customer")}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
                  >
                    <Phone size={13} className="text-indigo-200" />
                    <span className="hidden sm:inline">Call</span>
                  </a>
                )}

                {whatsappNumber && (
                  <a
                    href={`https://wa.me{whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={amritStaticT("WhatsApp customer")}
                    title={amritStaticT("Chat on WhatsApp")}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                  >
                    <MessageCircle size={13} />
                    <span className="hidden sm:inline">{amritStaticT("WhatsApp")}</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleShareEventSummary}
                  title={amritStaticT("Share event summary")}
                  className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 text-xs font-semibold text-indigo-100 transition hover:bg-white/15"
                >
                  <Share2 size={13} />
                  <span className="hidden sm:inline">Share</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateBooking}
                  className="inline-flex h-8.5 items-center gap-1 rounded-xl bg-[#4F46E5] px-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#4338CA]"
                >
                  <Plus size={14} />
                  <span>Add Booking</span>
                </button>
              </div>
            </div>

            {/* Event Identity & Live Metrics */}
            <div className="mt-3 flex flex-col justify-between gap-3 sm:mt-4 sm:flex-row sm:items-end">
              <div className="min-w-0">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                  {eventName}
                </h1>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1 font-medium text-white">
                    <UserRound size={13} className="text-indigo-300" />
                    {customerName}
                  </span>

                  {eventDate && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} className="text-indigo-300" />
                      {formatDate(eventDate)}
                    </span>
                  )}

                  <span className="inline-flex max-w-full items-center gap-1 truncate">
                    <MapPin size={13} className="shrink-0 text-indigo-300" />
                    <span className="truncate">{address}</span>
                  </span>
                </div>
              </div>

              {/* Compact Order Value Pill */}
              <div className="flex shrink-0 items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/10 px-3 py-2 sm:justify-end">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                    Bookings
                  </p>
                  <p className="text-xs font-extrabold tabular-nums text-white sm:text-sm">
                    {bookingStats.count} Order{bookingStats.count === 1 ? "" : "s"}
                  </p>
                </div>

                <div className="h-6 w-px bg-white/15" />

                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                    Order Value
                  </p>
                  <p className="text-sm font-extrabold tabular-nums text-emerald-400 sm:text-base">
                    {formatCurrency(bookingStats.totalAmount)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Desktop Pill Navigation */}
        <nav
          className="hidden rounded-2xl border border-[#E6E3DC] bg-white p-1.5 shadow-2xs sm:block"
          aria-label={amritStaticT("Event navigation")}
        >
          <div className="flex items-center gap-1.5">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition ${
                    active
                      ? "bg-[#4F46E5] text-white shadow-xs"
                      : "text-slate-600 hover:bg-[#FAF9F5] hover:text-[#20223A]"
                  }`}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                  {id === "booking" && bookingStats.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-indigo-50 text-[#4F46E5]"
                      }`}
                    >
                      {bookingStats.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Active Tab Content */}
        <section key={activeTab} className="min-w-0">
          {content[activeTab]}
        </section>
      </div>

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E3DC] bg-white/95 px-1.5 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(32,34,58,0.08)] backdrop-blur-md sm:hidden"
        aria-label={amritStaticT("Event navigation")}
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-bold transition touch-manipulation ${
                  active
                    ? "bg-indigo-50/80 text-[#4F46E5]"
                    : "text-slate-500 hover:text-[#20223A]"
                }`}
              >
                <span
                  className={`flex size-7 items-center justify-center rounded-lg ${
                    active ? "bg-[#4F46E5] text-white" : ""
                  }`}
                >
                  <Icon size={16} strokeWidth={active ? 2.4 : 2} />
                </span>

                <span>{label}</span>

                {id === "booking" && bookingStats.count > 0 && (
                  <span className="absolute top-1 right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#20223A] px-1 text-[9px] font-extrabold text-white">
                    {bookingStats.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Event Booking Modal */}
      <EventBookingModal
        open={bookingModalOpen}
        event={event}
        customers={customers}
        employees={employees}
        initialData={editingBooking}
        submitLabel={editingBooking ? "Update Booking" : "Create Booking"}
        onClose={closeBookingModal}
        onSubmit={handleSaveBooking}
      />
    </main>
  );
}

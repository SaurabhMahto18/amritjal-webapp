import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  CalendarDays,
  Package,
  Phone,
  UserRound,
  X,
} from "lucide-react";

import EventBookingForm from "./EventBookingForm";

export default function EventBookingModal({
  open,
  event,
  customers = [],
  employees = [],
  initialData = null,
  submitLabel,
  onClose,
  onSubmit,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(e) {
      if (e.key === "Escape") {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open || !event) return null;

  const isEditing = Boolean(initialData?.id);

  const customerId = event.customerId || event.customer_id || "";

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(customerId)
  );

  const customerName =
    selectedCustomer?.name ||
    event.customerName ||
    event.customer_name ||
    "Event Customer";

  const customerPhone =
    selectedCustomer?.phone ||
    event.customerPhone ||
    event.customer_phone ||
    "";

  const eventName = event.eventName || event.event_name || "Event";

  const handleSubmit = async (payload) => {
    await onSubmit({
      ...payload,
      customerId,
      eventId: event.id,
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-booking-title"
        className="flex h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl"
      >
        {/* Executive Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 bg-[#20223A] px-3.5 py-3 text-white sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label={amritStaticT("Back to event")}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/15 touch-manipulation sm:hidden"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="hidden size-9.5 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white sm:flex">
              <Package size={18} />
            </div>

            <div className="min-w-0">
              <h2
                id="event-booking-title"
                className="truncate text-base font-extrabold tracking-tight sm:text-lg"
              >
                {isEditing ? amritStaticT("Edit Order Booking") : amritStaticT("Create Order Booking")}
              </h2>

              <p className="flex items-center gap-1.5 truncate text-[11px] text-indigo-200 sm:text-xs">
                <CalendarDays size={12} className="shrink-0" />
                <span className="truncate">{eventName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close modal")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white touch-manipulation"
          >
            <X size={18} />
          </button>
        </header>

        {/* Compact Customer Summary Strip */}
        <div className="shrink-0 border-b border-[#E6E3DC] bg-[#FAF9F5] px-3.5 py-2.5 sm:px-5">
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E6E3DC] bg-white px-3 py-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5]">
                <UserRound size={16} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                  {customerName}
                </p>

                {customerPhone ? (
                  <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Phone size={11} className="text-emerald-600" />
                    <span>{customerPhone}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400">Event customer</p>
                )}
              </div>
            </div>

            <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#4F46E5] ring-1 ring-indigo-200/70">
              {isEditing ? "Editing" : "New Order"}
            </span>
          </div>
        </div>

        {/* Dedicated Event Booking Form */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <EventBookingForm
            key={`${event.id}-${initialData?.id || "new"}`}
            event={event}
            customers={customers}
            employees={employees}
            initialData={initialData}
            submitLabel={submitLabel}
            onCancel={onClose}
            onSubmit={handleSubmit}
          />
        </div>
      </section>
    </div>,
    document.body
  );
}

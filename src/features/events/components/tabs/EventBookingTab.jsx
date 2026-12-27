import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";
import { useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";

const formatDate = (value) => {
  if (!value) return "Date not available";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getBookingTime = (booking) =>
  booking?.bookingTime || booking?.booking_time || booking?.time || "";

const formatTime = (value) => {
  if (!value) return "Time not set";
  const [hours, minutes] = String(value).split(":");

  if (
    !Number.isInteger(Number(hours)) ||
    !Number.isInteger(Number(minutes))
  ) {
    return "Time not set";
  }

  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const isConfirmed = (booking) =>
  String(booking?.status || "").toLowerCase() === "confirmed";

function BookingCard({ booking, onEdit, onDelete, onConfirm }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [offset, setOffset] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmedLocally, setConfirmedLocally] = useState(false);
  const [error, setError] = useState("");

  const touchStart = useRef(null);

  const items = booking.items || [];

  const productCount = items.reduce(
    (sum, item) =>
      sum + Number(item.quantity ?? item.quantity_delivered ?? 0),
    0
  );

  const bookingTotal =
    Number(booking.amount ?? booking.totalAmount ?? 0) ||
    items.reduce(
      (sum, item) =>
        sum +
        Number(item.quantity ?? item.quantity_delivered ?? 0) *
          Number(item.unitPrice ?? item.unit_price ?? 0),
      0
    );

  const title =
    booking.bookingTitle ||
    booking.eventName ||
    items[0]?.productName ||
    items[0]?.product_name ||
    "Event Jar Booking";

  const bookingTime = getBookingTime(booking);
  const staffName = booking.deliveryPerson || booking.deliveredByName || "";
  const confirmed = isConfirmed(booking) || confirmedLocally;

  function handleTouchStart(e) {
    touchStart.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStart.current === null) return;
    const difference = touchStart.current - e.changedTouches[0].clientX;

    if (difference > 55) setOffset(76);
    if (difference < -40) setOffset(0);

    touchStart.current = null;
  }

  async function handleDelete() {
    const message = confirmed
      ? "This booking is confirmed. Are you sure you want to delete it?"
      : "Are you sure you want to delete this booking?";

    if (!window.confirm(message)) return;

    setDeleting(true);
    setError("");

    try {
      if (typeof onDelete !== "function") {
        throw new Error("Delete handler is not connected.");
      }

      await onDelete(booking);
      setOffset(0);
    } catch (err) {
      setError(err?.message || "Unable to delete booking.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleConfirmBooking() {
    if (confirmed || confirming || deleting) return;

    setConfirming(true);
    setError("");

    try {
      if (typeof onConfirm !== "function") {
        throw new Error(
          "Booking confirmation handler is not connected. Please check the parent component."
        );
      }

      await onConfirm(booking);
      setConfirmedLocally(true);
    } catch (err) {
      setError(err?.message || "Unable to confirm booking.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
      {/* Mobile Swipe Delete Background */}
      <div className="absolute inset-y-0 right-0 flex w-[76px] items-center justify-center bg-rose-600 sm:hidden">
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting || confirming}
          aria-label={amritStaticT("Delete booking")}
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-white disabled:opacity-60"
        >
          {deleting ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Trash2 size={18} />
          )}
          <span className="text-[11px] font-bold">
            {deleting ? amritStaticT("Deleting") : amritStaticT("Delete")}
          </span>
        </button>
      </div>

      {/* Main Card Surface */}
      <article
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(-${offset}px)`,
          transition: "transform 180ms ease",
        }}
        className="relative z-10 bg-white p-3.5 sm:p-4"
      >
        <div className="flex items-start justify-between gap-3">
          {/* Left: Icon + Title + Badges */}
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
              <Package size={21} />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#20223A] px-1 text-[10px] font-extrabold text-white">
                {items.length || 1}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h4 className="truncate text-sm font-extrabold text-[#20223A] sm:text-base">
                  {title}
                </h4>

                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    confirmed
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                      : "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                  }`}
                >
                  {confirmed && <CheckCircle2 size={11} />}
                  {confirmed ? "Confirmed" : amritStaticT("Pending")}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-[#20223A]">
                  <Clock3 size={12} className="text-[#4F46E5]" />
                  {formatTime(bookingTime)}
                </span>

                <span>•</span>

                <span className="font-medium">
                  {productCount} unit{productCount === 1 ? "" : "s"}
                </span>

                {staffName && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <UserRound size={12} className="text-slate-400" />
                      {staffName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Amount + Action Buttons */}
          <div className="flex shrink-0 flex-col items-end gap-2">
            {bookingTotal > 0 && (
              <span className="text-sm font-extrabold tabular-nums text-emerald-700 sm:text-base">
                {formatCurrency(bookingTotal)}
              </span>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit?.(booking)}
                disabled={confirming || deleting}
                aria-label={`Edit ${title}`}
                className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 text-xs font-semibold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50 touch-manipulation"
              >
                <Pencil size={13} />
                <span>{amritStaticT("Edit")}</span>
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={confirming || deleting}
                aria-label={`Delete ${title}`}
                className="hidden h-8.5 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50 sm:inline-flex"
              >
                {deleting ? (
                  <LoaderCircle size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                <span>{amritStaticT("Delete")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Itemized Product Pills */}
        {items.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E6E3DC]/70 pt-2.5">
            {items.map((item, idx) => {
              const name =
                item.productName || item.product_name || "Product";
              const qty = Number(
                item.quantity ?? item.quantity_delivered ?? 0
              );
              return (
                <span
                  key={item.id || `${name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-semibold text-[#20223A]"
                >
                  <span>{name}</span>
                  <span className="rounded bg-indigo-100/80 px-1.5 py-0.2 text-[10px] font-extrabold text-[#4F46E5]">
                    ×{qty}
                  </span>
                </span>
              );
            })}
          </div>
        )}

        {/* Confirmation Error */}
        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Confirm Action or Confirmed Footer */}
        {!confirmed ? (
          <div className="mt-3 border-t border-[#E6E3DC] pt-3">
            <button
              type="button"
              onClick={handleConfirmBooking}
              disabled={confirming || deleting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 touch-manipulation sm:text-sm"
            >
              {confirming ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}
              <span>
                {confirming ? "Confirming Booking..." : "Confirm Booking"}
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-800">
            <CheckCircle2 size={13} className="shrink-0 text-emerald-600" />
            <span>
              Confirmed · Record actual jar movement in the Delivery tab
            </span>
          </div>
        )}
      </article>
    </div>
  );
}

export default function EventBookingTab({
  event,
  bookings = [],
  loading = false,
  onAddBooking,
  onEditBooking,
  onDeleteBooking,
  onConfirmBooking,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const groupedBookings = bookings.reduce((groups, booking) => {
    const date =
      booking.date ||
      booking.delivery_date ||
      event?.startOn ||
      event?.start_on ||
      "";

    if (!groups[date]) groups[date] = [];
    groups[date].push(booking);

    return groups;
  }, {});

  const dates = Object.keys(groupedBookings).sort();

  return (
    <div className="space-y-4">
      {/* Compact Header Bar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E3DC] bg-white px-3.5 py-3 shadow-2xs sm:px-5">
        <div>
          <h2 className="text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Order Bookings")}</h2>
          <p className="text-[11px] text-slate-500 sm:text-xs">
            {bookings.length} scheduled booking
            {bookings.length === 1 ? "" : "s"} for this event
          </p>
        </div>

        <button
          type="button"
          onClick={onAddBooking}
          className="hidden h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] sm:inline-flex sm:text-sm"
        >
          <Plus size={16} />
          <span>Add Booking</span>
        </button>
      </div>

      {/* Booking List */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E6E3DC] bg-white py-14 text-xs font-semibold text-slate-500 sm:text-sm">
          <LoaderCircle size={18} className="animate-spin text-[#4F46E5]" />
          <span>{amritStaticT("Loading bookings...")}</span>
        </div>
      ) : dates.length ? (
        <div className="space-y-5">
          {dates.map((date) => (
            <section key={date} className="space-y-2.5">
              <div className="flex items-center gap-2 px-1">
                <CalendarDays size={14} className="text-[#4F46E5]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A]">
                  {formatDate(date)}
                </h3>
                <span className="rounded-full bg-indigo-50 px-2 py-0.2 text-[10px] font-bold text-[#4F46E5]">
                  {groupedBookings[date].length}
                </span>
              </div>

              <div className="space-y-3">
                {groupedBookings[date].map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onEdit={onEditBooking}
                    onDelete={onDeleteBooking}
                    onConfirm={onConfirmBooking}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6E3DC] bg-white px-5 py-14 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
            <Package size={28} />
          </span>

          <h3 className="mt-3.5 text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("No bookings added yet")}</h3>

          <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
            Create the first order booking to schedule water jars and staff for
            this event.
          </p>

          <button
            type="button"
            onClick={onAddBooking}
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] sm:text-sm"
          >
            <Plus size={16} />
            <span>Create Booking</span>
          </button>
        </div>
      )}

      {/* Mobile Floating Add Booking Button (Positioned above EventDetailsPage bottom nav) */}
      <button
        type="button"
        onClick={onAddBooking}
        aria-label={amritStaticT("Add booking")}
        className="fixed bottom-[calc(82px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-12 items-center gap-1.5 rounded-full bg-[#4F46E5] px-4.5 text-xs font-bold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 touch-manipulation sm:hidden"
      >
        <Plus size={18} strokeWidth={2.5} />
        <span>New Booking</span>
      </button>
    </div>
  );
}

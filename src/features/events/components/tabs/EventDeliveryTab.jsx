import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Droplets,
  LoaderCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Truck,
} from "lucide-react";

import { supabase } from "../../../../lib/supabase/client";
import deliveryService from "../../../deliveries/services/deliveryService";
import { jarService } from "../../../jars/services/jarService";

/* ---------------------------------------------
   Helpers
--------------------------------------------- */

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function getBookingDate(booking) {
  return booking?.date || booking?.delivery_date || "";
}

function getItemProductId(item) {
  return String(item?.productId || item?.product_id || "");
}

function isConfirmed(booking) {
  return String(booking?.status || "").toLowerCase() === "confirmed";
}

function isLegacyAutomaticTransaction(transaction) {
  return [
    "Delivery recorded",
    "Jar return recorded with delivery",
  ].includes(String(transaction?.notes || "").trim());
}

const QUICK_QTY = [5, 10, 20, 50];

const inputClass =
  "min-h-[44px] w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

function Field({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

/* ---------------------------------------------
   Main Component
--------------------------------------------- */

export default function EventDeliveryTab({
  event,
  bookings = [],
  loading: bookingsLoading = false,
  error: parentError = "",
  onRefresh,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [screen, setScreen] = useState("transactions");
  const [editingTx, setEditingTx] = useState(null);

  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedDate, setSelectedDate] = useState(today());
  const [quantity, setQuantity] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /* ---------------------------------------------
     Confirmed bookings only
  --------------------------------------------- */

  const confirmedBookings = useMemo(
    () => (bookings || []).filter(isConfirmed),
    [bookings]
  );

  const confirmedBookingIds = useMemo(
    () => confirmedBookings.map((booking) => booking.id).filter(Boolean),
    [confirmedBookings]
  );

  /* ---------------------------------------------
     Load actual transactions
  --------------------------------------------- */

  const loadData = useCallback(async () => {
    if (!event?.id) return;

    setLoading(true);
    setError("");

    try {
      const [eventResult, productRows] = await Promise.all([
        supabase
          .from("events")
          .select("id, business_id, customer_id")
          .eq("id", event.id)
          .single(),

        deliveryService.getProducts(),
      ]);

      if (eventResult.error) {
        throw eventResult.error;
      }

      const currentBusinessId = eventResult.data?.business_id;

      if (!currentBusinessId) {
        throw new Error("Business information not found for this event.");
      }

      setProducts(productRows || []);

      if (!confirmedBookingIds.length) {
        setTransactions([]);
        return;
      }

      const { data, error: transactionError } = await supabase
        .from("jar_transactions")
        .select(
          `
          id,
          business_id,
          customer_id,
          product_id,
          delivery_id,
          movement_type,
          quantity,
          transaction_date,
          created_at,
          notes
        `
        )
        .eq("business_id", currentBusinessId)
        .in("delivery_id", confirmedBookingIds)
        .order("created_at", { ascending: false });

      if (transactionError) {
        throw transactionError;
      }

      const actualTransactions = (data || []).filter(
        (transaction) => !isLegacyAutomaticTransaction(transaction)
      );

      setTransactions(actualTransactions);
    } catch (err) {
      setError(err?.message || "Unable to load event jar transactions.");
    } finally {
      setLoading(false);
    }
  }, [event?.id, confirmedBookingIds]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setEditingTx(null);
    setSelectedBookingId("");
    setSelectedProductId("");
    setQuantity("");
    setSelectedDate(today());
    setScreen("transactions");
    setError("");
    setSuccess("");
  }, [event?.id]);

  /* ---------------------------------------------
     Maps
  --------------------------------------------- */

  const bookingMap = useMemo(
    () =>
      new Map(
        confirmedBookings.map((booking) => [String(booking.id), booking])
      ),
    [confirmedBookings]
  );

  const productMap = useMemo(
    () =>
      new Map(products.map((product) => [String(product.id), product])),
    [products]
  );

  /* ---------------------------------------------
     Actual transaction totals
  --------------------------------------------- */

  const deliveredTotal = useMemo(
    () =>
      transactions
        .filter((tx) => tx.movement_type === "delivered")
        .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0),
    [transactions]
  );

  const receivedTotal = useMemo(
    () =>
      transactions
        .filter((tx) => tx.movement_type === "returned")
        .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0),
    [transactions]
  );

  const unreceivedTotal = Math.max(0, deliveredTotal - receivedTotal);

  /* ---------------------------------------------
     Selected booking & returnable products
  --------------------------------------------- */

  const selectedBooking = confirmedBookings.find(
    (booking) => String(booking.id) === String(selectedBookingId)
  );

  const selectedBookingItems = useMemo(() => {
    if (!selectedBooking) return [];

    return (selectedBooking.items || [])
      .map((item) => {
        const productId = getItemProductId(item);
        const product = productMap.get(productId);

        return {
          ...item,
          productId,
          product,
        };
      })
      .filter((item) => item.product?.is_returnable_jar);
  }, [selectedBooking, productMap]);

  const selectedDatesBookings = useMemo(
    () =>
      confirmedBookings.filter(
        (booking) => getBookingDate(booking) === selectedDate
      ),
    [confirmedBookings, selectedDate]
  );

  const receivedEligibleItems = useMemo(() => {
    if (!selectedBooking) return [];

    return selectedBookingItems
      .map((item) => {
        const delivered = transactions
          .filter(
            (tx) =>
              String(tx.delivery_id) === String(selectedBooking.id) &&
              String(tx.product_id) === String(item.productId) &&
              tx.movement_type === "delivered"
          )
          .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);

        // Exclude the currently edited returned transaction so its own quantity can be re-entered
        const received = transactions
          .filter(
            (tx) =>
              String(tx.id) !== String(editingTx?.id || "") &&
              String(tx.delivery_id) === String(selectedBooking.id) &&
              String(tx.product_id) === String(item.productId) &&
              tx.movement_type === "returned"
          )
          .reduce((sum, tx) => sum + Number(tx.quantity || 0), 0);

        return {
          ...item,
          outstanding: Math.max(0, delivered - received),
        };
      })
      .filter((item) => item.outstanding > 0);
  }, [selectedBooking, selectedBookingItems, transactions, editingTx?.id]);

  const selectedEligibleItem = useMemo(
    () =>
      receivedEligibleItems.find(
        (item) => String(item.productId) === String(selectedProductId)
      ),
    [receivedEligibleItems, selectedProductId]
  );

  /* ---------------------------------------------
     Transaction history
  --------------------------------------------- */

  const history = useMemo(
    () =>
      [...transactions].sort((a, b) => {
        const first = new Date(a.created_at || a.transaction_date).getTime();
        const second = new Date(b.created_at || b.transaction_date).getTime();
        return second - first;
      }),
    [transactions]
  );

  /* ---------------------------------------------
     Form actions (Create, Edit, Delete)
  --------------------------------------------- */

  function resetForm() {
    setEditingTx(null);
    setSelectedBookingId("");
    setSelectedProductId("");
    setQuantity("");
    setError("");
    setSuccess("");
  }

  function openForm(type) {
    resetForm();
    setSelectedDate(today());
    if (confirmedBookings.length === 1) {
      const onlyBooking = confirmedBookings[0];
      setSelectedBookingId(String(onlyBooking.id));
      if (getBookingDate(onlyBooking)) {
        setSelectedDate(getBookingDate(onlyBooking));
      }
    }
    setScreen(type);
  }

  function openEditTransaction(tx) {
    const isDelivered = tx.movement_type === "delivered";
    setError("");
    setSuccess("");
    setEditingTx(tx);
    setSelectedBookingId(String(tx.delivery_id || ""));
    setSelectedProductId(String(tx.product_id || ""));
    setQuantity(String(tx.quantity || ""));
    setSelectedDate(
      String(tx.transaction_date || "").slice(0, 10) || today()
    );
    setScreen(isDelivered ? "delivered" : "received");
  }

    async function handleDeleteTransaction(tx) {
    if (!tx?.id) return;

    const productName =
      productMap.get(String(tx.product_id))?.name || "Jar Product";
    const label = tx.movement_type === "delivered" ? "Delivered" : "Received";

    const confirmed = window.confirm(
      `Delete this ${label.toLowerCase()} movement (${tx.quantity} × ${productName})? Stock and event jar totals will be recalculated.`
    );

    if (!confirmed) return;

    setDeletingId(tx.id);
    setError("");
    setSuccess("");

    try {
      let query = supabase
        .from("jar_transactions")
        .delete()
        .eq("id", tx.id);

      if (tx.business_id) {
        query = query.eq("business_id", tx.business_id);
      }

      const { error: delError } = await query;
      if (delError) throw delError;

      window.dispatchEvent(new Event("amrit-jal-jars-updated"));
      await loadData();

      if (typeof onRefresh === "function") {
        await onRefresh();
      }

      setSuccess(`${label} jar movement deleted.`);
    } catch (err) {
      setError(err?.message || "Unable to delete jar transaction.");
    } finally {
      setDeletingId("");
    }
  }


  function stepQuantity(delta) {
    const current = Math.max(0, Math.floor(Number(quantity) || 0));
    const maxAllowed =
      screen === "received" && selectedEligibleItem
        ? selectedEligibleItem.outstanding
        : Infinity;
    const next = Math.min(maxAllowed, Math.max(1, current + delta));
    setQuantity(String(next));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedBooking) {
      setError("Please select a confirmed booking slot.");
      return;
    }

    if (!isConfirmed(selectedBooking)) {
      setError("Only confirmed bookings can have jar movements.");
      return;
    }

    if (!selectedProductId) {
      setError("Please select a product.");
      return;
    }

    const qty = Number(quantity);

    if (!Number.isInteger(qty) || qty <= 0) {
      setError("Please enter a valid whole jar quantity.");
      return;
    }

    const product = productMap.get(String(selectedProductId));

    if (!product?.is_returnable_jar) {
      setError("Please select a valid returnable jar product.");
      return;
    }

    const movementType = screen === "delivered" ? "delivered" : "returned";

    if (movementType === "returned") {
      if (!selectedEligibleItem || qty > selectedEligibleItem.outstanding) {
        setError(
          `Received quantity cannot exceed the outstanding ${
            selectedEligibleItem?.outstanding || 0
          } jars.`
        );
        return;
      }
    }

    setSaving(true);

    try {
      const txDate =
        selectedDate ||
        (movementType === "delivered"
          ? getBookingDate(selectedBooking) || today()
          : today());

      if (editingTx?.id) {
        // Update existing movement record
        const { error: updateError } = await supabase
          .from("jar_transactions")
          .update({
            delivery_id: selectedBooking.id,
            product_id: selectedProductId,
            movement_type: movementType,
            quantity: qty,
            transaction_date: txDate,
          })
          .eq("id", editingTx.id);

        if (updateError) throw updateError;
      } else {
        await deliveryService.addEventJarTransaction({
          deliveryId: selectedBooking.id,
          productId: selectedProductId,
          movementType,
          quantity: qty,
          transactionDate:
            movementType === "delivered"
              ? getBookingDate(selectedBooking) || selectedDate
              : selectedDate,
          notes:
            movementType === "delivered"
              ? "Actual delivered jars recorded from event delivery section"
              : "Actual received jars recorded from event delivery section",
        });
      }

      setSuccess(
        editingTx?.id
          ? "Jar movement updated successfully."
          : movementType === "delivered"
          ? "Delivered jar movement saved successfully."
          : "Received jar movement saved successfully."
      );

      window.dispatchEvent(new Event("amrit-jal-jars-updated"));

      await loadData();

      if (typeof onRefresh === "function") {
        await onRefresh();
      }

      resetForm();
      setScreen("transactions");
    } catch (err) {
      setError(err?.message || "Unable to save jar transaction.");
    } finally {
      setSaving(false);
    }
  }

  /* ---------------------------------------------
     Form View (Add / Edit Delivered or Received)
  --------------------------------------------- */

  if (screen === "delivered" || screen === "received") {
    const deliveredScreen = screen === "delivered";
    const isEditing = Boolean(editingTx?.id);
    const availableProducts = deliveredScreen
      ? selectedBookingItems
      : receivedEligibleItems;

    return (
      <div className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
        {/* Form Header */}
        <header className="flex items-center justify-between gap-3 bg-[#20223A] px-4 py-3.5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setScreen("transactions");
                resetForm();
              }}
              aria-label={amritStaticT("Go back")}
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/15 touch-manipulation"
            >
              <ArrowLeft size={18} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold tracking-tight sm:text-lg">
                {isEditing
                  ? deliveredScreen
                    ? amritStaticT("Edit Delivered Jars")
                    : amritStaticT("Edit Received Jars")
                  : deliveredScreen
                  ? amritStaticT("Record Delivered Jars")
                  : amritStaticT("Record Received Jars")}
              </h2>
              <p className="truncate text-[11px] text-indigo-200 sm:text-xs">
                {event?.eventName || event?.event_name || "Event jar movement"}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
              deliveredScreen
                ? "bg-[#4F46E5] text-white"
                : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30"
            }`}
          >
            {deliveredScreen ? "Outward" : "Return"}
          </span>
        </header>

        <form id="event-jar-transaction-form" onSubmit={handleSubmit}>
          <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-6">
            {(error || parentError) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
              >
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error || parentError}</span>
              </div>
            )}

            {/* Step 1: Select Date or Confirmed Booking */}
            <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-4">
              {deliveredScreen || isEditing ? (
                <Field label={amritStaticT("1. Confirmed Booking Slot *")}>
                  <select
                    value={selectedBookingId}
                    disabled={isEditing}
                    onChange={(e) => {
                      const bookingId = e.target.value;
                      const booking = confirmedBookings.find(
                        (item) => String(item.id) === String(bookingId)
                      );

                      setSelectedBookingId(bookingId);
                      setSelectedProductId("");
                      setQuantity("");

                      if (booking && getBookingDate(booking)) {
                        setSelectedDate(getBookingDate(booking));
                      }
                    }}
                    className={inputClass}
                  >
                    <option value="">Choose confirmed booking slot...</option>
                    {confirmedBookings.map((booking) => (
                      <option key={booking.id} value={booking.id}>
                        {formatDate(getBookingDate(booking))} ·{" "}
                        {booking.shift || "Booking"} ·{" "}
                        {booking.customerName || "Customer"}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <div className="space-y-3">
                  <Field label={amritStaticT("1. Select Return Date *")}>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedBookingId("");
                        setSelectedProductId("");
                        setQuantity("");
                      }}
                      className={inputClass}
                    />
                  </Field>

                  {selectedDatesBookings.length === 0 ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                      <Droplets size={17} className="shrink-0 text-amber-600" />
                      <span>
                        No confirmed booking found on {formatDate(selectedDate)}.
                        Try selecting the event booking date above.
                      </span>
                    </div>
                  ) : (
                    <Field label={amritStaticT("Select Confirmed Booking *")}>
                      <select
                        value={selectedBookingId}
                        onChange={(e) => {
                          setSelectedBookingId(e.target.value);
                          setSelectedProductId("");
                          setQuantity("");
                        }}
                        className={inputClass}
                      >
                        <option value="">Choose booking slot...</option>
                        {selectedDatesBookings.map((booking) => (
                          <option key={booking.id} value={booking.id}>
                            {booking.customerName || "Customer"} ·{" "}
                            {booking.shift || "Booking"}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: Product & Quantity */}
            {selectedBookingId && selectedBooking && (
              <div className="space-y-4 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-4">
                <div className="flex items-center justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                      Confirmed Slot
                    </p>
                    <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                      {selectedBooking.customerName || "Customer"} ·{" "}
                      {formatDate(getBookingDate(selectedBooking))}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2 py-1 text-[11px] font-bold capitalize text-[#20223A] ring-1 ring-[#E6E3DC]">
                    {selectedBooking.shift || "Booking"}
                  </span>
                </div>

                {availableProducts.length > 0 ? (
                  <Field label={amritStaticT("2. Returnable Jar Product *")}>
                    <select
                      value={selectedProductId}
                      disabled={isEditing}
                      onChange={(e) => {
                        setSelectedProductId(e.target.value);
                        setQuantity("");
                      }}
                      className={inputClass}
                    >
                      <option value="">Choose jar product...</option>
                      {availableProducts.map((item) => (
                        <option key={item.productId} value={item.productId}>
                          {item.product?.name || "Jar product"}
                          {!deliveredScreen
                            ? ` (Max returnable: ${item.outstanding})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#E6E3DC] bg-white p-4 text-center text-xs font-medium text-slate-500">
                    {deliveredScreen
                      ? "No returnable jar products found in this booking."
                      : "All delivered jars for this booking have already been received."}
                  </div>
                )}

                {!deliveredScreen && selectedEligibleItem && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                    <span>
                      Max returnable: {selectedEligibleItem.outstanding}{" " + amritStaticT("jars")}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity(String(selectedEligibleItem.outstanding))
                      }
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >{amritStaticT("Receive All (")}{selectedEligibleItem.outstanding})
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Jar Quantity with Steppers */}
                  <div>
                    <label className={labelClass}>{amritStaticT("3. Jar Quantity *")}</label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!selectedProductId || saving}
                        onClick={() => stepQuantity(-1)}
                        aria-label={amritStaticT("Decrease jar quantity")}
                        className="flex size-[44px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-40 touch-manipulation"
                      >
                        <Minus size={16} />
                      </button>

                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="0"
                        className={`${inputClass} text-center text-base font-extrabold tabular-nums`}
                        disabled={!selectedProductId || saving}
                      />

                      <button
                        type="button"
                        disabled={!selectedProductId || saving}
                        onClick={() => stepQuantity(1)}
                        aria-label={amritStaticT("Increase jar quantity")}
                        className="flex size-[44px] shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-40 touch-manipulation"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {/* Quick Chips */}
                    {selectedProductId && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {QUICK_QTY.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setQuantity(String(preset))}
                            className="rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Transaction Date */}
                  <Field label={amritStaticT("Transaction Date")}>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      disabled={saving}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="sticky bottom-0 z-10 flex gap-2.5 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={() => {
                if (isEditing) {
                  resetForm();
                  setScreen("transactions");
                } else {
                  resetForm();
                }
              }}
              disabled={saving}
              className="min-h-[44px] flex-1 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-semibold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50 touch-manipulation sm:flex-none sm:text-sm"
            >
              {isEditing ? amritStaticT("Cancel") : amritStaticT("Reset")}
            </button>

            <button
              type="submit"
              disabled={saving || !selectedProductId || !quantity}
              className={`inline-flex min-h-[44px] flex-[1.6] items-center justify-center gap-2 rounded-xl px-6 text-xs font-bold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation sm:flex-none sm:text-sm ${
                deliveredScreen
                  ? "bg-[#4F46E5] hover:bg-[#4338CA]"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}
              <span>
                {saving
                  ? amritStaticT("Saving...")
                  : isEditing
                  ? amritStaticT("Update Movement")
                  : deliveredScreen
                  ? amritStaticT("Save Delivered Jars")
                  : amritStaticT("Save Received Jars")}
              </span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* ---------------------------------------------
     Main Transaction Ledger Screen
  --------------------------------------------- */

  return (
    <div className="space-y-4">
      {(error || parentError) && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error || parentError}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 sm:text-sm"
        >
          <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* 3-Card Summary Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">{amritStaticT("Delivered")}</p>
            <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5] sm:size-8">
              <Truck size={15} />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-[#20223A] sm:text-2xl">
            {deliveredTotal}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
            Total jars sent
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">{amritStaticT("Received")}</p>
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 sm:size-8">
              <RotateCcw size={15} />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-emerald-700 sm:text-2xl">
            {receivedTotal}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
            Empty jars returned
          </p>
        </div>

        <div className="rounded-2xl border border-[#20223A] bg-[#20223A] p-3 text-white shadow-sm sm:p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200 sm:text-xs">{amritStaticT("Pending")}</p>
            <span className="flex size-7 items-center justify-center rounded-lg bg-white/10 text-amber-300 sm:size-8">
              <Package size={15} />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold tabular-nums text-amber-400 sm:text-2xl">
            {unreceivedTotal}
          </p>
          <p className="mt-0.5 hidden text-[11px] text-slate-300 sm:block">
            Unreceived balance
          </p>
        </div>
      </div>

      {/* Action Buttons Bar (Inline on Desktop, Fixed Dock on Mobile) */}
      <div className="fixed inset-x-0 bottom-[calc(70px+env(safe-area-inset-bottom))] z-30 border-t border-[#E6E3DC] bg-white/95 px-3 py-2 shadow-[0_-4px_16px_rgba(32,34,58,0.06)] backdrop-blur-md sm:static sm:rounded-2xl sm:border sm:bg-white sm:p-3.5 sm:shadow-2xs">
        <div className="flex items-center justify-between gap-2.5">
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-[#20223A]">{amritStaticT("Record Physical Jar Movement")}</p>
            <p className="text-[11px] text-slate-500">
              Log jars delivered to venue or empty jars collected back
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <button
              type="button"
              onClick={() => openForm("delivered")}
              disabled={confirmedBookings.length === 0}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation sm:px-4 sm:text-sm"
            >
              <Plus size={15} />
              <span>Add Delivered</span>
            </button>

            <button
              type="button"
              onClick={() => openForm("received")}
              disabled={confirmedBookings.length === 0}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 touch-manipulation sm:px-4 sm:text-sm"
            >
              <Plus size={15} />
              <span>Add Received</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unconfirmed Notice */}
      {confirmedBookings.length === 0 && !bookingsLoading && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium leading-relaxed text-amber-900 sm:text-sm">
          No confirmed bookings yet. Confirm a booking in the{" "}
          <strong>Booking</strong> tab first before recording actual jar
          movements.
        </div>
      )}

      {/* Transaction History Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white pb-14 shadow-2xs sm:pb-0">
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 sm:px-5">
          <div>
            <h3 className="text-sm font-extrabold text-[#20223A]">{amritStaticT("Jar Movement History")}</h3>
            <p className="text-[11px] text-slate-500">
              {history.length} recorded movement{history.length === 1 ? "" : "s"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            aria-label={amritStaticT("Refresh transactions")}
            className="flex size-9 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin text-[#4F46E5]" : ""}
            />
          </button>
        </div>

        {loading || bookingsLoading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-xs font-semibold text-slate-500 sm:text-sm">
            <LoaderCircle size={18} className="animate-spin text-[#4F46E5]" />
            <span>{amritStaticT("Loading jar transactions...")}</span>
          </div>
        ) : history.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
              <Droplets size={28} />
            </div>

            <p className="mt-3 text-sm font-bold text-[#20223A]">
              No jar transactions recorded yet
            </p>

            <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
              Confirming a booking schedules the order. Use{" "}
              <strong>Add Delivered</strong> or <strong>Add Received</strong> to
              log actual physical jar counts.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E6E3DC]/70">
            {history.map((transaction) => {
              const delivered = transaction.movement_type === "delivered";
              const booking = bookingMap.get(String(transaction.delivery_id));
              const product = productMap.get(String(transaction.product_id));
              const isDeleting = String(deletingId) === String(transaction.id);

              return (
                <article
                  key={transaction.id}
                  className="p-3.5 transition hover:bg-[#FAF9F5]/70 sm:px-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                          delivered
                            ? "bg-indigo-50 text-[#4F46E5]"
                            : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {delivered ? (
                          <Truck size={18} />
                        ) : (
                          <RotateCcw size={18} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-[#20223A]">
                            {product?.name || "Jar Product"}
                          </p>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                              delivered
                                ? "bg-indigo-50 text-[#4F46E5]"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {delivered ? amritStaticT("Delivered") : amritStaticT("Received")}
                          </span>
                        </div>

                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {booking?.customerName || "Event Customer"}
                          {booking?.shift ? ` · ${booking.shift}` : ""}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                            <CalendarDays size={11} />
                            {formatDate(transaction.transaction_date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock3 size={11} />
                            {formatDateTime(transaction.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-base font-extrabold tabular-nums sm:text-lg ${
                          delivered ? "text-[#4F46E5]" : "text-emerald-700"
                        }`}
                      >
                        {delivered ? "+" : "−"}
                        {Number(transaction.quantity || 0)}
                      </p>
                      <p className="text-[10px] font-semibold uppercase text-slate-400">{amritStaticT("jars")}</p>
                    </div>
                  </div>

                  {/* Edit & Delete Row Actions */}
                  <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-[#E6E3DC]/60 pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditTransaction(transaction)}
                      disabled={isDeleting || Boolean(deletingId)}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 text-xs font-semibold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50 touch-manipulation"
                    >
                      <Pencil size={12} />
                      <span>{amritStaticT("Edit")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteTransaction(transaction)}
                      disabled={isDeleting || Boolean(deletingId)}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50 touch-manipulation"
                    >
                      {isDeleting ? (
                        <LoaderCircle size={12} className="animate-spin" />
                      ) : (
                        <Trash2 size={12} />
                      )}
                      <span>{isDeleting ? amritStaticT("Deleting...") : amritStaticT("Delete")}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

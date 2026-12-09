
import { useMemo, useState } from "react";
import CustomerDeliverySection from "./CustomerDeliverySection";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  Truck,
  Package,
  Inbox,
  AlertCircle,
  ShieldAlert,
  X,
  LoaderCircle,
} from "lucide-react";

const getCurrentMonth = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const dateKey = (value) => String(value || "").slice(0, 10);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${dateKey(value)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
};

const formatFullDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${dateKey(value)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatMonth = (value) => {
  if (!value) return "Select month";

  const [year, month] = value.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const shiftMonth = (value, amount) => {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + amount, 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
};

const getDate = (item) =>
  item.date || item.deliveryDate || item.delivery_date || "";

const getDelivered = (item) =>
  toNumber(
    item.delivered ??
      item.deliveredQty ??
      item.delivered_qty ??
      item.quantity
  );

const getReceived = (item) =>
  toNumber(
    item.received ??
      item.receivedQty ??
      item.received_qty ??
      item.returned
  );

const getBalance = (item) =>
  toNumber(
    item.balance ??
      item.balanceQty ??
      item.balance_qty ??
      getDelivered(item) - getReceived(item)
  );

const getProductName = (item) =>
  item.productName ||
  item.product_name ||
  item.product?.name ||
  "Product";

const getShift = (item) =>
  item.shift ||
  item.deliveryShift ||
  item.delivery_shift ||
  "Regular";

export default function CustomerMonthlyCardSection({
  customer,
  transactions = [],
  loading = false,
  error = "",
  onAddDelivery,
  onEditDelivery,
  onDeleteDelivery,
  onRefresh,
}) {
  const [month, setMonth] = useState(getCurrentMonth);
  const [expandedDates, setExpandedDates] = useState(() => new Set());
  const [createDeliveryDate, setCreateDeliveryDate] = useState("");
  const [editDeliveryDate, setEditDeliveryDate] = useState("");
  const [editDeliveryId, setEditDeliveryId] = useState("");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Normalize delivery records.
  const normalizedTransactions = useMemo(() => {
    const rows = [];

    (Array.isArray(transactions) ? transactions : []).forEach((record) => {
      const recordDate = getDate(record);

      if (Array.isArray(record.items) && record.items.length > 0) {
        record.items.forEach((item, index) => {
          const delivered = getDelivered(item);
          const received = getReceived(item);

          rows.push({
            ...item,

            id:
              item.id ||
              `${record.id || recordDate}-${item.productId || index}`,

            deliveryId: record.id,

            date: recordDate,

            shift: record.shift || item.shift || "Regular",

            time: record.time || item.time || "",

            delivered,
            received,

            balance: item.balance ?? delivered - received,

            productName: getProductName(item),
          });
        });
      } else {
        rows.push({
          ...record,
          deliveryId: record.deliveryId || record.id,
        });
      }
    });

    return rows;
  }, [transactions]);

  // Filter selected month.
  const monthlyTransactions = useMemo(
    () =>
      normalizedTransactions.filter((item) =>
        dateKey(getDate(item)).startsWith(month)
      ),
    [normalizedTransactions, month]
  );

  // Generate all calendar dates.
  const days = useMemo(() => {
    if (!month) return [];

    const [year, monthNumber] = month.split("-").map(Number);
    const count = new Date(year, monthNumber, 0).getDate();

    return Array.from({ length: count }, (_, index) => {
      const date = `${year}-${String(monthNumber).padStart(
        2,
        "0"
      )}-${String(index + 1).padStart(2, "0")}`;

      const entries = monthlyTransactions.filter(
        (item) => dateKey(getDate(item)) === date
      );

      return { date, entries };
    });
  }, [month, monthlyTransactions]);

  // Monthly totals.
  const totals = useMemo(
    () =>
      monthlyTransactions.reduce(
        (result, item) => ({
          delivered: result.delivered + getDelivered(item),
          received: result.received + getReceived(item),
          balance: result.balance + getBalance(item),
        }),
        {
          delivered: 0,
          received: 0,
          balance: 0,
        }
      ),
    [monthlyTransactions]
  );

  const changeMonth = (value) => {
    if (!value) return;

    setMonth(value);
    setExpandedDates(new Set());
  };

  const toggleDate = (date) => {
    setExpandedDates((current) => {
      const next = new Set(current);

      if (next.has(date)) {
        next.delete(date);
      } else {
        next.add(date);
      }

      return next;
    });
  };

  // Add delivery.
  const handleAdd = (date) => {
    if (!date) return;
    setEditDeliveryDate("");
    setEditDeliveryId("");
    setCreateDeliveryDate(date);
  };

  // Edit delivery.
  const handleEdit = (date, deliveryId = "") => {
    if (!date) return;
    setCreateDeliveryDate("");
    setEditDeliveryDate(date);
    setEditDeliveryId(deliveryId);
  };

  // Open delete confirmation.
  const openDeleteConfirmation = (item) => {
    if (!item?.deliveryId || !onDeleteDelivery) return;

    setDeleteError("");

    setDeleteTarget({
      deliveryId: item.deliveryId,
      date: getDate(item),
      shift: getShift(item),
      productName: getProductName(item),
    });
  };

  // Confirm and delete.
  const handleDelete = async () => {
    if (!deleteTarget?.deliveryId || !onDeleteDelivery || deleting) return;

    setDeleting(true);
    setDeleteError("");

    try {
      await onDeleteDelivery(deleteTarget.deliveryId);

      setExpandedDates((current) => {
        const next = new Set(current);
        next.delete(dateKey(deleteTarget.date));
        return next;
      });

      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(
        err?.message || "Unable to delete delivery. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  const closeDeleteConfirmation = () => {
    if (deleting) return;

    setDeleteTarget(null);
    setDeleteError("");
  };

  const monthStart = new Date(`${month}-01T00:00:00`);

  const monthEnd = new Date(
    monthStart.getFullYear(),
    monthStart.getMonth() + 1,
    0
  );

  const monthRange = `${monthStart.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  })} - ${monthEnd.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <div className="space-y-3">

      {/* Month selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeMonth(shiftMonth(month, -1))}
            aria-label="Previous month"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3">
            <CalendarDays size={16} className="shrink-0 text-teal-700" />

            <input
              type="month"
              value={month}
              onChange={(event) => changeMonth(event.target.value)}
              aria-label="Select month"
              className="h-9 min-w-0 w-full bg-transparent text-sm font-semibold text-slate-800 outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => changeMonth(shiftMonth(month, 1))}
            aria-label="Next month"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
          >
            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            onClick={() => changeMonth(getCurrentMonth())}
            aria-label="Current month"
            title="Current month"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-xs font-semibold text-slate-700">
            {formatMonth(month)}
          </p>

          <p className="text-[11px] text-slate-400">
            {monthlyTransactions.length} transactions
          </p>
        </div>
      </section>

      {/* Daily delivery report */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-3 sm:px-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Daily delivery report
            </h3>

            <p className="mt-0.5 text-[11px] text-slate-400">
              {monthRange}
            </p>
          </div>

          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-700">
            {monthlyTransactions.length} Entries
          </span>
        </div>

        {/* Monthly totals */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 bg-slate-50/70 p-2.5">

          <div className="rounded-lg bg-white px-2.5 py-2">
            <p className="flex items-center gap-1 text-[10px] text-slate-500">
              <Truck size={12} className="text-cyan-600" />
              Delivered
            </p>

            <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
              {totals.delivered}
            </p>
          </div>

          <div className="rounded-lg bg-white px-2.5 py-2">
            <p className="flex items-center gap-1 text-[10px] text-slate-500">
              <Package size={12} className="text-emerald-600" />
              Received
            </p>

            <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
              {totals.received}
            </p>
          </div>

          <div className="rounded-lg bg-white px-2.5 py-2">
            <p className="flex items-center gap-1 text-[10px] text-slate-500">
              <Inbox size={12} className="text-amber-600" />
              Balance
            </p>

            <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
              {totals.balance}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-11 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : error ? (
          <div className="flex items-start gap-2.5 p-5">
            <AlertCircle
              size={17}
              className="mt-0.5 shrink-0 text-rose-500"
            />

            <div>
              <p className="text-xs font-semibold text-slate-800">
                Unable to load deliveries
              </p>

              <p className="mt-1 text-xs text-rose-600">{error}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Table heading */}
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_repeat(3,minmax(0,0.48fr))_auto] items-center gap-1 bg-slate-50 px-2.5 py-2.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500 sm:px-4 sm:text-[10px]">
              <span>Date</span>
              <span className="text-center">Shift</span>
              <span className="text-center">DLVD</span>
              <span className="text-center">RCVD</span>
              <span className="text-center">Bal</span>
              <span className="text-center">Action</span>
            </div>

            <div className="divide-y divide-slate-100">
              {days.map(({ date, entries }) => {
                const expanded = expandedDates.has(date);
                const hasEntries = entries.length > 0;

                const delivered = entries.reduce(
                  (sum, item) => sum + getDelivered(item),
                  0
                );

                const received = entries.reduce(
                  (sum, item) => sum + getReceived(item),
                  0
                );

                const balance = entries.reduce(
                  (sum, item) => sum + getBalance(item),
                  0
                );

                return (
                  <div key={date}>

                    {/* Date row */}
                    <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_repeat(3,minmax(0,0.48fr))_auto] items-center gap-1 px-2.5 py-2 sm:px-4">

                      <button
                        type="button"
                        onClick={() => toggleDate(date)}
                        aria-expanded={expanded}
                        className="flex min-w-0 items-center gap-2 text-left"
                      >
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            hasEntries ? "bg-emerald-600" : "bg-red-600"
                          }`}
                        />

                        <span className="truncate text-[10px] font-medium text-slate-800 sm:text-xs">
                          {formatDate(date)}
                        </span>
                      </button>

                      <span className="flex flex-wrap items-center justify-center gap-0.5 text-center">
                        {hasEntries
                          ? [...new Set(entries.map(getShift))].map((value) => (
                              <span key={value} className="rounded-full bg-amber-50 px-1 py-0.5 text-[8px] font-semibold capitalize text-amber-700 sm:px-1.5 sm:text-[9px]">
                                {value}
                              </span>
                            ))
                          : <span className="text-[10px] text-slate-300">—</span>}
                      </span>

                      <span className="text-center text-[10px] font-medium text-slate-700 tabular-nums sm:text-xs">
                        {hasEntries ? delivered : "—"}
                      </span>

                      <span className="text-center text-[10px] font-medium text-emerald-700 tabular-nums sm:text-xs">
                        {hasEntries ? received : "—"}
                      </span>

                      <span className="text-center text-[10px] font-medium text-slate-700 tabular-nums sm:text-xs">
                        {hasEntries ? balance : "—"}
                      </span>

                      <div className="flex items-center justify-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleAdd(date)}
                          title="Add delivery"
                          aria-label={`Add delivery ${formatDate(date)}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-teal-700 transition hover:bg-teal-50"
                        >
                          <Plus size={16} />
                        </button>
                        {hasEntries && (
                          <button
                            type="button"
                            onClick={() => handleEdit(date, entries[0]?.deliveryId)}
                            title="Edit delivery"
                            aria-label={`Edit delivery ${formatDate(date)}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100"
                          >
                            <Pencil size={13} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleDate(date)}
                          aria-label={expanded ? "Collapse day" : "Expand day"}
                          aria-expanded={expanded}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                        >
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-200 ${
                              expanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Expanded delivery rows */}
                    {expanded && (
                      <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2.5 sm:px-5">

                        {!hasEntries ? (
                          <div className="flex items-center justify-between gap-2 py-1">
                            <p className="text-[11px] text-slate-500">
                              No delivery recorded.
                            </p>

                            <button
                              type="button"
                              onClick={() => handleAdd(date)}
                              disabled={!onAddDelivery}
                              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-teal-700 shadow-sm ring-1 ring-slate-200 hover:bg-teal-50 disabled:opacity-40"
                            >
                              <Plus size={12} />
                              Add delivery
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {entries.map((item, index) => {
                              const itemDelivered = getDelivered(item);
                              const itemReceived = getReceived(item);
                              const itemBalance = getBalance(item);

                              return (
                                <div
                                  key={item.id || `${date}-${index}`}
                                  className="grid grid-cols-[minmax(0,1.35fr)_repeat(3,minmax(0,0.5fr))_auto] items-center gap-1 rounded-lg border border-slate-100 bg-white px-2.5 py-2"
                                >
                                  {/* Product and shift */}
                                  <div className="flex min-w-0 items-center gap-2">
                                    <Package
                                      size={14}
                                      className="shrink-0 text-teal-600"
                                    />

                                    <div className="min-w-0">
                                      <p className="truncate text-[10px] font-semibold text-slate-800 sm:text-xs">
                                        {getProductName(item)}
                                      </p>

                                      <div className="mt-0.5">
                                        <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">
                                          {getShift(item)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <span className="text-center text-[10px] text-slate-700 tabular-nums sm:text-xs">
                                    {itemDelivered}
                                  </span>

                                  <span className="text-center text-[10px] text-emerald-700 tabular-nums sm:text-xs">
                                    {itemReceived}
                                  </span>

                                  <span className="text-center text-[10px] text-slate-700 tabular-nums sm:text-xs">
                                    {itemBalance}
                                  </span>

                                  {/* Actions */}
                                  <div className="flex items-center justify-end gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(date, item.deliveryId)}
                                      disabled={!onEditDelivery}
                                      title="Edit delivery"
                                      aria-label="Edit delivery"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-teal-700 transition hover:bg-teal-50 disabled:opacity-40"
                                    >
                                      <Pencil size={13} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDeleteConfirmation(item)
                                      }
                                      disabled={
                                        !onDeleteDelivery || !item.deliveryId
                                      }
                                      title="Delete delivery"
                                      aria-label="Delete delivery"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 disabled:opacity-40"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {monthlyTransactions.length === 0 && (
              <div className="px-4 py-7 text-center">
                <CalendarDays
                  size={22}
                  className="mx-auto text-slate-300"
                />

                <p className="mt-2 text-xs font-semibold text-slate-600">
                  No deliveries found
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  No records available for {formatMonth(month)}.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-3 py-2.5">
              <span className="text-[10px] text-slate-400">
                {monthRange}
              </span>

              <span className="text-[10px] font-medium text-slate-500">
                {monthlyTransactions.length} transactions
              </span>
            </div>
          </>
        )}
      </section>

      {/* Delivery form modal stays inside Monthly Card */}
      <CustomerDeliverySection
        customer={customer}
        deliveries={transactions}
        onRefresh={onRefresh}
        modalOnly
        createDeliveryDate={createDeliveryDate}
        onCreateDeliveryHandled={() => setCreateDeliveryDate("")}
        editDeliveryDate={editDeliveryDate}
        editDeliveryId={editDeliveryId}
        onEditDeliveryHandled={() => {
          setEditDeliveryDate("");
          setEditDeliveryId("");
        }}
      />

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeDeleteConfirmation();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-delivery-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Modal header */}
            <div className="flex items-start gap-3 border-b border-slate-100 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <ShieldAlert size={21} />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  id="delete-delivery-title"
                  className="text-base font-bold text-slate-900"
                >
                  Delete delivery?
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Are you sure you want to delete this delivery record?
                </p>
              </div>

              <button
                type="button"
                onClick={closeDeleteConfirmation}
                disabled={deleting}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </div>

            {/* Delivery information */}
            <div className="space-y-3 p-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Delivery date
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {formatFullDate(deleteTarget.date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Shift
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {deleteTarget.shift}
                    </p>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-200 pt-3">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                    Product
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {deleteTarget.productName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 p-3">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <p className="text-xs leading-5 text-rose-700">
                  This action cannot be undone. The delivery record will be
                  permanently deleted.
                </p>
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700"
                >
                  {deleteError}
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 p-4">
              <button
                type="button"
                onClick={closeDeleteConfirmation}
                disabled={deleting}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Delivery
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

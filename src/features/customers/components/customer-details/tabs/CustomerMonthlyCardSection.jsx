import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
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
  ArrowDownToLine,
  Sparkles,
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
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [month, setMonth] = useState(getCurrentMonth);
  const [dayFilter, setDayFilter] = useState("all");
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

  const activeDaysCount = useMemo(
    () => days.filter((d) => d.entries.length > 0).length,
    [days]
  );

  const visibleDays = useMemo(() => {
    if (dayFilter === "delivered") {
      return days.filter((d) => d.entries.length > 0);
    }
    if (dayFilter === "empty") {
      return days.filter((d) => d.entries.length === 0);
    }
    return days;
  }, [days, dayFilter]);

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

  const exportCsv = () => {
    if (!days.length) return;

    const headers = [
      "Date",
      "Shifts",
      "Delivered",
      "Received",
      "Balance",
      "Status",
    ];
    const rows = days.map(({ date, entries }) => {
      const dlvd = entries.reduce((sum, item) => sum + getDelivered(item), 0);
      const rcvd = entries.reduce((sum, item) => sum + getReceived(item), 0);
      const bal = entries.reduce((sum, item) => sum + getBalance(item), 0);
      const shifts = [...new Set(entries.map(getShift))].join(" / ");
      return [
        date,
        shifts || "—",
        dlvd,
        rcvd,
        bal,
        entries.length > 0 ? "Delivered" : "No Delivery",
      ];
    });

    const escapeCsv = (val) => {
      let text = String(val ?? "");
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `monthly-card-${month}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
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
  })} – ${monthEnd.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })}`;

  return (
    <section
      aria-labelledby="monthly-card-heading"
      className="min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK HERO HEADER & MONTH NAVIGATOR */}
      <header data-aj-mobile-toolbar className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                <Sparkles size={10} aria-hidden="true" />
                Monthly Delivery Card
              </span>

              <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                {activeDaysCount} / {days.length} Active Days
              </span>
            </div>

            <h2
              id="monthly-card-heading"
              className="mt-1.5 text-base sm:text-xl font-extrabold tracking-tight text-white"
            >
              {formatMonth(month)}
            </h2>

            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-300">
              {monthRange} · {monthlyTransactions.length} recorded entries
            </p>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:bg-indigo-50 active:scale-95"
          >
            <ArrowDownToLine size={14} aria-hidden="true" />
            <span>{amritStaticT("Export CSV")}</span>
          </button>
        </div>

        {/* Month Stepper Strip */}
        <div className="relative mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/20 p-2">
          <button
            type="button"
            onClick={() => changeMonth(shiftMonth(month, -1))}
            aria-label={amritStaticT("Previous month")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <ChevronLeft size={17} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/10 px-3">
            <CalendarDays size={15} className="shrink-0 text-indigo-200" />

            <input
              type="month"
              value={month}
              onChange={(event) => changeMonth(event.target.value)}
              aria-label={amritStaticT("Select month")}
              className="h-9 min-w-0 w-full bg-transparent text-xs sm:text-sm font-bold text-white outline-none [color-scheme:dark]"
            />
          </div>

          <button
            type="button"
            onClick={() => changeMonth(shiftMonth(month, 1))}
            aria-label={amritStaticT("Next month")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <ChevronRight size={17} />
          </button>

          <button
            type="button"
            onClick={() => changeMonth(getCurrentMonth())}
            aria-label={amritStaticT("Current month")}
            title={amritStaticT("Jump to current month")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-indigo-200 transition hover:bg-white/20 active:scale-95"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </header>

      {/* MONTHLY SUMMARY STRIP */}
      <div data-aj-mobile-summary className="grid grid-cols-3 gap-2 sm:gap-3.5">
        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
          <div className="flex items-center justify-between gap-1.5">
            <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Delivered")}</p>
            <span className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <Truck size={15} />
            </span>
          </div>

          <p className="mt-1.5 text-base sm:text-2xl font-extrabold text-[#20223A] tabular-nums">
            {totals.delivered}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
          <div className="flex items-center justify-between gap-1.5">
            <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Received")}</p>
            <span className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
              <Package size={15} />
            </span>
          </div>

          <p className="mt-1.5 text-base sm:text-2xl font-extrabold text-emerald-700 tabular-nums">
            {totals.received}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E4DD] bg-white p-3 shadow-[0_6px_20px_rgba(32,34,58,0.035)] sm:p-4">
          <div className="flex items-center justify-between gap-1.5">
            <p className="truncate text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Net Balance
            </p>
            <span className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800 ring-1 ring-amber-100">
              <Inbox size={15} />
            </span>
          </div>

          <p className="mt-1.5 text-base sm:text-2xl font-extrabold text-[#20223A] tabular-nums">
            {totals.balance}
          </p>
        </div>
      </div>

      {/* DAILY DELIVERY REGISTER CARD */}
      <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#F1EFEA] px-3.5 py-3 sm:px-5">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Daily Delivery Report")}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Tap any date row to view items, add delivery, or edit entries
            </p>
          </div>

          {/* Day Filter Pills */}
          <div
            role="group"
            aria-label={amritStaticT("Filter calendar days")}
            className="flex items-center gap-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1"
          >
            {[
              { key: "all", label: "All", count: days.length },
              { key: "delivered", label: "Delivered", count: activeDaysCount },
              {
                key: "empty",
                label: "Empty",
                count: Math.max(0, days.length - activeDaysCount),
              },
            ].map((tab) => {
              const active = dayFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDayFilter(tab.key)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
                    active
                      ? "bg-[#20223A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  <span>{amritStaticT(tab.label)}</span>
                  <span
                    className={`rounded-full px-1.5 text-[9px] tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-500 border border-[#ECEAE2]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-3.5 sm:p-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-11 animate-pulse rounded-xl bg-[#FAF9F5]"
              />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex items-start gap-2.5 p-5">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
            />

            <div>
              <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
                Unable to load deliveries
              </p>

              <p className="mt-1 text-xs text-rose-600">{error}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Table heading */}
            <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_repeat(3,minmax(0,0.48fr))_auto] items-center gap-1 border-b border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-2.5 text-[9px] font-bold uppercase tracking-wider text-slate-500 sm:px-4 sm:text-[10px]">
              <span>{amritStaticT("Date")}</span>
              <span className="text-center">{amritStaticT("Shift")}</span>
              <span className="text-center">DLVD</span>
              <span className="text-center">RCVD</span>
              <span className="text-center">Bal</span>
              <span className="text-center">{amritStaticT("Action")}</span>
            </div>

            <div className="divide-y divide-[#F1EFEA]">
              {visibleDays.map(({ date, entries }) => {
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
                  <div
                    key={date}
                    className={expanded ? "bg-[#EEF0FF]/25" : undefined}
                  >
                    {/* Date row */}
                    <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)_repeat(3,minmax(0,0.48fr))_auto] items-center gap-1 px-2.5 py-2.5 transition-colors hover:bg-[#FAF9F5] sm:px-4">
                      <button
                        type="button"
                        onClick={() => toggleDate(date)}
                        aria-expanded={expanded}
                        className="flex min-w-0 items-center gap-2 text-left"
                      >
                        <span
                          className={`size-2.5 shrink-0 rounded-full ${
                            hasEntries
                              ? "bg-emerald-500 ring-2 ring-emerald-500/20"
                              : "bg-rose-400/70"
                          }`}
                        />

                        <span className="truncate text-[10px] font-bold text-[#20223A] sm:text-xs">
                          {formatDate(date)}
                        </span>
                      </button>

                      <span className="flex flex-wrap items-center justify-center gap-0.5 text-center">
                        {hasEntries ? (
                          [...new Set(entries.map(getShift))].map((value) => (
                            <span
                              key={value}
                              className="rounded-full border border-indigo-200/70 bg-indigo-50 px-1.5 py-0.5 text-[8px] font-bold capitalize text-indigo-800 sm:text-[9px]"
                            >
                              {value}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10px] text-slate-300">—</span>
                        )}
                      </span>

                      <span className="text-center text-[10px] font-extrabold text-[#20223A] tabular-nums sm:text-xs">
                        {hasEntries ? delivered : "—"}
                      </span>

                      <span className="text-center text-[10px] font-extrabold text-emerald-700 tabular-nums sm:text-xs">
                        {hasEntries ? received : "—"}
                      </span>

                      <span className="text-center text-[10px] font-extrabold text-[#20223A] tabular-nums sm:text-xs">
                        {hasEntries ? balance : "—"}
                      </span>

                      <div className="flex items-center justify-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleAdd(date)}
                          title={amritStaticT("Add delivery")}
                          aria-label={`Add delivery ${formatDate(date)}`}
                          className="flex size-7 items-center justify-center rounded-lg text-indigo-700 transition hover:bg-indigo-50 active:scale-90"
                        >
                          <Plus size={15} />
                        </button>
                        {hasEntries && (
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(date, entries[0]?.deliveryId)
                            }
                            title={amritStaticT("Edit delivery")}
                            aria-label={`Edit delivery ${formatDate(date)}`}
                            className="flex size-7 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 active:scale-90"
                          >
                            <Pencil size={13} />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleDate(date)}
                          aria-label={expanded ? amritStaticT("Collapse day") : amritStaticT("Expand day")}
                          aria-expanded={expanded}
                          className="flex size-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                        >
                          <ChevronDown
                            size={15}
                            className={`transition-transform duration-200 ${
                              expanded ? "rotate-180 text-indigo-600" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Expanded delivery rows */}
                    {expanded && (
                      <div className="border-t border-[#F1EFEA] bg-[#FAF9F5] px-3 py-2.5 sm:px-5">
                        {!hasEntries ? (
                          <div className="flex items-center justify-between gap-2 py-1">
                            <p className="text-[11px] font-medium text-slate-500">
                              No delivery recorded on this date.
                            </p>

                            <button
                              type="button"
                              onClick={() => handleAdd(date)}
                              disabled={!onAddDelivery}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-40"
                            >
                              <Plus size={12} />
                              <span>{amritStaticT("Add delivery")}</span>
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
                                  className="grid grid-cols-[minmax(0,1.35fr)_repeat(3,minmax(0,0.5fr))_auto] items-center gap-1 rounded-xl border border-[#E6E4DD] bg-white px-2.5 py-2 shadow-2xs"
                                >
                                  {/* Product and shift */}
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                                      <Package size={13} />
                                    </span>

                                    <div className="min-w-0">
                                      <p className="truncate text-[10px] font-extrabold text-[#20223A] sm:text-xs">
                                        {getProductName(item)}
                                      </p>

                                      <div className="mt-0.5">
                                        <span className="rounded-full bg-[#FAF9F5] border border-[#ECEAE2] px-1.5 py-0.2 text-[9px] font-bold text-slate-600">
                                          {getShift(item)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  <span className="text-center text-[10px] font-bold text-[#20223A] tabular-nums sm:text-xs">
                                    {itemDelivered}
                                  </span>

                                  <span className="text-center text-[10px] font-bold text-emerald-700 tabular-nums sm:text-xs">
                                    {itemReceived}
                                  </span>

                                  <span className="text-center text-[10px] font-bold text-[#20223A] tabular-nums sm:text-xs">
                                    {itemBalance}
                                  </span>

                                  {/* Actions */}
                                  <div className="flex items-center justify-end gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleEdit(date, item.deliveryId)
                                      }
                                      disabled={!onEditDelivery}
                                      title={amritStaticT("Edit delivery")}
                                      aria-label={amritStaticT("Edit delivery")}
                                      className="flex size-7 items-center justify-center rounded-lg text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-40"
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
                                      title={amritStaticT("Delete delivery")}
                                      aria-label={amritStaticT("Delete delivery")}
                                      className="flex size-7 items-center justify-center rounded-lg text-rose-600 transition hover:bg-rose-50 disabled:opacity-40"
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
              <div className="px-4 py-8 text-center">
                <CalendarDays
                  size={24}
                  className="mx-auto text-indigo-300"
                />

                <p className="mt-2 text-xs font-extrabold text-[#20223A]">
                  No deliveries found
                </p>

                <p className="mt-1 text-[11px] text-slate-500">
                  No delivery records available for {formatMonth(month)}.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-2.5 text-[11px] font-medium text-slate-500">
              <span>{monthRange}</span>

              <span className="font-bold text-[#20223A]">
                {monthlyTransactions.length}{" " + amritStaticT("transactions")}</span>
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#20223A]/60 p-4 backdrop-blur-xs"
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
            className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-2xl"
          >
            {/* Modal header */}
            <div className="flex items-start gap-3 border-b border-[#F1EFEA] bg-[#FAF9F5] p-4 sm:p-5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <ShieldAlert size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <h3
                  id="delete-delivery-title"
                  className="text-base font-extrabold text-[#20223A]"
                >{amritStaticT("Delete Delivery Record?")}</h3>

                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Are you sure you want to delete this delivery entry?
                </p>
              </div>

              <button
                type="button"
                onClick={closeDeleteConfirmation}
                disabled={deleting}
                aria-label={amritStaticT("Close dialog")}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white hover:text-[#20223A] disabled:opacity-40"
              >
                <X size={18} />
              </button>
            </div>

            {/* Delivery information */}
            <div className="space-y-3 p-4 sm:p-5">
              <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Delivery date")}</p>

                    <p className="mt-1 text-xs sm:text-sm font-extrabold text-[#20223A]">
                      {formatFullDate(deleteTarget.date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Shift")}</p>

                    <p className="mt-1 text-xs sm:text-sm font-extrabold text-[#20223A]">
                      {deleteTarget.shift}
                    </p>
                  </div>
                </div>

                <div className="mt-3 border-t border-[#ECEAE2] pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Product")}</p>

                  <p className="mt-1 text-xs sm:text-sm font-extrabold text-[#20223A]">
                    {deleteTarget.productName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/80 p-3">
                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0 text-rose-600"
                />

                <p className="text-xs leading-5 text-rose-800">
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
            <div className="flex gap-2.5 border-t border-[#F1EFEA] bg-[#FAF9F5] p-4">
              <button
                type="button"
                onClick={closeDeleteConfirmation}
                disabled={deleting}
                className="flex-1 rounded-xl border border-[#E6E4DD] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50"
              >{amritStaticT("Cancel")}</button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    <span>{amritStaticT("Deleting...")}</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    <span>{amritStaticT("Delete Delivery")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

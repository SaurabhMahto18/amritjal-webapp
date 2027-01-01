import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import "../../../styles/modal-theme.css";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  Filter,
  LoaderCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";

import paymentService from "../services/paymentService";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const methodLabels = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  card: "Card",
  cheque: "Cheque",
  wallet: "Wallet",
  other: "Other",
};

const methodBadgeStyles = {
  cash: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  upi: "bg-indigo-50 text-[#4F46E5] ring-indigo-200/70",
  bank_transfer: "bg-sky-50 text-sky-700 ring-sky-200/70",
  card: "bg-violet-50 text-violet-700 ring-violet-200/70",
  cheque: "bg-amber-50 text-amber-700 ring-amber-200/70",
  wallet: "bg-teal-50 text-teal-700 ring-teal-200/70",
  other: "bg-slate-100 text-slate-700 ring-slate-200/70",
};

const purposeLabels = {
  customer_payment: "Customer Payment",
  employee_payment: "Employee Payment",
  refund: "Refund",
  advance: "Advance",
  other: "Other",
};

const displayDate = (value) => {
  if (!value) return "—";
  const parts = String(value).split("-");
  if (parts.length !== 3) return value;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const SEO = {
  title: "Payments | JalVyapar",
  description:
    "Manage customer payments, cash collections, UPI transfers, bank payments, payment records and printable receipts in JalVyapar.",
  robots: "noindex, nofollow, noarchive",
};

function CustomerAvatar({ name }) {
  const initials = String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold text-[#4F46E5] ring-1 ring-indigo-100 sm:h-10 sm:w-10">
      {initials || "?"}
    </span>
  );
}

function ModalShell({ title, subtitle, onClose, children, footer }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div
      className="amrit-form-overlay fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="amrit-form-panel flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-lg sm:rounded-2xl">
        <header className="amrit-form-header flex shrink-0 items-center justify-between border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#20223A] sm:text-lg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close")}
            className="ml-3 rounded-xl p-2 text-slate-500 transition hover:bg-black/5 hover:text-[#20223A]"
          >
            <X size={19} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
        {footer && (
          <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] p-3 sm:flex-row sm:justify-end sm:p-4">
            {footer}
          </footer>
        )}
      </section>
    </div>
  );
}

function DetailRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd
        className={`max-w-[68%] break-words text-right font-semibold text-[#20223A] ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function PaymentReceipt({ payment, receiverName, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!payment) return null;

  return (
    <ModalShell
      title="Payment Receipt"
      subtitle="Amrit Jal — R.O. Mineral Water Supplier"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >{amritStaticT("Close")}</button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA]"
          >
            <Printer size={16} />{" " + amritStaticT("Print Receipt")}</button>
        </>
      }
    >
      <div id="payment-receipt-print" className="space-y-5">
        <div className="border-b border-dashed border-slate-300 pb-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
            <CheckCircle2 size={28} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{amritStaticT("Payment Receipt")}</p>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-emerald-600">
            {currency(payment.amount)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Payment Date:{" "}
            <span className="font-semibold text-[#20223A]">
              {displayDate(payment.date)}
            </span>
          </p>
        </div>
        <dl className="space-y-3 text-sm">
          <DetailRow label="Customer" value={payment.customerName || "Unknown Customer"} />
          <DetailRow label="Mobile" value={payment.customerPhone || "—"} />
          <DetailRow label="Received By" value={receiverName || "—"} />
          <DetailRow
            label="Payment Mode"
            value={methodLabels[payment.method] || payment.method || "—"}
          />
          <DetailRow
            label="Purpose"
            value={purposeLabels[payment.purpose] || payment.purpose || "—"}
          />
          <DetailRow label="Reference No." value={payment.referenceNo || "—"} />
          <DetailRow label="Payment ID" value={payment.id} mono />
          {payment.notes && <DetailRow label="Notes" value={payment.notes} />}
        </dl>
        <div className="border-t border-dashed border-slate-300 pt-4 text-center">
          <p className="text-sm font-bold text-[#20223A]">Thank you for your payment!</p>
          <p className="mt-1 text-xs text-slate-500">
            Amrit Jal — R.O. Mineral Water Supplier
          </p>
        </div>
      </div>
    </ModalShell>
  );
}

function PaymentDetails({ payment, receiverName, onClose, onEdit, onDelete, onPrint }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!payment) return null;

  return (
    <ModalShell
      title="Payment Details"
      subtitle={`Recorded on ${displayDate(payment.date)}`}
      onClose={onClose}
      footer={
        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:justify-end">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-[#4F46E5] transition hover:bg-indigo-100/70 sm:text-sm"
          >
            <Pencil size={15} />{" " + amritStaticT("Edit")}</button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100/70 sm:text-sm"
          >
            <Trash2 size={15} />{" " + amritStaticT("Delete")}</button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA] sm:text-sm"
          >
            <Printer size={15} />{" " + amritStaticT("Receipt")}</button>
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-between rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs">
            <Wallet size={21} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Amount Collected
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-emerald-700">
              {currency(payment.amount)}
            </p>
          </div>
        </div>
        <span
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ${
            methodBadgeStyles[payment.method] || methodBadgeStyles.other
          }`}
        >
          {methodLabels[payment.method] || payment.method || "—"}
        </span>
      </div>

      <dl className="space-y-3 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-3.5 text-sm">
        <DetailRow label="Customer" value={payment.customerName || "Unknown Customer"} />
        <DetailRow label="Mobile" value={payment.customerPhone || "—"} />
        <DetailRow label="Received By" value={receiverName || "—"} />
        <DetailRow label="Payment Date" value={displayDate(payment.date)} />
        <DetailRow
          label="Purpose"
          value={purposeLabels[payment.purpose] || payment.purpose || "—"}
        />
        <DetailRow label="Reference No." value={payment.referenceNo || "—"} />
        <DetailRow label="Payment ID" value={payment.id} mono />
        {payment.notes && <DetailRow label="Notes" value={payment.notes} />}
      </dl>
    </ModalShell>
  );
}

export function AddPaymentModal({ customers, employees, onClose, onSave, saving }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

  const [form, setForm] = useState({
    customerId: "",
    employeeId: "",
    amount: "",
    date: today,
    method: "cash",
    purpose: "customer_payment",
    referenceNo: "",
    notes: "",
    eventId: null,
  });
  const [formError, setFormError] = useState("");

  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.customerId) {
      setFormError("Please select a customer.");
      return;
    }
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setFormError("Amount must be greater than zero.");
      return;
    }
    if (!form.date || form.date > today) {
      setFormError("Please select a valid payment date.");
      return;
    }
    if (form.notes.length > 500 || form.referenceNo.length > 120) {
      setFormError("Notes or reference number exceeds the allowed length.");
      return;
    }
    try {
      await onSave({
        ...form,
        amount: Number(form.amount),
        employeeId: form.employeeId || null,
      });
    } catch (error) {
      setFormError(error.message || "Unable to record payment.");
    }
  };

  const inputClass =
    "h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-[13px] text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50";
  const labelClass = "mb-1 block text-[11px] font-semibold text-[#20223A]";
  const selectedCustomer = customers.find((c) => c.id === form.customerId);
  const selectedEmployee = employees.find((e) => e.id === form.employeeId);

  return (
    <ModalShell
      title="Record Payment"
      subtitle="Add a customer payment to your collection"
      onClose={onClose}
      footer={
        <div className="flex w-full flex-row gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-10 flex-1 rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >{amritStaticT("Cancel")}</button>
          <button
            form="add-payment-form"
            type="submit"
            disabled={saving || customers.length === 0}
            className="inline-flex min-h-10 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            {saving && <LoaderCircle size={15} className="animate-spin" />}
            {saving ? amritStaticT("Saving...") : amritStaticT("Save Payment")}
          </button>
        </div>
      }
    >
      <form id="add-payment-form" onSubmit={submit} className="space-y-3.5" noValidate>
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-700"
          >
            {formError}
          </p>
        )}

        <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/50 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#20223A]">{amritStaticT("1. Collection Details")}</h3>
            <span className="text-[10px] font-medium text-slate-400">Customer & amount</span>
          </div>
          <div className="space-y-2.5">
            <div>
              <label htmlFor="add-payment-customer" className={labelClass}>{amritStaticT("Customer") + " "}<span className="text-red-600">*</span>
              </label>
              <select
                id="add-payment-customer"
                required
                value={form.customerId}
                disabled={saving}
                onChange={(e) => updateField("customerId", e.target.value)}
                className={inputClass}
              >
                <option value="">{amritStaticT("Select customer")}</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` — ${customer.phone}` : ""}
                  </option>
                ))}
              </select>
              {customers.length === 0 && (
                <p className="mt-1 text-[10px] text-amber-700">
                  No active customers available. Add a customer first.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="add-payment-amount" className={labelClass}>{amritStaticT("Amount (₹)") + " "}<span className="text-red-600">*</span>
                </label>
                <input
                  id="add-payment-amount"
                  required
                  min="0.01"
                  step="0.01"
                  type="number"
                  inputMode="decimal"
                  value={form.amount}
                  disabled={saving}
                  onChange={(e) => updateField("amount", e.target.value)}
                  className={inputClass}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label htmlFor="add-payment-date" className={labelClass}>{amritStaticT("Payment Date") + " "}<span className="text-red-600">*</span>
                </label>
                <input
                  id="add-payment-date"
                  required
                  max={today}
                  type="date"
                  value={form.date}
                  disabled={saving}
                  onChange={(e) => updateField("date", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="add-payment-employee" className={labelClass}>{amritStaticT("Received By")}</label>
              <select
                id="add-payment-employee"
                value={form.employeeId}
                disabled={saving}
                onChange={(e) => updateField("employeeId", e.target.value)}
                className={inputClass}
              >
                <option value="">Select staff / receiver (optional)</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/50 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#20223A]">{amritStaticT("2. Payment Information")}</h3>
            <span className="text-[10px] font-medium text-slate-400">Mode & reference</span>
          </div>
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="add-payment-method" className={labelClass}>{amritStaticT("Payment Mode") + " "}<span className="text-red-600">*</span>
                </label>
                <select
                  id="add-payment-method"
                  value={form.method}
                  disabled={saving}
                  onChange={(e) => updateField("method", e.target.value)}
                  className={inputClass}
                >
                  {Object.entries(methodLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="add-payment-reference" className={labelClass}>{amritStaticT("Reference No.")}</label>
                <input
                  id="add-payment-reference"
                  maxLength={120}
                  value={form.referenceNo}
                  disabled={saving}
                  onChange={(e) => updateField("referenceNo", e.target.value)}
                  className={inputClass}
                  placeholder={amritStaticT("UPI / Transaction ID")}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="add-payment-notes" className={`${labelClass} mb-0`}>{amritStaticT("Notes") + " "}<span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
                </label>
                <span className="text-[10px] text-slate-400">{form.notes.length}/500</span>
              </div>
              <textarea
                id="add-payment-notes"
                maxLength={500}
                rows={2}
                value={form.notes}
                disabled={saving}
                onChange={(e) => updateField("notes", e.target.value)}
                className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-[13px] text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50"
                placeholder="Additional details..."
              />
            </div>
          </div>
        </section>

        {selectedCustomer && (
          <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs">
            <div className="min-w-0">
              <p className="truncate font-bold text-[#20223A]">{selectedCustomer.name}</p>
              <p className="truncate text-[11px] text-slate-600">
                {selectedEmployee ? `Received by ${selectedEmployee.name}` : "Direct collection"}
              </p>
            </div>
            <strong className="ml-3 shrink-0 text-sm font-extrabold tabular-nums text-emerald-700">
              {currency(form.amount)}
            </strong>
          </div>
        )}
      </form>
    </ModalShell>
  );
}

function PaymentEditModal({ payment, customers, employees, onClose, onSave, saving }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState({
    customerId: payment.customerId || "",
    employeeId: payment.employeeId || "",
    amount: String(payment.amount ?? ""),
    date: payment.date || "",
    method: payment.method || "cash",
    purpose: payment.purpose || "customer_payment",
    referenceNo: payment.referenceNo || "",
    notes: payment.notes || "",
    eventId: payment.eventId || null,
  });
  const [formError, setFormError] = useState("");

  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!form.customerId) {
      setFormError("Please select a customer.");
      return;
    }
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setFormError("Amount must be greater than zero.");
      return;
    }
    try {
      await onSave({
        ...form,
        amount: Number(form.amount),
        employeeId: form.employeeId || null,
      });
    } catch (error) {
      setFormError(error.message || "Unable to update payment.");
    }
  };

  const inputClass =
    "h-10 w-full rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50";

  return (
    <ModalShell
      title="Edit Payment"
      subtitle="Update the payment information"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-10 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >{amritStaticT("Cancel")}</button>
          <button
            form="payment-edit-form"
            type="submit"
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            {saving && <LoaderCircle size={15} className="animate-spin" />}{amritStaticT("Save Changes")}</button>
        </>
      }
    >
      <form id="payment-edit-form" onSubmit={submit} className="space-y-3">
        {formError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-700"
          >
            {formError}
          </p>
        )}
        <div>
          <label
            htmlFor="edit-payment-customer"
            className="mb-1 block text-xs font-semibold text-[#20223A]"
          >{amritStaticT("Customer")}</label>
          <select
            id="edit-payment-customer"
            required
            value={form.customerId}
            onChange={(e) => updateField("customerId", e.target.value)}
            className={inputClass}
          >
            <option value="">{amritStaticT("Select customer")}</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.phone ? ` — ${customer.phone}` : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="edit-payment-amount"
              className="mb-1 block text-xs font-semibold text-[#20223A]"
            >{amritStaticT("Amount (₹)")}</label>
            <input
              id="edit-payment-amount"
              required
              min="0.01"
              step="0.01"
              type="number"
              value={form.amount}
              onChange={(e) => updateField("amount", e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor="edit-payment-date"
              className="mb-1 block text-xs font-semibold text-[#20223A]"
            >{amritStaticT("Payment Date")}</label>
            <input
              id="edit-payment-date"
              required
              type="date"
              value={form.date}
              onChange={(e) => updateField("date", e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="edit-payment-method"
              className="mb-1 block text-xs font-semibold text-[#20223A]"
            >{amritStaticT("Payment Mode")}</label>
            <select
              id="edit-payment-method"
              value={form.method}
              onChange={(e) => updateField("method", e.target.value)}
              className={inputClass}
            >
              {Object.entries(methodLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="edit-payment-employee"
              className="mb-1 block text-xs font-semibold text-[#20223A]"
            >{amritStaticT("Received By")}</label>
            <select
              id="edit-payment-employee"
              value={form.employeeId}
              onChange={(e) => updateField("employeeId", e.target.value)}
              className={inputClass}
            >
              <option value="">None</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-payment-reference"
            className="mb-1 block text-xs font-semibold text-[#20223A]"
          >{amritStaticT("Reference Number")}</label>
          <input
            id="edit-payment-reference"
            maxLength={120}
            value={form.referenceNo}
            onChange={(e) => updateField("referenceNo", e.target.value)}
            className={inputClass}
            placeholder={amritStaticT("Transaction / cheque reference")}
          />
        </div>

        <div>
          <label
            htmlFor="edit-payment-notes"
            className="mb-1 block text-xs font-semibold text-[#20223A]"
          >{amritStaticT("Notes")}</label>
          <textarea
            id="edit-payment-notes"
            maxLength={500}
            rows={3}
            value={form.notes}
            onChange={(e) => updateField("notes", e.target.value)}
            className="w-full resize-y rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-sm text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50"
            placeholder="Optional notes"
          />
          <p className="mt-1 text-right text-[10px] text-slate-400">
            {form.notes.length}/500
          </p>
        </div>
      </form>
    </ModalShell>
  );
}

function SummaryCard({ label, value, count, accent = false }) {
  return (
    <div
      className={`min-w-0 rounded-2xl border p-3 transition sm:p-4 ${
        accent
          ? "border-[#20223A] bg-[#20223A] text-white shadow-sm"
          : "border-[#E6E3DC] bg-white text-[#20223A] shadow-2xs"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={`truncate text-[11px] font-semibold uppercase tracking-wide ${
            accent ? "text-indigo-200" : "text-slate-500"
          }`}
        >
          {label}
        </p>
        {typeof count === "number" && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              accent
                ? "bg-white/10 text-indigo-100"
                : "bg-[#FAF9F5] text-slate-600 ring-1 ring-[#E6E3DC]"
            }`}
          >
            {count}
          </span>
        )}
      </div>
      <p
        className={`mt-1.5 truncate text-base font-extrabold tabular-nums sm:text-xl ${
          accent ? "text-white" : "text-[#20223A]"
        }`}
      >
        {currency(value)}
      </p>
    </div>
  );
}
export default function PaymentsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const location = useLocation();

  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.success || "");
  const [filterDate, setFilterDate] = useState("");
  const [filterMethod, setFilterMethod] = useState("all");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [savingNewPayment, setSavingNewPayment] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingPayment, setDeletingPayment] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");
    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = SEO.title;
    description.setAttribute("name", "description");
    description.setAttribute("content", SEO.description);
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", SEO.robots);
    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (descriptionMeta) {
        if (previousDescription === null) description.removeAttribute("content");
        else description.setAttribute("content", previousDescription);
      } else description.remove();
      if (robotsMeta) {
        if (previousRobots === null) robots.removeAttribute("content");
        else robots.setAttribute("content", previousRobots);
      } else robots.remove();
    };
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await paymentService.getPayments();
      setPayments(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err.message || "Unable to load payment records.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    try {
      const result = await paymentService.getCustomers();
      setCustomers(Array.isArray(result) ? result : []);
    } catch (err) {
      setError((current) => current || err.message || "Unable to load customers.");
    }
  }, []);

  const loadEmployees = useCallback(async () => {
    try {
      const result = await paymentService.getEmployees();
      setEmployees(Array.isArray(result) ? result : []);
    } catch (err) {
      setError((current) => current || err.message || "Unable to load employees.");
    }
  }, []);

  useEffect(() => {
    loadPayments();
    loadCustomers();
    loadEmployees();
  }, [loadPayments, loadCustomers, loadEmployees]);

  useEffect(() => {
    const handleUpdated = () => loadPayments();
    window.addEventListener("amrit-jal-payments-updated", handleUpdated);
    return () => window.removeEventListener("amrit-jal-payments-updated", handleUpdated);
  }, [loadPayments]);

  useEffect(() => {
    if (
      !selectedPayment &&
      !receiptPayment &&
      !editingPayment &&
      !deleteTarget &&
      !showAddPayment
    )
      return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedPayment(null);
        setReceiptPayment(null);
        setEditingPayment(null);
        setDeleteTarget(null);
        setShowAddPayment(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPayment, receiptPayment, editingPayment, deleteTarget, showAddPayment]);

  const employeeMap = useMemo(() => {
    const map = new Map();
    employees.forEach((emp) => map.set(emp.id, emp.name));
    return map;
  }, [employees]);

  const getReceiverName = useCallback(
    (payment) => {
      if (!payment) return "—";
      return payment.employeeName || employeeMap.get(payment.employeeId) || "—";
    },
    [employeeMap]
  );

  const activeFilterCount = Number(Boolean(filterDate)) + Number(filterMethod !== "all");
  const hasFilters = Boolean(search || filterDate || filterMethod !== "all");

  const visiblePayments = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((payment) => {
      const matchesDate = !filterDate || payment.date === filterDate;
      const matchesMethod = filterMethod === "all" || payment.method === filterMethod;
      const receiver = getReceiverName(payment);
      const searchable = [
        payment.customerName,
        payment.customerPhone,
        payment.notes,
        payment.referenceNo,
        payment.id,
        receiver,
        methodLabels[payment.method] || payment.method,
      ];
      const matchesSearch =
        !term ||
        searchable.some((value) => String(value || "").toLowerCase().includes(term));
      return matchesDate && matchesMethod && matchesSearch;
    });
  }, [payments, filterDate, filterMethod, search, getReceiverName]);

  const stats = useMemo(() => {
    let total = 0;
    let cash = 0;
    let cashCount = 0;
    let digital = 0;
    let digitalCount = 0;
    let other = 0;
    let otherCount = 0;

    visiblePayments.forEach((p) => {
      const amt = Number(p.amount || 0);
      total += amt;
      if (p.method === "cash") {
        cash += amt;
        cashCount += 1;
      } else if (["upi", "bank_transfer", "card", "wallet"].includes(p.method)) {
        digital += amt;
        digitalCount += 1;
      } else {
        other += amt;
        otherCount += 1;
      }
    });

    return { total, cash, cashCount, digital, digitalCount, other, otherCount };
  }, [visiblePayments]);

  const clearFilters = () => {
    setFilterDate("");
    setFilterMethod("all");
    setSearch("");
  };

  const handleExportCsv = () => {
    if (visiblePayments.length === 0) return;
    const headers = [
      "Payment ID",
      "Date",
      "Customer",
      "Mobile",
      "Received By",
      "Amount (INR)",
      "Mode",
      "Purpose",
      "Reference No",
      "Notes",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = visiblePayments.map((p) => [
      p.id,
      displayDate(p.date),
      p.customerName || "Unknown Customer",
      p.customerPhone || "",
      getReceiverName(p),
      Number(p.amount || 0).toFixed(2),
      methodLabels[p.method] || p.method || "",
      purposeLabels[p.purpose] || p.purpose || "",
      p.referenceNo || "",
      p.notes || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `amrit-jal-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openReceipt = (payment) => {
    setSelectedPayment(null);
    setReceiptPayment(payment);
  };

  const openEdit = (payment) => {
    setSelectedPayment(null);
    setEditingPayment(payment);
  };

  const openDelete = (payment) => {
    setSelectedPayment(null);
    setDeleteTarget(payment);
  };

  const saveEdit = async (form) => {
    if (!editingPayment) return;
    setSavingEdit(true);
    try {
      const updated = await paymentService.updatePayment(editingPayment.id, form);
      setPayments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setEditingPayment(null);
      setSuccess("Payment updated successfully.");
    } finally {
      setSavingEdit(false);
    }
  };

  const saveNewPayment = async (form) => {
    setSavingNewPayment(true);
    try {
      const created = await paymentService.createPayment(form);
      setPayments((current) => [created, ...current]);
      setShowAddPayment(false);
      setSuccess("Payment recorded successfully.");
    } finally {
      setSavingNewPayment(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingPayment(true);
    setError("");
    try {
      await paymentService.deletePayment(deleteTarget.id);
      setPayments((current) => current.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setSuccess("Payment deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete payment.");
      setDeleteTarget(null);
    } finally {
      setDeletingPayment(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F5] text-[#20223A]">
      <div className="mx-auto w-full max-w-[1600px] space-y-3.5 px-3 py-3.5 pb-24 sm:space-y-5 sm:px-6 sm:py-6 md:pb-8 lg:px-8">
        {/* Alerts */}
        {success && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800 sm:text-sm"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
            <button
              type="button"
              aria-label={amritStaticT("Dismiss success message")}
              onClick={() => setSuccess("")}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <XCircle size={18} />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700 sm:text-sm"
          >
            <span>{error}</span>
            <button
              type="button"
              aria-label={amritStaticT("Dismiss error")}
              onClick={() => setError("")}
              className="text-red-600 hover:text-red-800"
            >
              <XCircle size={18} />
            </button>
          </div>
        )}

        {/* Executive Summary Strip */}
        <section data-aj-mobile-summary
          aria-label={amritStaticT("Collection summary")}
          className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4"
        >
          <SummaryCard
            label={amritStaticT("Total Collected")}
            value={stats.total}
            count={visiblePayments.length}
            accent
          />
          <SummaryCard label={amritStaticT("Cash")} value={stats.cash} count={stats.cashCount} />
          <SummaryCard
            label={amritStaticT("UPI & Digital")}
            value={stats.digital}
            count={stats.digitalCount}
          />
          <SummaryCard
            label={amritStaticT("Cheque & Other")}
            value={stats.other}
            count={stats.otherCount}
          />
        </section>

        {/* Search, Filters & Actions Bar */}
        <section data-aj-mobile-toolbar className="rounded-2xl border border-[#E6E3DC] bg-white p-3 shadow-2xs sm:p-4">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search customer, mobile, receiver, reference...")}
                  aria-label={amritStaticT("Search payments")}
                  className="h-10 w-full rounded-xl border border-[#E6E3DC] bg-[#FAF9F5]/60 pl-10 pr-3 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-50 sm:h-11 sm:text-sm"
                />
              </div>

              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() => setShowFilters((value) => !value)}
                className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition sm:h-11 sm:px-4 sm:text-sm ${
                  showFilters || activeFilterCount
                    ? "border-indigo-200 bg-indigo-50 text-[#4F46E5]"
                    : "border-[#E6E3DC] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
                }`}
              >
                <Filter size={15} />
                <span>{amritStaticT("Filters")}</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-[#4F46E5] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${showFilters ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={visiblePayments.length === 0}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E6E3DC] bg-white px-4 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download size={16} />{" " + amritStaticT("Export CSV")}</button>
              <button
                type="button"
                onClick={() => setShowAddPayment(true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA]"
              >
                <Plus size={17} />{" " + amritStaticT("Record Payment")}</button>
            </div>
          </div>

          {showFilters && (
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#E6E3DC] pt-3 sm:grid-cols-[minmax(180px,240px)_minmax(180px,240px)_auto] sm:items-end sm:gap-3">
              <div>
                <label
                  htmlFor="paymentFilterDate"
                  className="mb-1 block text-[11px] font-semibold text-[#20223A] sm:text-xs"
                >{amritStaticT("Payment Date")}</label>
                <div className="relative">
                  <CalendarDays
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="paymentFilterDate"
                    type="date"
                    value={filterDate}
                    onChange={(event) => setFilterDate(event.target.value)}
                    className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white pl-8.5 pr-2 text-xs text-[#20223A] outline-none focus:border-[#4F46E5]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="paymentFilterMethod"
                  className="mb-1 block text-[11px] font-semibold text-[#20223A] sm:text-xs"
                >{amritStaticT("Payment Mode")}</label>
                <select
                  id="paymentFilterMethod"
                  value={filterMethod}
                  onChange={(event) => setFilterMethod(event.target.value)}
                  className="h-9.5 w-full rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs text-[#20223A] outline-none focus:border-[#4F46E5]"
                >
                  <option value="all">All Modes</option>
                  {Object.entries(methodLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="col-span-2 justify-self-start rounded-xl px-3 py-2 text-xs font-semibold text-[#4F46E5] transition hover:bg-indigo-50 sm:col-span-1"
                >{amritStaticT("Clear filters")}</button>
              )}
            </div>
          )}
        </section>

        {/* Payments List / Table */}
        <section className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2.5 px-4 py-16 text-slate-500">
              <LoaderCircle size={28} className="animate-spin text-[#4F46E5]" />
              <p className="text-xs font-medium">{amritStaticT("Loading payment records...")}</p>
            </div>
          ) : visiblePayments.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <div className="mb-3 rounded-2xl bg-indigo-50 p-3.5 text-[#4F46E5]">
                <Wallet size={28} />
              </div>
              <h2 className="text-base font-bold text-[#20223A]">{amritStaticT("No payments found")}</h2>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                {hasFilters
                  ? "No payment records match your active search or filters."
                  : "Start recording customer collections to track cash and digital payments."}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#20223A] hover:bg-[#FAF9F5]"
                  >{amritStaticT("Clear filters")}</button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddPayment(true)}
                  className="inline-flex min-h-9.5 items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#4338CA]"
                >
                  <Plus size={15} />{" " + amritStaticT("Record Payment")}</button>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-[#E6E3DC]/70 md:hidden">
                {visiblePayments.map((payment) => {
                  const receiver = getReceiverName(payment);
                  return (
                    <button
                      key={payment.id}
                      type="button"
                      onClick={() => setSelectedPayment(payment)}
                      className="block w-full p-3.5 text-left transition hover:bg-[#FAF9F5] active:bg-indigo-50/40"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CustomerAvatar name={payment.customerName} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#20223A]">
                            {payment.customerName || "Unknown Customer"}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {displayDate(payment.date)}
                            {receiver !== "—" && (
                              <>
                                <span className="px-1 text-slate-300">•</span>
                                <span>By {receiver}</span>
                              </>
                            )}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-extrabold tabular-nums text-emerald-600">
                            {currency(payment.amount)}
                          </p>
                          <span
                            className={`mt-0.5 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                              methodBadgeStyles[payment.method] || methodBadgeStyles.other
                            }`}
                          >
                            {methodLabels[payment.method] || payment.method || "—"}
                          </span>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-slate-300" />
                      </div>
                      {payment.notes && (
                        <p className="mt-1.5 truncate pl-12 text-[11px] text-slate-400">
                          {payment.notes}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* Desktop / Tablet Table */}
              <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] table-auto text-left text-sm">
                  <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">{amritStaticT("Customer")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Received By")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Amount")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Mode")}</th>
                      <th className="px-5 py-3.5">{amritStaticT("Date")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E3DC]/70">
                    {visiblePayments.map((payment) => {
                      const receiver = getReceiverName(payment);
                      return (
                        <tr
                          key={payment.id}
                          onClick={() => setSelectedPayment(payment)}
                          className="cursor-pointer transition hover:bg-[#FAF9F5]/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <CustomerAvatar name={payment.customerName} />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#20223A]">
                                  {payment.customerName || "Unknown Customer"}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-slate-400">
                                  {payment.customerPhone || payment.referenceNo || "—"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            {receiver !== "—" ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                                <UserCheck size={14} className="text-[#4F46E5]" />
                                {receiver}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold tabular-nums text-emerald-600">
                            {currency(payment.amount)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ring-1 ${
                                methodBadgeStyles[payment.method] || methodBadgeStyles.other
                              }`}
                            >
                              {methodLabels[payment.method] || payment.method || "—"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-700">
                            {displayDate(payment.date)}
                          </td>
                          <td
                            className="px-5 py-3.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedPayment(payment)}
                                aria-label={amritStaticT("View payment")}
                                title={amritStaticT("View details")}
                                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A]"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(payment)}
                                aria-label={amritStaticT("Edit payment")}
                                title={amritStaticT("Edit")}
                                className="rounded-lg p-2 text-[#4F46E5] transition hover:bg-indigo-50"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openDelete(payment)}
                                aria-label={amritStaticT("Delete payment")}
                                title={amritStaticT("Delete")}
                                className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                              >
                                <Trash2 size={16} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openReceipt(payment)}
                                aria-label={amritStaticT("Print receipt")}
                                title={amritStaticT("Print receipt")}
                                className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-[#20223A]"
                              >
                                <Printer size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>

              {/* Footer Record Count */}
              <div className="flex items-center justify-between gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3 sm:px-5">
                <p className="text-xs text-slate-500">{amritStaticT("Showing")}{" "}
                  <span className="font-bold text-[#20223A]">{visiblePayments.length}</span>{" "}
                  payment record{visiblePayments.length === 1 ? "" : "s"}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-[#4F46E5] hover:underline"
                  >{amritStaticT("Reset filters")}</button>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Floating Mobile Action Button */}
      <button
        type="button"
        onClick={() => setShowAddPayment(true)}
        className="fixed bottom-5 right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#4F46E5] px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/25 transition hover:bg-[#4338CA] active:scale-95 md:hidden"
      >
        <Plus size={18} />{" " + amritStaticT("Add Payment")}</button>

      {/* Modals */}
      {showAddPayment && (
        <AddPaymentModal
          customers={customers}
          employees={employees}
          saving={savingNewPayment}
          onClose={() => !savingNewPayment && setShowAddPayment(false)}
          onSave={saveNewPayment}
        />
      )}

      {selectedPayment && (
        <PaymentDetails
          payment={selectedPayment}
          receiverName={getReceiverName(selectedPayment)}
          onClose={() => setSelectedPayment(null)}
          onEdit={() => openEdit(selectedPayment)}
          onDelete={() => openDelete(selectedPayment)}
          onPrint={() => openReceipt(selectedPayment)}
        />
      )}

      {editingPayment && (
        <PaymentEditModal
          payment={editingPayment}
          customers={customers}
          employees={employees}
          saving={savingEdit}
          onClose={() => !savingEdit && setEditingPayment(null)}
          onSave={saveEdit}
        />
      )}

      {deleteTarget && (
        <ModalShell
          title="Delete Payment?"
          subtitle="This action cannot be undone."
          onClose={() => !deletingPayment && setDeleteTarget(null)}
          footer={
            <>
              <button
                type="button"
                disabled={deletingPayment}
                onClick={() => setDeleteTarget(null)}
                className="min-h-10 rounded-xl border border-[#E6E3DC] bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >{amritStaticT("Cancel")}</button>
              <button
                type="button"
                disabled={deletingPayment}
                onClick={confirmDelete}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deletingPayment && <LoaderCircle size={15} className="animate-spin" />}{amritStaticT("Delete Payment")}</button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            Delete the payment of{" "}
            <strong className="text-[#20223A]">{currency(deleteTarget.amount)}</strong>{" "}
            received from{" "}
            <strong className="text-[#20223A]">
              {deleteTarget.customerName || "Unknown Customer"}
            </strong>
            ?
          </p>
          <p className="mt-2 text-xs text-slate-500">
            The record will be permanently removed from this business account.
          </p>
        </ModalShell>
      )}

      {receiptPayment && (
        <>
          <style>
            {`
              @media print {
                body * { visibility: hidden !important; }
                #payment-receipt-print, #payment-receipt-print * { visibility: visible !important; }
                #payment-receipt-print {
                  position: absolute !important;
                  inset: 0 auto auto 0 !important;
                  width: 100% !important;
                  max-height: none !important;
                  overflow: visible !important;
                  padding: 24px !important;
                  background: white !important;
                }
                @page { size: auto; margin: 12mm; }
              }
            `}
          </style>
          <PaymentReceipt
            payment={receiptPayment}
            receiverName={getReceiverName(receiptPayment)}
            onClose={() => setReceiptPayment(null)}
          />
        </>
      )}
    </main>
  );
}

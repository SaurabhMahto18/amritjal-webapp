import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Save,
  X,
  CalendarDays,
  Receipt,
  IndianRupee,
  FileText,
  CheckCircle2,
  CreditCard,
} from "lucide-react";

const CATEGORIES = [
  { value: "fuel", label: "Fuel" },
  { value: "salary", label: "Salary" },
  { value: "rent", label: "Rent" },
  { value: "maintenance", label: "Maintenance" },
  { value: "supplies", label: "Supplies" },
  { value: "utilities", label: "Utilities" },
  { value: "transport", label: "Transport" },
  { value: "other", label: "Other" },
];

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank" },
  { value: "other", label: "Other" },
];

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const initialValues = {
  title: "",
  category: "fuel",
  amount: "",
  expense_date: getToday(),
  payment_method: "cash",
  notes: "",
};

const inputClass =
  "h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 sm:text-sm";

const labelClass =
  "mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export default function ExpenseForm({
  onSubmit,
  onCancel,
  initialData = {},
  submitLabel = "Save Expense",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(() => ({
    ...initialValues,
    ...initialData,
    amount: initialData.amount ?? "",
  }));

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
    if (error) setError("");
  }

  function handleChange(event) {
    updateField(event.target.name, event.target.value);
  }

  function validate() {
    const title = form.title.trim();
    const amount = Number(form.amount);

    if (!title) return "Please enter an expense title.";
    if (title.length > 150) return "Title cannot exceed 150 characters.";
    if (!Number.isFinite(amount) || amount <= 0) {
      return "Enter a valid amount greater than zero.";
    }
    if (!form.expense_date) return "Please select an expense date.";
    if (!CATEGORIES.some((item) => item.value === form.category)) {
      return "Please select a valid category.";
    }
    if (!PAYMENT_METHODS.some((item) => item.value === form.payment_method)) {
      return "Please select a valid payment method.";
    }
    if (form.notes.length > 1000) return "Notes cannot exceed 1000 characters.";
    if (typeof onSubmit !== "function") {
      return "Expense submission is not configured.";
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    setError("");
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      await onSubmit({
        ...form,
        title: form.title.trim(),
        amount: Number(form.amount),
        category: form.category,
        expense_date: form.expense_date,
        payment_method: form.payment_method,
        notes: form.notes.trim(),
      });
    } catch (err) {
      setError(err?.message || "Unable to save the expense.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form data-aj-mobile-form="expense" onSubmit={handleSubmit} className="space-y-3.5">
      {/* Validation Error */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Title */}
      <div>
        <label htmlFor="expense-title" className={labelClass}>
          <span>
            Expense Title <span className="text-rose-500">*</span>
          </span>
          <span className="font-normal lowercase text-slate-400">
            {form.title.length}/150
          </span>
        </label>

        <div className="relative">
          <Receipt
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            id="expense-title"
            name="title"
            type="text"
            required
            maxLength={150}
            disabled={saving}
            value={form.title}
            onChange={handleChange}
            placeholder={amritStaticT("e.g. Diesel refill, Staff salary, Shop rent")}
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {/* Category & Amount */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <div>
          <label htmlFor="expense-category" className={labelClass}>
            <span>{amritStaticT("Category") + " "}<span className="text-rose-500">*</span>
            </span>
          </label>
          <select
            id="expense-category"
            name="category"
            required
            disabled={saving}
            value={form.category}
            onChange={handleChange}
            className={inputClass}
          >
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {amritStaticT(category.label)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="expense-amount" className={labelClass}>
            <span>{amritStaticT("Amount (₹)") + " "}<span className="text-rose-500">*</span>
            </span>
          </label>
          <div className="relative">
            <IndianRupee
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="expense-amount"
              name="amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              disabled={saving}
              value={form.amount}
              onChange={handleChange}
              placeholder="0.00"
              className={`${inputClass} pl-8 font-bold tabular-nums`}
            />
          </div>
        </div>
      </div>

      {/* Expense Date */}
      <div>
        <label htmlFor="expense-date" className={labelClass}>
          <span>
            Expense Date <span className="text-rose-500">*</span>
          </span>
        </label>
        <div className="relative">
          <CalendarDays
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            id="expense-date"
            name="expense_date"
            type="date"
            required
            disabled={saving}
            value={form.expense_date}
            onChange={handleChange}
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {/* Payment Mode Pill Selector */}
      <fieldset>
        <legend className={labelClass}>
          <span>{amritStaticT("Payment Mode") + " "}<span className="text-rose-500">*</span>
          </span>
        </legend>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {PAYMENT_METHODS.map((method) => {
            const selected = form.payment_method === method.value;
            return (
              <button
                key={method.value}
                type="button"
                aria-pressed={selected}
                disabled={saving}
                onClick={() => updateField("payment_method", method.value)}
                className={`flex h-9 items-center justify-center gap-1 rounded-xl border px-2 text-xs font-semibold transition disabled:opacity-50 ${
                  selected
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                    : "border-slate-200/90 bg-[#faf8f5]/70 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {selected ? (
                  <CheckCircle2 size={13} />
                ) : (
                  <CreditCard size={13} className="text-slate-400" />
                )}
                <span>{amritStaticT(method.label)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Notes */}
      <div>
        <label htmlFor="expense-notes" className={labelClass}>
          <span>{amritStaticT("Notes")}{" "}
            <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
          </span>
          <span className="font-normal lowercase text-slate-400">
            {form.notes.length}/1000
          </span>
        </label>

        <div className="relative">
          <FileText
            size={15}
            className="pointer-events-none absolute left-3 top-2.5 text-slate-400"
          />
          <textarea
            id="expense-notes"
            name="notes"
            rows={2}
            maxLength={1000}
            disabled={saving}
            value={form.notes}
            onChange={handleChange}
            placeholder="Bill reference, vendor name, or remarks..."
            className="w-full resize-y rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 disabled:bg-slate-100 sm:text-sm"
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:flex-initial"
          >
            <X size={15} />
            <span>{amritStaticT("Cancel")}</span>
          </button>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
        >
          {saving ? (
            <>
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{amritStaticT("Saving...")}</span>
            </>
          ) : (
            <>
              <Save size={15} />
              <span>{submitLabel}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

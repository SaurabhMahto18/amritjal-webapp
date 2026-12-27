import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  Save,
  X,
  AlertCircle,
  LoaderCircle,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const initialForm = {
  name: "",
  sku: "",
  category: "water",
  costPrice: "",
  sellingPrice: "",
  stockQuantity: "0",
  unit: "jar",
  description: "",
};

const categories = [
  { value: "water", label: "Water" },
  { value: "jar", label: "Jars and Containers" },
  { value: "accessories", label: "Accessories" },
  { value: "other", label: "Other" },
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const inputClass =
  "h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

export default function ProductForm({
  initialData,
  onSubmit,
  onCancel,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!initialData) {
      setForm(initialForm);
      return;
    }

    setForm({
      name: initialData.name || "",
      sku: initialData.sku || "",
      category: initialData.category || "other",
      costPrice: String(initialData.costPrice ?? ""),
      sellingPrice: String(initialData.sellingPrice ?? ""),
      stockQuantity: String(initialData.stockQuantity ?? 0),
      unit: initialData.unit || "jar",
      description: initialData.description || "",
    });
  }, [initialData]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({ ...current, [name]: value }));
    if (error) setError("");
  }

  function generateSku() {
    const prefix = (form.category || "PRD").slice(0, 3).toUpperCase();
    const slug = (form.name || "ITEM")
      .trim()
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 4)
      .toUpperCase();
    const rand = String(Math.floor(100 + Math.random() * 900));
    setForm((current) => ({
      ...current,
      sku: `${prefix}-${slug || "SKU"}-${rand}`,
    }));
  }

  const metrics = useMemo(() => {
    const cost = Number(form.costPrice);
    const sell = Number(form.sellingPrice);
    const qty = Number(form.stockQuantity);

    const validCost = Number.isFinite(cost) && cost >= 0 ? cost : 0;
    const validSell = Number.isFinite(sell) && sell >= 0 ? sell : 0;
    const validQty = Number.isFinite(qty) && qty >= 0 ? qty : 0;

    const margin = validSell - validCost;
    const marginPct =
      validSell > 0 ? Math.round((margin / validSell) * 100) : 0;
    const stockValue = validCost * validQty;

    return { margin, marginPct, stockValue };
  }, [form.costPrice, form.sellingPrice, form.stockQuantity]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    if (
      form.sellingPrice === "" ||
      !Number.isFinite(Number(form.sellingPrice)) ||
      Number(form.sellingPrice) < 0
    ) {
      setError("Enter a valid selling price.");
      return;
    }

    if (
      form.costPrice === "" ||
      !Number.isFinite(Number(form.costPrice)) ||
      Number(form.costPrice) < 0
    ) {
      setError("Enter a valid cost price.");
      return;
    }

    if (
      form.stockQuantity === "" ||
      !Number.isInteger(Number(form.stockQuantity)) ||
      Number(form.stockQuantity) < 0
    ) {
      setError("Stock quantity must be a non-negative whole number.");
      return;
    }

    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        sku: form.sku.trim(),
        costPrice: Number(form.costPrice),
        sellingPrice: Number(form.sellingPrice),
        stockQuantity: Number(form.stockQuantity),
      });
    } catch (err) {
      setError(err.message || "Unable to save product.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 font-sans text-[#20223A]">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900"
        >
          <AlertCircle
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-rose-600"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={amritStaticT("Product Name")} required>
          <input
            name="name"
            value={form.name}
            onChange={updateField}
            required
            maxLength={150}
            disabled={saving}
            className={inputClass}
            placeholder={amritStaticT("e.g. 20L Mineral Water Jar")}
          />
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-extrabold text-[#20223A]">{amritStaticT("SKU / Product Code")}</label>
            <button
              type="button"
              onClick={generateSku}
              disabled={saving}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline disabled:opacity-50"
            >
              <Sparkles size={11} />
              <span>Auto-generate</span>
            </button>
          </div>
          <input
            name="sku"
            value={form.sku}
            onChange={updateField}
            maxLength={80}
            disabled={saving}
            className={inputClass}
            placeholder={amritStaticT("Optional product code")}
          />
        </div>

        <Field label={amritStaticT("Category")}>
          <select
            name="category"
            value={form.category}
            onChange={updateField}
            disabled={saving}
            className={inputClass}
          >
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {amritStaticT(category.label)}
              </option>
            ))}
          </select>
        </Field>

        <Field label={amritStaticT("Unit")}>
          <select
            name="unit"
            value={form.unit}
            onChange={updateField}
            disabled={saving}
            className={inputClass}
          >
            <option value="jar">Jar</option>
            <option value="bottle">Bottle</option>
            <option value="piece">Piece</option>
            <option value="pack">Pack</option>
            <option value="unit">{amritStaticT("Unit")}</option>
          </select>
        </Field>

        <Field label={amritStaticT("Cost Price (₹)")} required>
          <input
            name="costPrice"
            type="number"
            min="0"
            step="0.01"
            value={form.costPrice}
            onChange={updateField}
            required
            disabled={saving}
            className={`${inputClass} tabular-nums`}
            placeholder="0.00"
          />
        </Field>

        <Field label={amritStaticT("Selling Price (₹)")} required>
          <input
            name="sellingPrice"
            type="number"
            min="0"
            step="0.01"
            value={form.sellingPrice}
            onChange={updateField}
            required
            disabled={saving}
            className={`${inputClass} tabular-nums`}
            placeholder="0.00"
          />
        </Field>

        <Field label={amritStaticT("Current Stock")} required>
          <input
            name="stockQuantity"
            type="number"
            min="0"
            step="1"
            value={form.stockQuantity}
            onChange={updateField}
            required
            disabled={saving}
            className={`${inputClass} tabular-nums`}
            placeholder="0"
          />
        </Field>

        {/* Live Unit Margin & Stock Value Preview */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              <TrendingUp size={11} />
              <span>Unit Margin</span>
            </p>
            <p
              className={`mt-0.5 text-sm font-extrabold tabular-nums ${
                metrics.margin >= 0 ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {currency(metrics.margin)}{" "}
              <span className="text-[11px] font-bold text-slate-500">
                ({metrics.marginPct}%)
              </span>
            </p>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Stock Value
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
              {currency(metrics.stockValue)}
            </p>
          </div>
        </div>

        <div className="sm:col-span-2">
          <Field label={amritStaticT("Description")}>
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              rows={2}
              maxLength={1000}
              disabled={saving}
              className="w-full resize-none rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
              placeholder="Optional product details or specifications..."
            />
          </Field>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2.5 border-t border-[#F1EFEA] pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={16} />
          <span>{amritStaticT("Cancel")}</span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          <span>
            {saving
              ? amritStaticT("Saving...")
              : initialData
                ? amritStaticT("Update Product")
                : amritStaticT("Save Product")}
          </span>
        </button>
      </div>
    </form>
  );
}

function Field({ label, required = false, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-extrabold text-[#20223A]">
        {label} {required && <span className="text-rose-600">*</span>}
      </label>
      {children}
    </div>
  );
}

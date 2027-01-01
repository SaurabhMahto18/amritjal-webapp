import { useFeatureAccess } from "../../subscription/services/FeatureAccessBoundary";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  UserRound,
  Phone,
  MapPin,
  Droplets,
  Wallet,
  CalendarDays,
  FileText,
  Truck,
  CreditCard,
  ReceiptText,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Info,
  Plus,
  Package,
  Trash2,
  Save,
  X,
  ChevronRight,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { getInvoices } from "../../invoices/services/invoiceService";

import { customerService } from "../services/customerService";
import deliveryService from "../../deliveries/services/deliveryService";
import paymentService from "../../payments/services/paymentService";

import CustomerDetailLayout from "../components/customer-details/layout/CustomerDetailLayout";
import CustomerDetailContent from "../components/customer-details/layout/CustomerDetailContent";
import CustomerDetailHeader from "../components/customer-details/header/CustomerDetailHeader";

// Details sidebar sections
import OpeningAmountSection from "../components/customer-details/sections/OpeningAmountSection";
import OpeningDeliverySection from "../components/customer-details/sections/OpeningDeliverySection";
import SecurityDepositSection from "../components/customer-details/sections/SecurityDepositSection";
import InvoicePreferenceSection from "../components/customer-details/sections/InvoicePreferenceSection";
import MessageSettingsSection from "../components/customer-details/sections/MessageSettingsSection";
import CustomerRestrictionsSection from "../components/customer-details/sections/CustomerRestrictionsSection";
import UnbalancedProductsSection from "../components/customer-details/sections/UnbalancedProductsSection";
import CustomerQRSection from "../components/customer-details/sections/CustomerQRSection";

// Horizontal customer tabs
import CustomerPaymentsSection from "../components/customer-details/tabs/CustomerPaymentsSection";
import CustomerInvoicesSection from "../components/customer-details/tabs/CustomerInvoicesSection";
import CustomerMonthlyCardSection from "../components/customer-details/tabs/CustomerMonthlyCardSection";
import CustomerDeliverySection from "../components/customer-details/tabs/CustomerDeliverySection";
import CustomerLedgerSection from "../components/customer-details/tabs/CustomerLedgerSection";
import CustomerLeavesSection from "../components/customer-details/tabs/CustomerLeavesSection";

/* ----------------------------------
   Helpers
---------------------------------- */

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function fetchCustomerInvoices(customerId) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please log in to view customer invoices.");

  const { data: business, error: businessError } = await supabase
    .from("businesses")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (businessError) throw businessError;
  if (!business?.id) throw new Error("Business account was not found.");

  const allInvoices = await getInvoices(business.id);

  return (Array.isArray(allInvoices) ? allInvoices : [])
    .filter((invoice) => String(invoice.customer_id) === String(customerId))
    .map((invoice) => ({
      ...invoice,
      invoiceNumber: invoice.invoice_number,
      invoiceDate: invoice.invoice_date,
      startDate: invoice.period_start,
      endDate: invoice.period_end,
      totalAmount: Number(invoice.total_amount || 0),
      amountToPay: Number(invoice.total_amount || 0),
      paidAmount: Number(invoice.amount_paid || 0),
      additionalCharges: Number(invoice.subtotal || 0),
      discount: Number(invoice.discount_amount || 0),
      status: invoice.status,
    }));
}

async function fetchCustomerDeliveries(customerId) {
  const [records, products] = await Promise.all([
    deliveryService.getAll({ customerId }),
    deliveryService.getProducts(),
  ]);

  const productNames = new Map(
    (products || []).map((product) => [product.id, product.name])
  );

  return (records || []).map((delivery) => ({
    ...delivery,
    items: (delivery.items || []).map((item) => ({
      ...item,
      productName:
        productNames.get(item.productId) ||
        item.productName ||
        item.productId ||
        "Product",
    })),
  }));
}

const inputClass =
  "h-10 sm:h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#20223A] outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5 transition-colors hover:border-indigo-200/70 hover:bg-white sm:p-4">
      <div className="flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-indigo-700 shadow-2xs">
        <Icon size={17} aria-hidden="true" />
      </div>

      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-xs sm:text-sm font-bold text-[#20223A]">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

function LoadingState() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F5] px-4 font-sans text-[#20223A] antialiased">
      <div
        role="status"
        aria-live="polite"
        className="w-full max-w-sm rounded-3xl border border-[#E6E4DD] bg-white p-8 text-center shadow-[0_8px_28px_rgba(32,34,58,0.05)]"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 ring-1 ring-indigo-100">
          <RefreshCw
            size={26}
            className="animate-spin text-indigo-600"
            aria-hidden="true"
          />
        </div>
        <h1 className="mt-4 text-base font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Loading Customer")}</h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-500">
          Retrieving profile, deliveries, and ledger records...
        </p>
      </div>
    </main>
  );
}

function ErrorState({ message, onRetry }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F5] px-4 py-10 font-sans text-[#20223A] antialiased">
      <div
        role="alert"
        className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-6 sm:p-8 text-center shadow-[0_8px_28px_rgba(32,34,58,0.05)]"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
          <AlertCircle size={26} aria-hidden="true" />
        </div>

        <h1 className="mt-4 text-lg sm:text-xl font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Unable to Load Customer")}</h1>

        <p className="mt-2 text-xs sm:text-sm leading-6 text-slate-500">
          {message}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95"
          >
            <RefreshCw size={15} aria-hidden="true" />{amritStaticT("Try Again")}</button>

          <Link
            to="/customers"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 active:scale-95"
          >
            <ArrowLeft size={15} aria-hidden="true" />{amritStaticT("Customers")}</Link>
        </div>
      </div>
    </main>
  );
}

function ProductField({ label, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[11px] sm:text-xs font-bold text-[#20223A]">
        {label}
      </span>
      {children}
    </label>
  );
}

/* ----------------------------------
   Customer Products
---------------------------------- */

function CustomerProducts({ customerId, customerServiceApi }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [assignments, setAssignments] = useState([]);
  const [availableProducts, setAvailableProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [defaultQuantity, setDefaultQuantity] = useState("1");

  const [editingId, setEditingId] = useState("");
  const [editingPrice, setEditingPrice] = useState("");
  const [editingQuantity, setEditingQuantity] = useState("1");
  const [confirmDeactivateItem, setConfirmDeactivateItem] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [assigned, products] = await Promise.all([
        customerServiceApi.getAssignedProducts(customerId),
        customerServiceApi.getAvailableProducts(),
      ]);

      setAssignments(assigned || []);
      setAvailableProducts(products || []);
    } catch (err) {
      setError(err?.message || "Unable to load customer products.");
    } finally {
      setLoading(false);
    }
  }, [customerId, customerServiceApi]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const assignedProductIds = new Set(
    assignments.map((item) => item.productId)
  );

  const unassignedProducts = availableProducts.filter(
    (product) => !assignedProductIds.has(product.id)
  );

  function handleProductChange(productId) {
    setSelectedProductId(productId);

    const product = availableProducts.find((item) => item.id === productId);
    setUnitPrice(product ? String(product.salePrice ?? 0) : "");
  }

  function resetForm() {
    setShowForm(false);
    setSelectedProductId("");
    setUnitPrice("");
    setDefaultQuantity("1");
  }

  async function handleAssignProduct(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedProductId) {
      setError("Please select a product.");
      return;
    }

    if (
      unitPrice === "" ||
      !Number.isFinite(Number(unitPrice)) ||
      Number(unitPrice) < 0
    ) {
      setError("Please enter a valid product rate.");
      return;
    }

    if (
      defaultQuantity === "" ||
      !Number.isFinite(Number(defaultQuantity)) ||
      Number(defaultQuantity) < 0
    ) {
      setError("Please enter a valid default quantity.");
      return;
    }

    setSaving(true);

    try {
      await customerServiceApi.assignProduct(
        customerId,
        selectedProductId,
        Number(unitPrice),
        Number(defaultQuantity)
      );

      resetForm();
      await loadProducts();
      setSuccess("Product assigned successfully.");
    } catch (err) {
      setError(err?.message || "Unable to assign product.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setEditingPrice(String(item.unitPrice));
    setEditingQuantity(String(item.defaultQuantity));
    setConfirmDeactivateItem(null);
    setError("");
    setSuccess("");
  }

  async function handleUpdateAssignment(event) {
    event.preventDefault();

    if (
      editingPrice === "" ||
      !Number.isFinite(Number(editingPrice)) ||
      Number(editingPrice) < 0
    ) {
      setError("Please enter a valid product rate.");
      return;
    }

    if (
      editingQuantity === "" ||
      !Number.isFinite(Number(editingQuantity)) ||
      Number(editingQuantity) < 0
    ) {
      setError("Please enter a valid default quantity.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await customerServiceApi.updateProductAssignment(
        editingId,
        Number(editingPrice),
        Number(editingQuantity)
      );

      setEditingId("");
      await loadProducts();
      setSuccess("Product assignment updated successfully.");
    } catch (err) {
      setError(err?.message || "Unable to update product assignment.");
    } finally {
      setSaving(false);
    }
  }

  async function executeDeactivate(item) {
    if (!item?.id) return;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await customerServiceApi.deactivateProductAssignment(item.id);
      setConfirmDeactivateItem(null);
      await loadProducts();
      setSuccess(`${item.productName} assignment removed.`);
    } catch (err) {
      setError(err?.message || "Unable to deactivate assignment.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3" aria-live="polite" aria-busy="true">
        <div className="h-16 animate-pulse rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5]" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="h-36 animate-pulse rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5]" />
          <div className="h-36 animate-pulse rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Assigned Products")}</h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Manage customer-specific products, custom rates, and default quantities.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((value) => !value);
            setError("");
            setSuccess("");
          }}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95"
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          <span>{showForm ? amritStaticT("Close") : "Assign Product"}</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-rose-600" />
          <span className="min-w-0 flex-1">{error}</span>
          <button
            type="button"
            onClick={loadProducts}
            disabled={saving || loading}
            className="shrink-0 font-bold underline underline-offset-2 disabled:opacity-50"
          >{amritStaticT("Retry")}</button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3 text-xs sm:text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />
          <span className="flex-1">{success}</span>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAssignProduct}
          className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-[#EEF0FF]/70 via-[#FAF9F5] to-white p-4 sm:p-5"
        >
          <h3 className="mb-3.5 text-sm font-extrabold text-[#20223A]">{amritStaticT("Assign New Product")}</h3>

          {unassignedProducts.length === 0 ? (
            <p className="rounded-xl border border-[#ECEAE2] bg-white p-4 text-xs sm:text-sm text-slate-500">
              All active products are already assigned to this customer.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <ProductField label="Select Product">
                  <select
                    value={selectedProductId}
                    onChange={(event) =>
                      handleProductChange(event.target.value)
                    }
                    className={inputClass}
                    required
                  >
                    <option value="">Choose product</option>
                    {unassignedProducts.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                        {product.unit ? ` (${product.unit})` : ""}
                      </option>
                    ))}
                  </select>
                </ProductField>

                <ProductField label="Customer Rate (₹)">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitPrice}
                    onChange={(event) => setUnitPrice(event.target.value)}
                    className={inputClass}
                    required
                  />
                </ProductField>

                <ProductField label="Default Quantity">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={defaultQuantity}
                    onChange={(event) => setDefaultQuantity(event.target.value)}
                    className={inputClass}
                    required
                  />
                </ProductField>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="submit"
                  disabled={saving || !selectedProductId}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}
                  <span>{saving ? amritStaticT("Saving...") : amritStaticT("Save Assignment")}</span>
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  disabled={saving}
                  className="h-10 rounded-xl border border-[#E6E4DD] bg-white px-4 text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-50"
                >{amritStaticT("Cancel")}</button>
              </div>
            </>
          )}
        </form>
      )}

      {assignments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E6E4DD] bg-[#FAF9F5] px-5 py-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
            <Package size={24} />
          </div>
          <h3 className="mt-3.5 text-base font-extrabold text-[#20223A]">{amritStaticT("No Products Assigned")}</h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-slate-500">
            Assign a product to this customer to manage custom delivery rates and default quantities.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-700 active:scale-95"
          >
            <Plus size={15} />
            <span>Assign First Product</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          {assignments.map((item) => (
            <article
              key={item.id}
              className="amrit-assigned-product-card rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs transition-all hover:border-indigo-200/80 sm:p-5"
            >
              {editingId === item.id ? (
                <form onSubmit={handleUpdateAssignment} className="space-y-3.5">
                  <h3 className="text-sm font-extrabold text-[#20223A]">{amritStaticT("Edit") + " "}{item.productName}
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <ProductField label="Rate (₹)">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={editingPrice}
                        onChange={(event) =>
                          setEditingPrice(event.target.value)
                        }
                        className={inputClass}
                        required
                      />
                    </ProductField>

                    <ProductField label="Default Quantity">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={editingQuantity}
                        onChange={(event) =>
                          setEditingQuantity(event.target.value)
                        }
                        className={inputClass}
                        required
                      />
                    </ProductField>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Save size={14} />
                      <span>{amritStaticT("Save Changes")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingId("")}
                      disabled={saving}
                      className="h-9 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs font-bold text-[#20223A]"
                    >{amritStaticT("Cancel")}</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                        <Package size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-extrabold text-[#20223A]">
                          {item.productName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {item.sku || item.unit || "Assigned product"}
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">{amritStaticT("Active")}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Customer Rate
                      </p>
                      <p className="mt-1 text-base sm:text-lg font-extrabold text-[#20223A] tabular-nums">
                        {money(item.unitPrice)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Default Qty
                      </p>
                      <p className="mt-1 text-base sm:text-lg font-extrabold text-[#20223A] tabular-nums">
                        {item.defaultQuantity}
                      </p>
                    </div>
                  </div>

                  {confirmDeactivateItem?.id === item.id ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/80 p-2.5">
                      <span className="text-[11px] font-bold text-rose-900">{amritStaticT("Remove") + " "}{item.productName}?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeactivateItem(null)}
                          disabled={saving}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700"
                        >{amritStaticT("Cancel")}</button>
                        <button
                          type="button"
                          onClick={() => void executeDeactivate(item)}
                          disabled={saving}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                        >{amritStaticT("Confirm")}</button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                      <p className="text-[11px] text-slate-400">{amritStaticT("From") + " "}{formatDate(item.effectiveFrom)}
                      </p>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          disabled={saving}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Pencil size={12} />
                          <span>{amritStaticT("Edit")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeactivateItem(item)}
                          disabled={saving}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200/80 bg-rose-50/40 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-600 hover:text-white"
                        >
                          <Trash2 size={12} />
                          <span>{amritStaticT("Remove")}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="amrit-customer-info flex items-start gap-2.5 rounded-2xl border border-indigo-100 bg-[#EEF0FF]/60 p-3.5">
        <Info size={17} className="mt-0.5 shrink-0 text-indigo-700" />
        <p className="text-[11px] sm:text-xs leading-5 text-indigo-950/80">
          Product assignment controls which items appear during delivery entry for this customer. Updating a rate does not modify past deliveries.
        </p>
      </div>
    </div>
  );
}

/* ----------------------------------
   Customer Detail Page
---------------------------------- */

export default function CustomerDetailPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { customerId } = useParams();
  const navigate = useNavigate();
  const featureAccess = useFeatureAccess();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeSection, setActiveSection] = useState("Profile");
  const [activeTab, setActiveTab] = useState("overview");

  const [createDeliveryDate, setCreateDeliveryDate] = useState("");
  const [editDeliveryDate, setEditDeliveryDate] = useState("");

  const [retryKey, setRetryKey] = useState(0);
  const [assignedProducts, setAssignedProducts] = useState([]);

  // SEO metadata
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');

    const previousDescription = descriptionMeta?.content;
    const previousRobots = robotsMeta?.content;

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    description.name = "description";
    robots.name = "robots";
    robots.content = "noindex, nofollow";

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;

      if (descriptionMeta) {
        description.content = previousDescription || "";
      } else {
        description.remove();
      }

      if (robotsMeta) {
        robots.content = previousRobots || "";
      } else {
        robots.remove();
      }
    };
  }, []);

  useEffect(() => {
    const name =
      typeof customer?.name === "string" && customer.name.trim()
        ? customer.name.trim()
        : "Customer";

    document.title = `${name} | Customer Profile | JalVyapar`;

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      const details = [
        customer?.phone ? `Phone: ${customer.phone}` : "",
        customer?.area ? `Area: ${customer.area}` : "",
      ].filter(Boolean);

      description.content = details.length
        ? `Manage ${name}'s customer profile, delivery history, payments, invoices and account details in JalVyapar. ${details.join(". ")}.`
        : `Manage ${name}'s customer profile, delivery history, payments, invoices and account details in JalVyapar.`;
    }
  }, [customer]);

  // Customer delivery, invoice & payment states
  const [customerDeliveries, setCustomerDeliveries] = useState([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [deliveriesError, setDeliveriesError] = useState("");

  const [customerInvoices, setCustomerInvoices] = useState([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);
  const [invoicesError, setInvoicesError] = useState("");

  const [customerPayments, setCustomerPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");

  const deliveryRequestRef = useRef(null);
  const invoiceRequestRef = useRef(null);
  const paymentRequestRef = useRef(null);

  const loadCustomerDeliveries = useCallback(async () => {
    if (!customer?.id) {
      setCustomerDeliveries([]);
      return;
    }

    if (deliveryRequestRef.current) {
      return deliveryRequestRef.current;
    }

    setDeliveriesError("");
    if (customerDeliveries.length === 0) {
      setDeliveriesLoading(true);
    }

    const request = fetchCustomerDeliveries(customer.id);
    deliveryRequestRef.current = request;

    try {
      const records = await request;
      setCustomerDeliveries(records);
      setDeliveriesError("");
    } catch (error) {
      console.error("Unable to load customer deliveries:", error);
      setDeliveriesError(error?.message || "Unable to load delivery records.");
    } finally {
      if (deliveryRequestRef.current === request) {
        deliveryRequestRef.current = null;
      }
      setDeliveriesLoading(false);
    }
  }, [customer?.id, customerDeliveries.length]);

  const loadCustomerInvoices = useCallback(async () => {
    if (!customer?.id) {
      setCustomerInvoices([]);
      return;
    }

    if (invoiceRequestRef.current) {
      return invoiceRequestRef.current;
    }

    setInvoicesError("");
    if (customerInvoices.length === 0) {
      setInvoicesLoading(true);
    }

    const request = fetchCustomerInvoices(customer.id);
    invoiceRequestRef.current = request;

    try {
      const records = await request;
      setCustomerInvoices(Array.isArray(records) ? records : []);
      setInvoicesError("");
    } catch (error) {
      console.error("Unable to load customer invoices:", error);
      setInvoicesError(
        error?.message || "Unable to load customer invoices."
      );
    } finally {
      if (invoiceRequestRef.current === request) {
        invoiceRequestRef.current = null;
      }
      setInvoicesLoading(false);
    }
  }, [customer?.id, customerInvoices.length]);

  const loadCustomerPayments = useCallback(async () => {
    if (!customer?.id) {
      setCustomerPayments([]);
      return;
    }

    if (paymentRequestRef.current) {
      return paymentRequestRef.current;
    }

    setPaymentsError("");
    if (customerPayments.length === 0) {
      setPaymentsLoading(true);
    }

    const request = paymentService.getCustomerPayments(customer.id);
    paymentRequestRef.current = request;

    try {
      const records = await request;
      setCustomerPayments(Array.isArray(records) ? records : []);
      setPaymentsError("");
    } catch (error) {
      console.error("Unable to load customer payments:", error);
      setPaymentsError(error?.message || "Unable to load customer payments.");
    } finally {
      if (paymentRequestRef.current === request) {
        paymentRequestRef.current = null;
      }
      setPaymentsLoading(false);
    }
  }, [customer?.id, customerPayments.length]);

  const handleAddCustomerPayment = useCallback(
    async (paymentData) => {
      if (!customer?.id) {
        throw new Error("Customer details are not available.");
      }

      setPaymentsError("");

      try {
        const createdPayment = await paymentService.createPayment({
          ...paymentData,
          customerId: customer.id,
          purpose: "customer_payment",
        });

        setCustomerPayments((currentPayments) => [
          createdPayment,
          ...currentPayments,
        ]);

        // Refresh invoices and payments immediately so invoice paid/balance updates live
        await Promise.all([
          loadCustomerInvoices(),
          loadCustomerPayments(),
        ]);

        window.dispatchEvent(new Event("amrit-jal-invoices-updated"));

        return createdPayment;
      } catch (error) {
        console.error("Unable to create customer payment:", error);
        setPaymentsError(error?.message || "Unable to save customer payment.");
        throw error;
      }
    },
    [customer?.id, loadCustomerInvoices, loadCustomerPayments]
  );

  useEffect(() => {
    let active = true;

    const isValidUUID =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        customerId || ""
      );

    if (!isValidUUID) {
      setCustomer(null);
      setLoadError(
        "Invalid customer ID. Please open a valid customer record."
      );
      setLoading(false);
      setAssignedProducts([]);
      setCustomerInvoices([]);
      setCustomerDeliveries([]);
      setCustomerPayments([]);
      setInvoicesLoading(false);
      setDeliveriesLoading(false);
      setPaymentsLoading(false);
      setInvoicesError("");
      setDeliveriesError("");
      setPaymentsError("");

      return () => {
        active = false;
      };
    }

    setLoading(true);
    setLoadError("");
    setCustomer(null);
    setAssignedProducts([]);

    setCustomerInvoices([]);
    setCustomerDeliveries([]);
    setCustomerPayments([]);

    setInvoicesLoading(true);
    setInvoicesError("");

    setDeliveriesLoading(true);
    setDeliveriesError("");

    setPaymentsLoading(true);
    setPaymentsError("");

    void customerService
      .getById(customerId)
      .then((result) => {
        if (!active) return;

        if (result) {
          setCustomer(result);
          setLoadError("");
        } else {
          setCustomer(null);
          setLoadError("This customer could not be found.");
        }
      })
      .catch((error) => {
        console.error("Failed to load customer:", error);
        if (active) {
          setCustomer(null);
          setLoadError(error?.message || "Unable to load customer details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    void customerService
      .getAssignedProducts(customerId)
      .then((result) => {
        if (active) setAssignedProducts(result || []);
      })
      .catch((error) => {
        console.error("Unable to load assigned products:", error);
        if (active) setAssignedProducts([]);
      });

    const initialInvoiceRequest = fetchCustomerInvoices(customerId);
    invoiceRequestRef.current = initialInvoiceRequest;

    void initialInvoiceRequest
      .then((invoices) => {
        if (active) setCustomerInvoices(invoices);
      })
      .catch((error) => {
        console.error("Unable to load customer invoices:", error);
        if (active) {
          setInvoicesError(
            error?.message || "Unable to load customer invoices."
          );
          setCustomerInvoices([]);
        }
      })
      .finally(() => {
        if (invoiceRequestRef.current === initialInvoiceRequest) {
          invoiceRequestRef.current = null;
        }
        if (active) setInvoicesLoading(false);
      });

    const initialDeliveryRequest = fetchCustomerDeliveries(customerId);
    deliveryRequestRef.current = initialDeliveryRequest;

    void initialDeliveryRequest
      .then((records) => {
        if (active) setCustomerDeliveries(records);
      })
      .catch((error) => {
        console.error("Unable to load customer deliveries:", error);
        if (active) {
          setDeliveriesError(
            error?.message || "Unable to load delivery records."
          );
          setCustomerDeliveries([]);
        }
      })
      .finally(() => {
        if (deliveryRequestRef.current === initialDeliveryRequest) {
          deliveryRequestRef.current = null;
        }
        if (active) setDeliveriesLoading(false);
      });

    const initialPaymentRequest =
      paymentService.getCustomerPayments(customerId);
    paymentRequestRef.current = initialPaymentRequest;

    void initialPaymentRequest
      .then((records) => {
        if (active) {
          setCustomerPayments(Array.isArray(records) ? records : []);
        }
      })
      .catch((error) => {
        console.error("Unable to load customer payments:", error);
        if (active) {
          setPaymentsError(
            error?.message || "Unable to load customer payments."
          );
          setCustomerPayments([]);
        }
      })
      .finally(() => {
        if (paymentRequestRef.current === initialPaymentRequest) {
          paymentRequestRef.current = null;
        }
        if (active) setPaymentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [customerId, retryKey]);

  useEffect(() => {
    const handleDeliveryUpdate = () => {
      void loadCustomerDeliveries();
    };
    window.addEventListener(
      "amrit-jal-deliveries-updated",
      handleDeliveryUpdate
    );
    return () => {
      window.removeEventListener(
        "amrit-jal-deliveries-updated",
        handleDeliveryUpdate
      );
    };
  }, [loadCustomerDeliveries]);

  useEffect(() => {
    const handlePaymentUpdate = () => {
      void loadCustomerPayments();
      void loadCustomerInvoices();
    };
    window.addEventListener("amrit-jal-payments-updated", handlePaymentUpdate);
    return () => {
      window.removeEventListener(
        "amrit-jal-payments-updated",
        handlePaymentUpdate
      );
    };
  }, [loadCustomerPayments, loadCustomerInvoices]);

  useEffect(() => {
    const handleInvoiceUpdate = () => {
      void loadCustomerInvoices();
    };
    window.addEventListener("amrit-jal-invoices-updated", handleInvoiceUpdate);
    return () => {
      window.removeEventListener(
        "amrit-jal-invoices-updated",
        handleInvoiceUpdate
      );
    };
  }, [loadCustomerInvoices]);

  const customerLedgerEntries = useMemo(
    () =>
      customerPayments.map((payment) => ({
        ...payment,
        date: payment.date || payment.createdAt,
        type: "payment",
        description:
          payment.notes?.trim() ||
          `Payment received (${payment.method || "Cash"})`,
        debit: 0,
        credit: Number(payment.amount) || 0,
        referenceNumber: payment.referenceNo || "",
        balance: null,
      })),
    [customerPayments]
  );

  const totalInvoice = useMemo(
    () =>
      customerInvoices.reduce(
        (total, invoice) =>
          total + Number(invoice.totalAmount ?? invoice.total_amount ?? 0),
        0
      ),
    [customerInvoices]
  );

  const totalPaid = useMemo(
    () =>
      customerPayments.reduce(
        (total, payment) => total + Number(payment.amount ?? 0),
        0
      ),
    [customerPayments]
  );

  const totalDeliveredValue = useMemo(
    () =>
      customerDeliveries.reduce(
        (total, delivery) => total + Number(delivery.amount ?? 0),
        0
      ),
    [customerDeliveries]
  );

  const netLedgerBalance = totalInvoice - totalPaid;

  const customerLedgerSummary = {
    totalInvoice,
    totalPaid,
    totalDue: Math.max(0, netLedgerBalance),
    totalAdvance: Math.max(0, -netLedgerBalance),
  };

  const ledgerLoading = paymentsLoading || invoicesLoading;
  const ledgerError = paymentsError || invoicesError;

  if (loading) return <LoadingState />;

  if (!customer || loadError) {
    return (
      <ErrorState
        message={loadError || "Customer could not be found."}
        onRetry={() => setRetryKey((value) => value + 1)}
      />
    );
  }

  const customerName =
    typeof customer.name === "string" && customer.name.trim()
      ? customer.name.trim()
      : "Unnamed Customer";

  const netCustomerBalance =
    Number(customer.openingBalance || 0) + totalDeliveredValue - totalPaid;

  const isAdvance = netCustomerBalance < 0;
  const liveDueAmount = Math.max(0, netCustomerBalance);
  const advanceAmount = Math.max(0, -netCustomerBalance);

  const menuItems = [
    {
      name: "Customer Profile",
      description: "Update customer basic details.",
      icon: UserRound,
      section: "Profile",
      available: true,
    },
    {
      name: "Customer Product",
      description: "Assign specific product to customer with specific rate.",
      icon: Package,
      section: "Products",
      available: true,
    },
    {
      name: "Opening Amount",
      description: "Add opening balance details for this customer.",
      icon: Wallet,
      section: "Opening Amount",
      available: true,
    },
    {
      name: "Opening Delivery",
      description:
        "Add previous delivered products for which you need to receive empty container.",
      icon: Truck,
      section: "Opening Delivery",
      available: true,
    },
    {
      name: "Security Deposit",
      description: "Add security deposit for this customer.",
      icon: CreditCard,
      section: "Security Deposit",
      available: true,
    },
    {
      name: "Customer Invoice Preference",
      description: "Set customer invoice preference.",
      icon: ReceiptText,
      section: "Invoice Preference",
      available: true,
    },
    {
      name: "SMS Setting",
      description: "SMS settings for this customer.",
      icon: FileText,
      section: "Message Settings",
      available: true,
    },
    {
      name: "Warn / Block",
      description: "Manage customer delivery restrictions",
      icon: ShieldCheck,
      section: "Warn / Block",
      available: true,
    },
    {
      name: "Unbalanced Products",
      description: "View outstanding empty container records",
      icon: Droplets,
      section: "Unbalanced Products",
      available: true,
    },
    {
      name: "Customer QR Code",
      description: "Share customer QR code.",
      icon: FileText,
      section: "Customer QR Code",
      available: true,
    },
    {
      name: "Invite to Customer App",
      description: "Invite customer to the customer application",
      icon: UserRound,
      section: "Invite",
      available: false,
    },
  ];

  const activeMenuItem = menuItems.find(
    (item) => item.section === activeSection
  );

  const tabToSection = {
    overview: "Profile",
    payments: "Payments",
    invoices: "Invoices",
    "monthly-card": "Monthly Card",
    deliveries: "Deliveries",
    ledger: "Ledger",
    leaves: "Leaves",
    "unbalance-products": "Tab Unbalanced Products",
  };

  function handleTabChange(nextTab) {
    if(!featureAccess.canSection(tabToSection[nextTab] || "Profile")){navigate("/subscription",{state:{lockedFeature:nextTab}});return;}
    setActiveTab(nextTab);
    setActiveSection(tabToSection[nextTab] || "Profile");
  }

  function handleSectionChange(nextSection) {
    if(!featureAccess.canSection(nextSection)){navigate("/subscription",{state:{lockedFeature:nextSection}});return;}
    setActiveSection(nextSection);

    const sectionToTab = {
      Profile: "overview",
      Payments: "payments",
      Invoices: "invoices",
      "Monthly Card": "monthly-card",
      Deliveries: "deliveries",
      Ledger: "ledger",
      Leaves: "leaves",
      "Tab Unbalanced Products": "unbalance-products",
    };

    setActiveTab(sectionToTab[nextSection] || "overview");
  }

  function renderSection() {
    if(!featureAccess.canSection(activeSection))return <Link to="/subscription" className="inline-flex rounded-xl bg-indigo-600 px-4 py-3 text-white">Premium plan required · Subscribe</Link>;
    switch (activeSection) {
      case "Profile":
        return (
          <div className="space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Customer Profile")}</h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
                  Contact information, pricing & account registration details.
                </p>
              </div>

              <Link
                to={`/customers/${customer.id}/edit`}
                className="inline-flex h-9 sm:h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 sm:px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95"
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit Profile</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5">
              <DetailItem
                icon={UserRound}
                label="Customer Name"
                value={customerName}
              />

              <DetailItem
                icon={Phone}
                label="Mobile Number"
                value={customer.phone}
              />

              <DetailItem
                icon={MapPin}
                label="Full Address"
                value={customer.address}
              />

              <DetailItem icon={MapPin} label="Area" value={customer.area} />

              <DetailItem
                icon={Droplets}
                label="Price Per Jar"
                value={money(customer.jarRate)}
              />

              <DetailItem
                icon={Wallet}
                label="Opening Balance"
                value={money(customer.openingBalance)}
              />

              <DetailItem
                icon={FileText}
                label="Additional Notes"
                value={customer.notes}
              />

              <DetailItem
                icon={CalendarDays}
                label="Registration Date"
                value={formatDate(customer.createdAt)}
              />
            </div>
          </div>
        );

      case "Products":
        return (
          <CustomerProducts
            customerId={customer.id}
            customerServiceApi={customerService}
          />
        );

      case "Opening Amount":
        return <OpeningAmountSection customer={customer} />;

      case "Opening Delivery":
        return (
          <OpeningDeliverySection
            customer={customer}
            assignments={assignedProducts}
          />
        );

      case "Security Deposit":
        return <SecurityDepositSection customer={customer} />;

      case "Invoice Preference":
        return <InvoicePreferenceSection customer={customer} />;

      case "Message Settings":
        return <MessageSettingsSection customer={customer} />;

      case "Warn / Block":
        return <CustomerRestrictionsSection customer={customer} />;

      case "Unbalanced Products":
      case "Tab Unbalanced Products":
        return <UnbalancedProductsSection products={[]} />;

      case "Customer QR Code":
        return (
          <CustomerQRSection customer={customer} businessName="Amrit Jal" />
        );

      case "Payments":
        return (
          <CustomerPaymentsSection
            customer={customer}
            payments={customerPayments}
            loading={paymentsLoading}
            error={paymentsError}
            onRetry={loadCustomerPayments}
            onAddPayment={handleAddCustomerPayment}
          />
        );

      case "Invoices":
        return (
          <CustomerInvoicesSection
            customer={customer}
            invoices={customerInvoices}
            loading={invoicesLoading}
            error={invoicesError}
            onInvoiceClick={(invoice) => {
              if (invoice?.id) {
                navigate(`/invoices/${invoice.id}`);
              }
            }}
          />
        );

      case "Monthly Card":
        return (
          <CustomerMonthlyCardSection
            customer={customer}
            transactions={customerDeliveries}
            loading={deliveriesLoading}
            error={deliveriesError}
            onAddDelivery={(date) => {
              if (!date) return;
              setCreateDeliveryDate(date);
              setActiveSection("Deliveries");
              setActiveTab("deliveries");
            }}
            onEditDelivery={(date) => {
              if (!date) return;
              setEditDeliveryDate(date);
              setActiveSection("Deliveries");
              setActiveTab("deliveries");
            }}
            onDeleteDelivery={async (deliveryId) => {
              if (!deliveryId) {
                throw new Error("Delivery ID not found.");
              }
              await deliveryService.delete(deliveryId);
              await loadCustomerDeliveries();
            }}
          />
        );

      case "Deliveries":
        return (
          <CustomerDeliverySection
            customer={customer}
            deliveries={customerDeliveries}
            loading={deliveriesLoading}
            error={deliveriesError}
            onRefresh={loadCustomerDeliveries}
            createDeliveryDate={createDeliveryDate}
            onCreateDeliveryHandled={() => setCreateDeliveryDate("")}
            assignedProducts={assignedProducts}
            editDeliveryDate={editDeliveryDate}
            onEditDeliveryHandled={() => setEditDeliveryDate("")}
          />
        );

      case "Ledger":
        return (
          <CustomerLedgerSection
            customer={customer}
            ledgerEntries={customerLedgerEntries}
            summary={customerLedgerSummary}
            loading={ledgerLoading}
            error={ledgerError}
          />
        );

      case "Leaves":
        return <CustomerLeavesSection customer={customer} leaves={[]} />;

      default:
        return (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#E6E4DD] bg-[#FAF9F5] px-5 py-12 text-center">
            <div className="flex size-13 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <Info size={24} />
            </div>

            <h2 className="mt-4 text-base sm:text-lg font-extrabold text-[#20223A]">
              {activeMenuItem?.name || "Customer Feature"}
            </h2>

            <p className="mt-1.5 max-w-md text-xs sm:text-sm leading-6 text-slate-500">
              {activeMenuItem?.description}
            </p>

            <span className="mt-4 rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              Not configured yet
            </span>
          </div>
        );
    }
  }

  return (
    <CustomerDetailLayout
      header={
        <div className="space-y-3">
          <nav aria-label={amritStaticT("Breadcrumb")}>
            <Link
              to="/customers"
              className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95"
            >
              <ArrowLeft
                size={15}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>Back to Customers</span>
            </Link>
          </nav>

          <CustomerDetailHeader
            customer={customer}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            balanceJars={0}
            dueAmount={isAdvance ? advanceAmount : liveDueAmount}
            advanceAmount={advanceAmount}
            isAdvance={isAdvance}
            dueLabel={isAdvance ? "Advance Amount" : "Due Amount"}
            pastDue={0}
            currentDue={0}
          />
        </div>
      }
      sidebar={
        activeTab === "overview" ? (
          <aside
            aria-label={amritStaticT("Customer settings menu")}
            className="amrit-customer-settings w-full min-w-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
          >
            <div className="border-b border-[#F1EFEA] bg-[#FAF9F5]/60 px-3.5 py-2.5 sm:px-5 sm:py-3.5">
              <h2 className="text-xs sm:text-sm font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Account Settings")}</h2>
              <p className="mt-0.5 hidden text-[11px] text-slate-500 lg:block">
                Profile, pricing, deposits & preferences
              </p>
            </div>

            {/* Mobile: compact horizontal pill strip. Desktop: vertical sidebar */}
            <nav data-aj-mobile-toolbar className="flex gap-1.5 overflow-x-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:p-3 lg:flex-col lg:gap-0 lg:overflow-visible lg:p-0 lg:divide-y lg:divide-[#F1EFEA]">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const selected = activeSection === item.section;

                return (
                  <button
                    key={item.section}
                    type="button"
                    onClick={() => handleSectionChange(item.section)}
                    aria-current={selected ? "page" : undefined}
                    title={item.name}
                    className={`group flex min-w-[78px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition-all duration-150 active:scale-95 sm:min-w-[92px] sm:px-3 sm:py-2.5 lg:w-full lg:min-w-0 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-none lg:border-0 lg:px-4 lg:py-3 lg:text-left lg:active:scale-100 ${
                      selected
                        ? "border-[#20223A] bg-[#20223A] text-white lg:border-transparent lg:bg-indigo-50/70 lg:text-[#20223A]"
                        : "border-[#ECEAE2] bg-[#FAF9F5] text-slate-700 hover:bg-white lg:border-transparent lg:bg-white lg:hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors sm:size-8 lg:size-9 lg:rounded-xl ${
                        selected
                          ? "bg-white/15 text-indigo-200 lg:bg-indigo-600 lg:text-white"
                          : "bg-white text-slate-500 ring-1 ring-[#ECEAE2] group-hover:text-indigo-600 lg:bg-[#FAF9F5]"
                      }`}
                    >
                      <Icon size={15} className="sm:hidden" />
                      <Icon size={16} className="hidden sm:block lg:hidden" />
                      <Icon size={17} className="hidden lg:block" />
                    </span>

                    <span className="min-w-0 lg:flex-1">
                      <span
                        className={`block max-w-[76px] truncate text-[10px] font-bold leading-tight sm:max-w-[90px] sm:text-[11px] lg:max-w-none lg:text-[13px] ${
                          selected
                            ? "text-white lg:text-indigo-950"
                            : "text-[#20223A]"
                        }`}
                      >
                        {item.name}
                      </span>

                      <span className="mt-0.5 hidden text-[11px] leading-4 text-slate-500 lg:block">
                        {item.description}
                      </span>
                    </span>

                    <ChevronRight
                      size={15}
                      className={`hidden shrink-0 transition-transform lg:block ${
                        selected
                          ? "translate-x-0.5 text-indigo-600"
                          : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-slate-500"
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </aside>
        ) : null
      }
    >
      <div className="pb-20 sm:pb-4">
        <CustomerDetailContent
          activeMenuItem={activeMenuItem}
          customerName={customerName}
        >
          {renderSection()}
        </CustomerDetailContent>

        <footer className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
          <CheckCircle2
            size={13}
            className="text-indigo-600"
            aria-hidden="true"
          />
          <span>JalVyapar · Customer Account</span>
        </footer>
      </div>
    </CustomerDetailLayout>
  );
}

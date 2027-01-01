import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  FileText,
  Info,
  LoaderCircle,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { getInvoiceById, updateInvoice } from "../services/invoiceService";
import { formatInvoiceNumber, toNumber } from "../utils/invoiceUtils";
import InvoicePreview from "../components/InvoicePreview";
import InvoiceStatusBadge from "../components/InvoiceStatusBadge";

// ========================================
// HELPERS & SEO
// ========================================

const formatLocalISO = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getDatePresets = () => {
  const now = new Date();
  const todayStr = formatLocalISO(now);

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  return [
    { label: "Today", start: todayStr, end: todayStr },
    { label: "Last 7 Days", start: formatLocalISO(sevenDaysAgo), end: todayStr },
    { label: "This Month", start: formatLocalISO(monthStart), end: todayStr },
    {
      label: "Last Month",
      start: formatLocalISO(prevMonthStart),
      end: formatLocalISO(prevMonthEnd),
    },
  ];
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  if (!year || !month || !day) return "—";
  return `${day}/${month}/${year}`;
};

function upsertMeta(name, content) {
  const existing = document.head.querySelector(`meta[name="${name}"]`);
  const tag = existing || document.createElement("meta");
  const prevContent = existing?.getAttribute("content") ?? null;

  tag.setAttribute("name", name);
  tag.setAttribute("content", content);
  if (!existing) document.head.appendChild(tag);

  return { tag, existed: Boolean(existing), prevContent };
}

// ========================================
// STYLES & SHARED COMPONENTS
// ========================================

const sectionClass =
  "min-w-0 rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-6";

const inputClass =
  "min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

function StepHeading({ number, title, description, icon: Icon }) {
  return (
    <div className="mb-3.5 flex min-w-0 items-start gap-2.5 sm:mb-5 sm:gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100 sm:size-10">
        <Icon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F46E5]">
          STEP {number}
        </span>

        <h2 className="mt-0.5 text-sm font-extrabold leading-5 text-[#20223A] sm:text-base">
          {title}
        </h2>

        <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs">
          {description}
        </p>
      </div>
    </div>
  );
}

function Message({ children, tone = "info" }) {
  const styles = {
    info: "border-indigo-200 bg-indigo-50 text-[#4F46E5]",
    error: "border-rose-200 bg-rose-50 text-rose-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
  };

  const Icon = tone === "error" ? AlertCircle : Info;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-5 sm:text-sm ${styles[tone]}`}
    >
      <Icon size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function LostJarCard({ label, value, setter, rate, field, saving }) {
  const quantity = Math.max(0, Number(value) || 0);
  const charge = quantity * rate;

  return (
    <div className="flex min-w-0 items-center justify-between gap-2.5 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/65 p-3 sm:block sm:p-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-extrabold text-[#20223A] sm:text-sm">
          {label}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {currency(rate)} / jar
        </p>
        <p className="mt-1 text-xs font-extrabold tabular-nums text-emerald-700">
          {currency(charge)}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:mt-3 sm:justify-between">
        <button
          type="button"
          disabled={saving || quantity <= 0}
          onClick={() => setter(String(Math.max(0, quantity - 1)))}
          aria-label={`Decrease ${label} lost quantity`}
          className="flex size-10 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 touch-manipulation"
        >
          <Minus size={15} />
        </button>

        <input
          id={field}
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          value={value}
          disabled={saving}
          onChange={(e) => setter(e.target.value)}
          aria-label={`${label} lost quantity`}
          className="h-10 w-12 rounded-xl border border-[#E6E3DC] bg-white px-1 text-center text-sm font-extrabold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 sm:w-14"
        />

        <button
          type="button"
          disabled={saving}
          onClick={() => setter(String(quantity + 1))}
          aria-label={`Increase ${label} lost quantity`}
          className="flex size-10 items-center justify-center rounded-xl bg-[#4F46E5] text-white transition hover:bg-[#4338CA] disabled:opacity-50 touch-manipulation"
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}

// ========================================
// INVOICE EDIT PAGE (5-STEP FLOW)
// ========================================

export default function InvoiceEditPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { invoiceId } = useParams();
  const navigate = useNavigate();

  const [businessId, setBusinessId] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [customerPaymentCredit, setCustomerPaymentCredit] = useState(0);

  // Step 01: Dates
  const [invoiceDate, setInvoiceDate] = useState("");
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");

  // Step 03: Delivery & Custom Lines
  const [deliveryLines, setDeliveryLines] = useState([]);
  const [selectedLineIds, setSelectedLineIds] = useState([]);

  // Step 04: Lost Jars, Extra Charges & Discount
  const [thermalLostQty, setThermalLostQty] = useState("0");
  const [capsuleLostQty, setCapsuleLostQty] = useState("0");
  const [dispenserLostQty, setDispenserLostQty] = useState("0");
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [discountAmountInput, setDiscountAmountInput] = useState("0");

  const [invoiceSettings, setInvoiceSettings] = useState({
    thermal_jar_charge: 600,
    capsule_jar_charge: 200,
    dispenser_jar_charge: 150,
  });

  // Step 05: Notes
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [pageError, setPageError] = useState("");

  const datePresets = useMemo(() => getDatePresets(), []);

  // ======================================
  // LOAD INVOICE, CUSTOMER & SETTINGS
  // ======================================

  const loadData = useCallback(async () => {
    if (!invoiceId) {
      setLoadError("Invoice ID is missing.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in to edit this invoice.");

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) throw new Error("Business profile not found.");

      setBusinessId(business.id);

      const [invoiceData, settingsResult] = await Promise.all([
        getInvoiceById(invoiceId, business.id),
        supabase
          .from("business_invoice_settings")
          .select(
            "thermal_jar_charge, capsule_jar_charge, dispenser_jar_charge"
          )
          .eq("business_id", business.id)
          .maybeSingle(),
      ]);

      const settings = {
        thermal_jar_charge: Number(
          settingsResult.data?.thermal_jar_charge ?? 600
        ),
        capsule_jar_charge: Number(
          settingsResult.data?.capsule_jar_charge ?? 200
        ),
        dispenser_jar_charge: Number(
          settingsResult.data?.dispenser_jar_charge ?? 150
        ),
      };
      setInvoiceSettings(settings);

      const [{ data: customerData }, { data: paymentsData }, { data: otherInvoices }] =
        await Promise.all([
          supabase
            .from("customers")
            .select("id, name, phone, address, area, jar_rate")
            .eq("id", invoiceData.customer_id)
            .eq("business_id", business.id)
            .maybeSingle(),
          supabase
            .from("payments")
            .select("amount, purpose")
            .eq("business_id", business.id)
            .eq("customer_id", invoiceData.customer_id),
          supabase
            .from("invoices")
            .select("id, total_amount, status, invoice_date, created_at")
            .eq("business_id", business.id)
            .eq("customer_id", invoiceData.customer_id)
            .neq("status", "void")
            .order("invoice_date", { ascending: true })
            .order("created_at", { ascending: true }),
        ]);

      // Calculate available customer payment credit for this invoice
      const totalPaidByCustomer = (paymentsData || [])
        .filter((p) => !p.purpose || p.purpose === "customer_payment")
        .reduce((sum, p) => sum + toNumber(p.amount), 0);

      let priorInvoicesTotal = 0;
      for (const inv of otherInvoices || []) {
        if (String(inv.id) === String(invoiceData.id)) break;
        priorInvoicesTotal += toNumber(inv.total_amount);
      }

      const availableCreditForThisInvoice = Math.max(
        toNumber(invoiceData.amount_paid),
        Math.max(0, totalPaidByCustomer - priorInvoicesTotal)
      );
      setCustomerPaymentCredit(availableCreditForThisInvoice);

      setInvoice(invoiceData);
      setCustomer(
        customerData ?? {
          id: invoiceData.customer_id,
          name: invoiceData.customerName,
          phone: invoiceData.customerPhone,
          address: invoiceData.customerAddress,
        }
      );

      setInvoiceDate(String(invoiceData.invoice_date || "").slice(0, 10));
      setPeriodStart(String(invoiceData.period_start || "").slice(0, 10));
      setPeriodEnd(String(invoiceData.period_end || "").slice(0, 10));
      setDiscountAmountInput(String(toNumber(invoiceData.discount_amount)));
      setNotes(invoiceData.notes || "");

      // Separate lost-jar & extra charge lines from delivery lines
      let thermal = 0;
      let capsule = 0;
      let dispenser = 0;
      let extra = 0;
      const regularLines = [];

      (invoiceData.items || []).forEach((line, idx) => {
        const desc = String(line.description || "").trim();
        const lower = desc.toLowerCase();
        const qty = toNumber(line.quantity);
        const lineTotal = toNumber(line.line_total ?? line.amount);

        if (!line.source_delivery_item_id && lower.includes("lost 20l thermal")) {
          thermal += qty;
        } else if (
          !line.source_delivery_item_id &&
          lower.includes("lost 20l capsule")
        ) {
          capsule += qty;
        } else if (
          !line.source_delivery_item_id &&
          lower.includes("lost dispenser")
        ) {
          dispenser += qty;
        } else if (
          !line.source_delivery_item_id &&
          lower === "additional charges"
        ) {
          extra += lineTotal;
        } else {
          regularLines.push({
            id: line.id || `line-${idx}`,
            delivery_date: line.delivery_date || invoiceData.invoice_date,
            description: desc || "Water jar delivery",
            quantity: qty || 1,
            unit_price: toNumber(line.unit_price ?? line.rate),
            product_id: line.product_id || null,
            source_delivery_item_id: line.source_delivery_item_id || null,
          });
        }
      });

      setThermalLostQty(String(thermal));
      setCapsuleLostQty(String(capsule));
      setDispenserLostQty(String(dispenser));
      setAdditionalCharges(String(extra));
      setDeliveryLines(regularLines);
      setSelectedLineIds(regularLines.map((l) => l.id));
    } catch (err) {
      console.error("Failed to load invoice for edit:", err);
      setLoadError(err?.message || "Unable to load invoice.");
    } finally {
      setLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // ======================================
  // SEO METADATA
  // ======================================

  useEffect(() => {
    const previousTitle = document.title;
    const invoiceNum = invoice?.invoice_number
      ? formatInvoiceNumber(invoice.invoice_number)
      : "Edit Invoice";

    document.title = `Edit ${invoiceNum} | JalVyapar`;

    const description = upsertMeta(
      "description",
      `Edit invoice dates, deliveries, lost jar charges and discount for ${invoiceNum} in JalVyapar.`
    );
    const robots = upsertMeta("robots", "noindex, nofollow, noarchive");

    return () => {
      document.title = previousTitle;
      for (const item of [description, robots]) {
        if (item.existed) {
          if (item.prevContent === null) item.tag.removeAttribute("content");
          else item.tag.setAttribute("content", item.prevContent);
        } else {
          item.tag.remove();
        }
      }
    };
  }, [invoice]);

  // ======================================
  // CALCULATIONS (LIVE UPDATE ON ADD/REMOVE/EDIT)
  // ======================================

  const activeDeliveryLines = useMemo(() => {
    const selected = new Set(selectedLineIds.map(String));
    return deliveryLines.filter((line) => selected.has(String(line.id)));
  }, [deliveryLines, selectedLineIds]);

  const subtotal = useMemo(
    () =>
      activeDeliveryLines.reduce(
        (sum, line) =>
          sum + Number(line.quantity || 0) * Number(line.unit_price || 0),
        0
      ),
    [activeDeliveryLines]
  );

  const totalJars = useMemo(
    () =>
      activeDeliveryLines.reduce(
        (sum, line) => sum + Number(line.quantity || 0),
        0
      ),
    [activeDeliveryLines]
  );

  const lostJarCharges = useMemo(() => {
    const thermal =
      Math.max(0, Number(thermalLostQty) || 0) *
      invoiceSettings.thermal_jar_charge;
    const capsule =
      Math.max(0, Number(capsuleLostQty) || 0) *
      invoiceSettings.capsule_jar_charge;
    const dispenser =
      Math.max(0, Number(dispenserLostQty) || 0) *
      invoiceSettings.dispenser_jar_charge;

    return Number((thermal + capsule + dispenser).toFixed(2));
  }, [thermalLostQty, capsuleLostQty, dispenserLostQty, invoiceSettings]);

  const manualAdditionalCharges = Math.max(0, Number(additionalCharges) || 0);

  const additionalAmountTotal = Number(
    (lostJarCharges + manualAdditionalCharges).toFixed(2)
  );

  const discountNumber =
    discountAmountInput.trim() === "" ? 0 : Number(discountAmountInput);

  const discountAmount = Number.isFinite(discountNumber)
    ? Math.max(0, discountNumber)
    : 0;

  const discountableSubtotal = Number(
    (subtotal + additionalAmountTotal).toFixed(2)
  );

  const estimatedInvoiceTotal = Number(
    Math.max(0, discountableSubtotal - discountAmount).toFixed(2)
  );

  const appliedPaid = Math.min(estimatedInvoiceTotal, customerPaymentCredit);
  const advanceAfterUpdate = Math.max(
    0,
    Number((customerPaymentCredit - estimatedInvoiceTotal).toFixed(2))
  );
  const remainingBalance = Math.max(
    0,
    Number((estimatedInvoiceTotal - appliedPaid).toFixed(2))
  );

  const allLinesSelected =
    deliveryLines.length > 0 &&
    deliveryLines.every((line) =>
      selectedLineIds.some((id) => String(id) === String(line.id))
    );

  // ======================================
  // LINE HANDLERS (ADD, REMOVE, TOGGLE, EDIT)
  // ======================================

  function toggleLine(lineId) {
    setSelectedLineIds((current) => {
      const exists = current.some((id) => String(id) === String(lineId));
      return exists
        ? current.filter((id) => String(id) !== String(lineId))
        : [...current, lineId];
    });
    setPageError("");
  }

  function selectAllLines() {
    setSelectedLineIds(
      allLinesSelected ? [] : deliveryLines.map((line) => line.id)
    );
    setPageError("");
  }

  function addCustomLine() {
    const newId = `custom-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const defaultRate = toNumber(customer?.jar_rate) || 0;
    const newLine = {
      id: newId,
      delivery_date: invoiceDate || formatLocalISO(new Date()),
      description: "Water jar delivery",
      quantity: 1,
      unit_price: defaultRate,
      product_id: null,
      source_delivery_item_id: null,
    };

    setDeliveryLines((prev) => [...prev, newLine]);
    setSelectedLineIds((prev) => [...prev, newId]);
    setPageError("");
  }

  function removeLine(lineId) {
    setDeliveryLines((prev) =>
      prev.filter((line) => String(line.id) !== String(lineId))
    );
    setSelectedLineIds((prev) =>
      prev.filter((id) => String(id) !== String(lineId))
    );
    setPageError("");
  }

  function updateLineField(lineId, field, value) {
    setDeliveryLines((prev) =>
      prev.map((line) =>
        String(line.id) === String(lineId)
          ? { ...line, [field]: value }
          : line
      )
    );
    setPageError("");
  }

    // ======================================
  // SUBMIT UPDATE + SYNC CUSTOMER PAYMENTS
  // ======================================

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || !businessId || !invoiceId) return;

    setPageError("");

    if (!invoiceDate || !periodStart || !periodEnd) {
      setPageError("Please complete all required date fields.");
      return;
    }

    if (periodStart > periodEnd) {
      setPageError("Billing period start date cannot be after the end date.");
      return;
    }

    if (activeDeliveryLines.length === 0) {
      setPageError("Please keep or add at least one delivery item.");
      return;
    }

    const lostJarQuantities = [
      thermalLostQty,
      capsuleLostQty,
      dispenserLostQty,
    ];

    if (
      lostJarQuantities.some(
        (qty) =>
          qty === "" || !Number.isInteger(Number(qty)) || Number(qty) < 0
      )
    ) {
      setPageError(
        "Lost-jar quantities must be whole numbers of zero or more."
      );
      return;
    }

    if (
      additionalCharges === "" ||
      !Number.isFinite(Number(additionalCharges)) ||
      Number(additionalCharges) < 0
    ) {
      setPageError("Additional amount must be a valid non-negative value.");
      return;
    }

    if (discountAmount > discountableSubtotal) {
      setPageError(
        "Discount cannot be greater than the current invoice amount."
      );
      return;
    }

    const finalItems = activeDeliveryLines.map((line) => ({
      description: String(line.description || "Water jar delivery").trim(),
      quantity: Math.max(0.01, Number(line.quantity) || 1),
      unit_price: Math.max(0, Number(line.unit_price) || 0),
      product_id: line.product_id || null,
      source_delivery_item_id: line.source_delivery_item_id || null,
    }));

    const thermalQtyNum = Math.max(0, Number(thermalLostQty) || 0);
    const capsuleQtyNum = Math.max(0, Number(capsuleLostQty) || 0);
    const dispenserQtyNum = Math.max(0, Number(dispenserLostQty) || 0);

    if (thermalQtyNum > 0) {
      finalItems.push({
        description: "Lost 20L Thermal Jar",
        quantity: thermalQtyNum,
        unit_price: invoiceSettings.thermal_jar_charge,
        product_id: null,
        source_delivery_item_id: null,
      });
    }

    if (capsuleQtyNum > 0) {
      finalItems.push({
        description: "Lost 20L Capsule Jar",
        quantity: capsuleQtyNum,
        unit_price: invoiceSettings.capsule_jar_charge,
        product_id: null,
        source_delivery_item_id: null,
      });
    }

    if (dispenserQtyNum > 0) {
      finalItems.push({
        description: "Lost Dispenser Jar",
        quantity: dispenserQtyNum,
        unit_price: invoiceSettings.dispenser_jar_charge,
        product_id: null,
        source_delivery_item_id: null,
      });
    }

    if (manualAdditionalCharges > 0) {
      finalItems.push({
        description: "Additional charges",
        quantity: 1,
        unit_price: manualAdditionalCharges,
        product_id: null,
        source_delivery_item_id: null,
      });
    }

    setSaving(true);

    try {
      await updateInvoice({
        invoiceId,
        businessId,
        invoiceData: {
          invoice_date: invoiceDate,
          period_start: periodStart,
          period_end: periodEnd,
          due_date: invoice?.due_date || null,
          notes: notes.trim() || null,
          discount_amount: discountAmount,
        },
        items: finalItems,
      });

      // Re-sync customer's paid amount & status against the updated invoice total
      if (invoice?.customer_id) {
        const [{ data: custPayments }, { data: custInvoices }] =
          await Promise.all([
            supabase
              .from("payments")
              .select("amount, purpose")
              .eq("business_id", businessId)
              .eq("customer_id", invoice.customer_id),
            supabase
              .from("invoices")
              .select("id, total_amount, amount_paid, status, invoice_date, created_at")
              .eq("business_id", businessId)
              .eq("customer_id", invoice.customer_id)
              .neq("status", "void")
              .order("invoice_date", { ascending: true })
              .order("created_at", { ascending: true }),
          ]);

        let pool = (custPayments || [])
          .filter((p) => !p.purpose || p.purpose === "customer_payment")
          .reduce((sum, p) => sum + toNumber(p.amount), 0);

        for (const inv of custInvoices || []) {
          const invTotal =
            String(inv.id) === String(invoiceId)
              ? estimatedInvoiceTotal
              : toNumber(inv.total_amount);
          const settled = Math.min(invTotal, Math.max(0, pool));
          pool = Math.max(0, pool - settled);

          const nextStatus =
            invTotal > 0 && settled >= invTotal
              ? "paid"
              : settled > 0
              ? "partial"
              : "unpaid";

          await supabase
            .from("invoices")
            .update({
              amount_paid: settled,
              status: nextStatus,
              updated_at: new Date().toISOString(),
            })
            .eq("id", inv.id)
            .eq("business_id", businessId);
        }
      }

      window.dispatchEvent(new Event("amrit-jal-invoices-updated"));
      window.dispatchEvent(new Event("amrit-jal-payments-updated"));

      navigate(`/invoices/${invoiceId}`, {
        replace: true,
        state: {
          message: "Invoice updated successfully.",
        },
      });
    } catch (error) {
      console.error("Invoice update failed:", error);
      setPageError(
        error?.message || "Unable to update invoice. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // CONDITIONAL STATES
  // ======================================

  if (loading) {
    return (
      <main className="flex min-h-[70dvh] items-center justify-center bg-[#FAF9F5] px-4">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E6E3DC] bg-white px-8 py-8 shadow-2xs">
          <LoaderCircle size={26} className="animate-spin text-[#4F46E5]" />
          <p className="text-xs font-bold text-[#20223A]">{amritStaticT("Loading invoice details...")}</p>
        </div>
      </main>
    );
  }

  if (loadError || !invoice) {
    return (
      <main className="min-h-[70dvh] bg-[#FAF9F5] p-4 sm:p-6">
        <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs sm:p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 shrink-0 text-rose-600" size={22} />
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-extrabold text-[#20223A]">{amritStaticT("Unable to load invoice")}</h2>
              <p className="mt-1.5 text-xs text-rose-700 sm:text-sm">
                {loadError || "Invoice not found."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void loadData()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white"
                >
                  <RefreshCw size={14} />
                  <span>{amritStaticT("Retry")}</span>
                </button>
                <Link
                  to="/invoices"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 text-xs font-bold text-[#20223A]"
                >
                  <ArrowLeft size={14} />
                  <span>Back to Invoices</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const invoiceNumber = formatInvoiceNumber(invoice.invoice_number);
  const isVoided = String(invoice.status || "").toLowerCase() === "void";
  const canSaveInvoice =
    Boolean(businessId) &&
    activeDeliveryLines.length > 0 &&
    !saving &&
    !isVoided &&
    periodStart <= periodEnd;

  // ======================================
  // MAIN UI (5-STEP LAYOUT)
  // ======================================

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF9F5] px-2.5 pt-3 pb-28 text-[#20223A] sm:px-5 sm:pt-6 sm:pb-10 lg:px-8">
      <form data-aj-mobile-form="invoice"
        id="edit-invoice-form"
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-[1350px] min-w-0 flex-col gap-3.5 sm:gap-5"
      >
        {/* Executive Top Bar */}
        <header className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#20223A]/15 bg-[#20223A] px-3.5 py-3 text-white shadow-sm sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              to={`/invoices/${invoiceId}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/15"
            >
              <ArrowLeft size={15} />
              <span>Invoice</span>
            </Link>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">{amritStaticT("Edit") + " "}{invoiceNumber}
              </h1>
              <p className="hidden truncate text-xs text-indigo-200 sm:block">
                Add/remove items, update dates, lost jar charges and discount
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <InvoiceStatusBadge status={invoice.status} />
          </div>
        </header>

        {isVoided && (
          <Message tone="warning">
            This invoice is Void and cannot be edited.
          </Message>
        )}

        {pageError && <Message tone="error">{pageError}</Message>}

        {/* ======================================
            STEP 01 — INVOICE & BILLING DATES
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="01"
            title="Invoice & Billing Dates"
            description="Update the invoice issue date and delivery billing period."
            icon={CalendarDays}
          />

          <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quick range:
            </span>
            {datePresets.map((preset) => {
              const active =
                periodStart === preset.start && periodEnd === preset.end;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={saving || isVoided}
                  onClick={() => {
                    setPeriodStart(preset.start);
                    setPeriodEnd(preset.end);
                  }}
                  className={`min-h-7.5 shrink-0 rounded-full border px-3 text-[11px] font-bold transition touch-manipulation ${
                    active
                      ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                      : "border-[#E6E3DC] bg-[#FAF9F5] text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
            <label className="min-w-0">
              <span className={labelClass}>{amritStaticT("Invoice Date") + " "}<span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={invoiceDate}
                disabled={saving || isVoided}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="min-w-0">
              <span className={labelClass}>{amritStaticT("Billing From") + " "}<span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={periodStart}
                max={periodEnd || undefined}
                disabled={saving || isVoided}
                onChange={(e) => setPeriodStart(e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="col-span-2 min-w-0 sm:col-span-1">
              <span className={labelClass}>{amritStaticT("Billing To") + " "}<span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={periodEnd}
                min={periodStart || undefined}
                disabled={saving || isVoided}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>

          {periodStart > periodEnd && (
            <div className="mt-3">
              <Message tone="error">
                Billing start date cannot be after the end date.
              </Message>
            </div>
          )}
        </section>

        {/* ======================================
            STEP 02 — BILLED CUSTOMER
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="02"
            title="Billed Customer"
            description="Customer account linked to this invoice."
            icon={Users}
          />

          <div className="rounded-2xl border border-indigo-200/80 bg-[#FAF9F5] p-3.5">
            <div className="flex min-w-0 items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                  <Users size={18} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#20223A]">
                    {customer?.name || invoice.customerName || "Customer"}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    {customer?.phone ||
                      invoice.customerPhone ||
                      "No mobile number"}
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase text-[#4F46E5] ring-1 ring-indigo-200/70">
                {invoiceNumber}
              </span>
            </div>

            {(customer?.address || invoice.customerAddress) && (
              <p className="mt-2.5 border-t border-[#E6E3DC] pt-2 text-xs text-slate-600">
                {customer?.address || invoice.customerAddress}
              </p>
            )}
          </div>
        </section>

        {/* ======================================
            STEP 03 — INVOICE DELIVERIES / ITEMS (ADD / REMOVE)
        ====================================== */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="p-3.5 sm:p-6">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
              <StepHeading
                number="03"
                title="Invoice Deliveries & Items"
                description="Add new items, remove rows, or adjust quantities and rates."
                icon={Package}
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving || isVoided}
                  onClick={addCustomLine}
                  className="inline-flex min-h-9.5 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] disabled:opacity-50 touch-manipulation sm:flex-none"
                >
                  <Plus size={14} />
                  <span>Add Item</span>
                </button>

                {deliveryLines.length > 0 && (
                  <button
                    type="button"
                    disabled={saving || isVoided}
                    onClick={selectAllLines}
                    className="inline-flex min-h-9.5 flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-50 touch-manipulation sm:flex-none"
                  >
                    <CheckCircle2 size={14} />
                    <span>
                      {allLinesSelected
                        ? amritStaticT("Deselect All")
                        : `Select All (${deliveryLines.length})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {deliveryLines.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] p-6 text-center">
                <p className="text-xs font-bold text-[#20223A]">
                  No delivery items in this invoice
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Click "Add Item" above to add a billing line item.
                </p>
              </div>
            ) : (
              <>
                {/* DESKTOP TABLE */}
                <div className="hidden overflow-x-auto rounded-xl border border-[#E6E3DC] md:block">
                  <table className="w-full min-w-[820px] text-left text-sm">
                    <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="w-12 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={allLinesSelected}
                            onChange={selectAllLines}
                            disabled={saving || isVoided}
                            aria-label={amritStaticT("Select all items")}
                            className="size-4 accent-[#4F46E5]"
                          />
                        </th>
                        <th className="w-36 px-3 py-3">{amritStaticT("Date")}</th>
                        <th className="px-3 py-3">{amritStaticT("Description")}</th>
                        <th className="w-24 px-3 py-3 text-right">{amritStaticT("Jars")}</th>
                        <th className="w-28 px-3 py-3 text-right">{amritStaticT("Rate (₹)")}</th>
                        <th className="w-28 px-3 py-3 text-right">{amritStaticT("Amount")}</th>
                        <th className="w-14 px-3 py-3 text-center">{amritStaticT("Remove")}</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E6E3DC]/70">
                      {deliveryLines.map((line) => {
                        const checked = selectedLineIds.some(
                          (id) => String(id) === String(line.id)
                        );
                        const lineTotal =
                          Number(line.quantity || 0) *
                          Number(line.unit_price || 0);

                        return (
                          <tr
                            key={line.id}
                            className={
                              checked
                                ? "bg-indigo-50/40"
                                : "opacity-60 hover:bg-[#FAF9F5]"
                            }
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={saving || isVoided}
                                onChange={() => toggleLine(line.id)}
                                className="size-4 accent-[#4F46E5]"
                              />
                            </td>

                            <td className="px-3 py-3">
                              <input
                                type="date"
                                disabled={!checked || saving || isVoided}
                                value={String(line.delivery_date || "").slice(
                                  0,
                                  10
                                )}
                                onChange={(e) =>
                                  updateLineField(
                                    line.id,
                                    "delivery_date",
                                    e.target.value
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2 text-xs font-semibold text-[#20223A] outline-none focus:border-[#4F46E5] disabled:bg-slate-50"
                              />
                            </td>

                            <td className="px-3 py-3">
                              <input
                                value={line.description}
                                disabled={!checked || saving || isVoided}
                                onChange={(e) =>
                                  updateLineField(
                                    line.id,
                                    "description",
                                    e.target.value
                                  )
                                }
                                placeholder={amritStaticT("Item description")}
                                className="h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2.5 text-sm font-bold text-[#20223A] outline-none focus:border-[#4F46E5] disabled:bg-slate-50"
                              />
                            </td>

                            <td className="px-3 py-3">
                              <input
                                type="number"
                                min="1"
                                step="any"
                                disabled={!checked || saving || isVoided}
                                value={line.quantity}
                                onChange={(e) =>
                                  updateLineField(
                                    line.id,
                                    "quantity",
                                    e.target.value
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2 text-right text-sm font-bold tabular-nums outline-none focus:border-[#4F46E5] disabled:bg-slate-50"
                              />
                            </td>

                            <td className="px-3 py-3">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                disabled={!checked || saving || isVoided}
                                value={line.unit_price}
                                onChange={(e) =>
                                  updateLineField(
                                    line.id,
                                    "unit_price",
                                    e.target.value
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2 text-right text-sm font-bold tabular-nums outline-none focus:border-[#4F46E5] disabled:bg-slate-50"
                              />
                            </td>

                            <td className="whitespace-nowrap px-3 py-3 text-right font-extrabold tabular-nums text-[#20223A]">
                              {currency(lineTotal)}
                            </td>

                            <td className="px-3 py-3 text-center">
                              <button
                                type="button"
                                disabled={saving || isVoided}
                                onClick={() => removeLine(line.id)}
                                title={amritStaticT("Remove item")}
                                aria-label={amritStaticT("Remove item")}
                                className="inline-flex size-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-40"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE DELIVERY CARDS */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:hidden">
                  {deliveryLines.map((line) => {
                    const checked = selectedLineIds.some(
                      (id) => String(id) === String(line.id)
                    );
                    const lineTotal =
                      Number(line.quantity || 0) * Number(line.unit_price || 0);

                    return (
                      <div
                        key={line.id}
                        className={`rounded-xl border p-3 transition ${
                          checked
                            ? "border-[#4F46E5] bg-indigo-50/40 ring-1 ring-[#4F46E5]"
                            : "border-[#E6E3DC] bg-white opacity-70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={saving || isVoided}
                              onChange={() => toggleLine(line.id)}
                              className="size-4.5 accent-[#4F46E5]"
                            />
                            <span className="text-xs font-extrabold text-[#20223A]">
                              {formatDate(line.delivery_date)}
                            </span>
                          </label>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold tabular-nums text-[#4F46E5]">
                              {currency(lineTotal)}
                            </span>
                            <button
                              type="button"
                              disabled={saving || isVoided}
                              onClick={() => removeLine(line.id)}
                              aria-label={amritStaticT("Remove item")}
                              className="flex size-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <div className="mt-2">
                          <input
                            value={line.description}
                            disabled={!checked || saving || isVoided}
                            onChange={(e) =>
                              updateLineField(
                                line.id,
                                "description",
                                e.target.value
                              )
                            }
                            placeholder={amritStaticT("Description")}
                            className="h-8.5 w-full rounded-lg border border-[#E6E3DC] bg-white px-2.5 text-xs font-bold text-[#20223A]"
                          />
                        </div>

                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <label>
                            <span className="text-[10px] font-bold uppercase text-slate-400">{amritStaticT("Jars")}</span>
                            <input
                              type="number"
                              min="1"
                              step="any"
                              disabled={!checked || saving || isVoided}
                              value={line.quantity}
                              onChange={(e) =>
                                updateLineField(
                                  line.id,
                                  "quantity",
                                  e.target.value
                                )
                              }
                              className="mt-0.5 h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2 text-xs font-bold tabular-nums text-[#20223A]"
                            />
                          </label>

                          <label>
                            <span className="text-[10px] font-bold uppercase text-slate-400">{amritStaticT("Rate (₹)")}</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              disabled={!checked || saving || isVoided}
                              value={line.unit_price}
                              onChange={(e) =>
                                updateLineField(
                                  line.id,
                                  "unit_price",
                                  e.target.value
                                )
                              }
                              className="mt-0.5 h-9 w-full rounded-lg border border-[#E6E3DC] bg-white px-2 text-xs font-bold tabular-nums text-[#20223A]"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* SELECTED TOTAL BAR */}
          {activeDeliveryLines.length > 0 && (
            <div className="grid grid-cols-3 gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] p-3.5 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Selected")}</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#20223A]">
                  {activeDeliveryLines.length}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Total Jars")}</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#4F46E5]">
                  {totalJars}
                </p>
              </div>

              <div className="min-w-0 text-right sm:text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Subtotal")}</p>
                <p className="mt-0.5 truncate text-sm font-extrabold tabular-nums text-emerald-700">
                  {currency(subtotal)}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ======================================
            STEP 04 — LOST JARS, CHARGES & DISCOUNT
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="04"
            title="Lost Jars, Charges & Discount"
            description="Adjust lost jar penalties, extra charges, or flat discount."
            icon={Wallet}
          />

          <div className="space-y-2.5 sm:grid sm:grid-cols-3 sm:gap-3 sm:space-y-0">
            <LostJarCard
              label="Thermal Jar"
              field="thermalLostQty"
              value={thermalLostQty}
              setter={setThermalLostQty}
              rate={invoiceSettings.thermal_jar_charge}
              saving={saving || isVoided}
            />

            <LostJarCard
              label="Capsule Jar"
              field="capsuleLostQty"
              value={capsuleLostQty}
              setter={setCapsuleLostQty}
              rate={invoiceSettings.capsule_jar_charge}
              saving={saving || isVoided}
            />

            <LostJarCard
              label="Dispenser Jar"
              field="dispenserLostQty"
              value={dispenserLostQty}
              setter={setDispenserLostQty}
              rate={invoiceSettings.dispenser_jar_charge}
              saving={saving || isVoided}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/65 p-3.5">
              <label className="block min-w-0">
                <span className={labelClass}>Other Additional Charges (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={additionalCharges}
                  disabled={saving || isVoided}
                  onChange={(e) => setAdditionalCharges(e.target.value)}
                  placeholder="0.00"
                  className={inputClass}
                />
              </label>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#E6E3DC] pt-2 text-xs">
                <span className="text-slate-500">
                  Lost Jars + Extra Charges
                </span>
                <strong className="font-extrabold tabular-nums text-[#20223A]">
                  {currency(additionalAmountTotal)}
                </strong>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/65 p-3.5">
              <label className="block min-w-0">
                <span className={labelClass}>Flat Discount Amount (₹)</span>
                <input
                  type="number"
                  min="0"
                  max={discountableSubtotal}
                  step="0.01"
                  inputMode="decimal"
                  value={discountAmountInput}
                  disabled={saving || isVoided}
                  onChange={(e) => setDiscountAmountInput(e.target.value)}
                  placeholder="0.00"
                  className={inputClass}
                />
              </label>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#E6E3DC] pt-2 text-xs">
                <span className="text-emerald-700">Discount Applied</span>
                <strong className="font-extrabold tabular-nums text-emerald-700">
                  − {currency(discountAmount)}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* ======================================
            STEP 05 — REVIEW & FINALIZE
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="05"
            title="Review & Save Changes"
            description="Verify updated invoice totals and customer notes."
            icon={FileText}
          />

          <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-4">
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between gap-2 text-slate-600">
                <span>
                  Delivery subtotal ({activeDeliveryLines.length} records ·{" "}
                  {totalJars} jars)
                </span>
                <strong className="tabular-nums text-[#20223A]">
                  {currency(subtotal)}
                </strong>
              </div>

              <div className="flex justify-between gap-2 text-slate-600">
                <span>Lost-jar charges</span>
                <strong className="tabular-nums text-[#20223A]">
                  {currency(lostJarCharges)}
                </strong>
              </div>

              <div className="flex justify-between gap-2 text-slate-600">
                <span>Other additional amount</span>
                <strong className="tabular-nums text-[#20223A]">
                  {currency(manualAdditionalCharges)}
                </strong>
              </div>

              <div className="flex justify-between gap-2 text-emerald-700">
                <span>{amritStaticT("Discount")}</span>
                <strong className="tabular-nums">
                  − {currency(discountAmount)}
                </strong>
              </div>

              <div className="flex justify-between gap-2 border-t border-[#E6E3DC] pt-2 text-emerald-700">
                <span>Customer Payment Applied</span>
                <strong className="tabular-nums">
                  {currency(appliedPaid)}
                </strong>
              </div>

              <div className="mt-2 flex items-baseline justify-between rounded-xl bg-[#20223A] px-3.5 py-3 text-white">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-indigo-200">
                    Updated Invoice Total
                  </span>
                  <span className="text-[11px] text-slate-300">
                    {advanceAfterUpdate > 0
                      ? `Extra advance credit: +${currency(advanceAfterUpdate)}`
                      : `Remaining balance: ${currency(remainingBalance)}`}
                  </span>
                </div>
                <span className="text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                  {currency(estimatedInvoiceTotal)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3.5">
            <label htmlFor="editInvoiceNotes" className={labelClass}>{amritStaticT("Invoice Notes")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <textarea
              id="editInvoiceNotes"
              rows={2}
              maxLength={2000}
              value={notes}
              disabled={saving || isVoided}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Payment instructions or additional remarks..."
              className="w-full min-w-0 resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50"
            />
          </div>
        </section>

        {/* ======================================
            LIVE INVOICE PREVIEW
        ====================================== */}
        {customer && activeDeliveryLines.length > 0 && (
          <section className="min-w-0 space-y-2 overflow-hidden">
            <div className="flex items-center gap-2 px-1">
              <FileText size={16} className="text-[#4F46E5]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A] sm:text-sm">{amritStaticT("Live Invoice Preview")}</h2>
            </div>

            <div className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-[#E6E3DC] bg-white">
              <InvoicePreview
                invoice={{
                  invoiceNumber,
                  invoiceDate,
                  periodStart,
                  periodEnd,
                  notes,
                  subtotal,
                  discountAmount,
                  discount_amount: discountAmount,
                  totalAmount: estimatedInvoiceTotal,
                  additionalCharges: manualAdditionalCharges,
                  lostJarCharges,
                  paidAmount: appliedPaid,
                }}
                customer={customer}
                items={activeDeliveryLines.map((line) => ({
                  id: line.id,
                  description: line.description,
                  deliveryDate: line.delivery_date,
                  quantity: Number(line.quantity || 0),
                  rate: Number(line.unit_price || 0),
                  amount:
                    Number(line.quantity || 0) * Number(line.unit_price || 0),
                }))}
              />
            </div>
          </section>
        )}

        {/* DESKTOP ACTIONS */}
        <div className="hidden items-center justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs sm:flex">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Updated total after discount
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-[#20223A]">
              {currency(estimatedInvoiceTotal)}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to={`/invoices/${invoiceId}`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-5 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5]"
            >{amritStaticT("Cancel")}</Link>

            <button
              type="submit"
              disabled={!canSaveInvoice}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>{amritStaticT("Updating Invoice...")}</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>{amritStaticT("Save Changes")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* MOBILE STICKY ACTION BAR */}
      <div data-aj-mobile-form-actions className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E3DC] bg-white/95 px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(32,34,58,0.08)] backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-[1350px] items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Updated Total
            </p>
            <p className="truncate text-base font-extrabold tabular-nums text-[#20223A]">
              {currency(estimatedInvoiceTotal)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/invoices/${invoiceId}`)}
            disabled={saving}
            className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-semibold text-[#20223A] disabled:opacity-50 touch-manipulation"
          >{amritStaticT("Cancel")}</button>

          <button
            type="submit"
            form="edit-invoice-form"
            disabled={!canSaveInvoice}
            className="inline-flex min-h-10.5 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50 touch-manipulation"
          >
            {saving ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                <span>{amritStaticT("Saving...")}</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>{amritStaticT("Save Changes")}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}

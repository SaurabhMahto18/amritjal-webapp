import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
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
  Search,
  Users,
  Wallet,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { createInvoice } from "../services/invoiceService";
import InvoicePreview from "../components/InvoicePreview";

// ========================================
// HELPERS
// ========================================

const formatLocalISO = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const getToday = () => formatLocalISO(new Date());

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

const getDeliveryId = (delivery) => delivery.id;
const getDeliveryQuantity = (delivery) => Number(delivery.jar_quantity ?? 0);
const getDeliveryRate = (delivery) => Number(delivery.jar_rate ?? 0);
const getDeliveryAmount = (delivery) =>
  Number(
    delivery.amount ?? getDeliveryQuantity(delivery) * getDeliveryRate(delivery)
  );
const getDeliveryDate = (delivery) => delivery.delivery_date ?? "";

const formatDate = (value) => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  if (!year || !month || !day) return "—";
  return `${day}/${month}/${year}`;
};

// ========================================
// SEO
// ========================================

const SEO = {
  title: "Create Invoice | JalVyapar",
  description:
    "Create customer invoices in JalVyapar by selecting a billing period, customer and eligible water jar deliveries.",
  robots: "noindex, nofollow, noarchive",
};

// ========================================
// STYLES
// ========================================

const sectionClass =
  "min-w-0 rounded-2xl border border-[#E6E3DC] bg-white p-3.5 shadow-2xs sm:p-6";

const inputClass =
  "min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

// ========================================
// REUSABLE COMPONENTS
// ========================================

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

// ========================================
// LOST JAR COUNTER
// ========================================

function LostJarCard({ label, value, setter, rate, field, saving }) {
  const quantity = Math.max(0, Number(value) || 0);
  const charge = quantity * rate;

  const decrease = () => {
    setter(String(Math.max(0, quantity - 1)));
  };

  const increase = () => {
    setter(String(quantity + 1));
  };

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
          onClick={decrease}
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
          onChange={(event) => setter(event.target.value)}
          aria-label={`${label} lost quantity`}
          className="h-10 w-12 rounded-xl border border-[#E6E3DC] bg-white px-1 text-center text-sm font-extrabold tabular-nums text-[#20223A] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 sm:w-14"
        />

        <button
          type="button"
          disabled={saving}
          onClick={increase}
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
// CREATE INVOICE PAGE
// ========================================

export default function CreateInvoicePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  // ======================================
  // STATES
  // ======================================

  const [businessId, setBusinessId] = useState("");

  const [customers, setCustomers] = useState([]);
  const [customerGroups, setCustomerGroups] = useState([]);
  const [deliveries, setDeliveries] = useState([]);

  const [selectedGroupId, setSelectedGroupId] = useState("all");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");

  const [invoiceDate, setInvoiceDate] = useState(getToday());
  const [periodStart, setPeriodStart] = useState(getToday());
  const [periodEnd, setPeriodEnd] = useState(getToday());

  const [notes, setNotes] = useState("");
  const [selectedDeliveryIds, setSelectedDeliveryIds] = useState([]);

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

  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);
  const [saving, setSaving] = useState(false);

  const [pageError, setPageError] = useState("");
  const [customerError, setCustomerError] = useState("");
  const [deliveryError, setDeliveryError] = useState("");

  const customerRequestRef = useRef(0);
  const deliveryRequestRef = useRef(0);

  const datePresets = useMemo(() => getDatePresets(), []);

  // ======================================
  // SEO METADATA
  // ======================================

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
      } else {
        description.remove();
      }

      if (robotsMeta) {
        if (previousRobots === null) robots.removeAttribute("content");
        else robots.setAttribute("content", previousRobots);
      } else {
        robots.remove();
      }
    };
  }, []);

  // ======================================
  // LOAD BUSINESS, CUSTOMERS AND GROUPS
  // ======================================

  const loadCustomers = useCallback(async () => {
    const requestId = ++customerRequestRef.current;

    setLoadingCustomers(true);
    setCustomerError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please log in to create an invoice.");

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) throw new Error("Business account was not found.");

      const [customerResult, groupResult, settingsResult] = await Promise.all([
        supabase
          .from("customers")
          .select(
            "id, name, phone, address, jar_rate, opening_balance, group_id"
          )
          .eq("business_id", business.id)
          .eq("archived", false)
          .order("name", { ascending: true }),

        supabase
          .from("customer_groups")
          .select("id, name")
          .eq("business_id", business.id)
          .order("name", { ascending: true }),

        supabase
          .from("business_invoice_settings")
          .select(
            "thermal_jar_charge, capsule_jar_charge, dispenser_jar_charge"
          )
          .eq("business_id", business.id)
          .maybeSingle(),
      ]);

      if (customerResult.error) throw customerResult.error;
      if (groupResult.error) throw groupResult.error;
      if (settingsResult.error) throw settingsResult.error;

      if (requestId !== customerRequestRef.current) return;

      setBusinessId(business.id);
      setCustomers(customerResult.data || []);
      setCustomerGroups(groupResult.data || []);

      setInvoiceSettings({
        thermal_jar_charge: Number(
          settingsResult.data?.thermal_jar_charge ?? 600
        ),
        capsule_jar_charge: Number(
          settingsResult.data?.capsule_jar_charge ?? 200
        ),
        dispenser_jar_charge: Number(
          settingsResult.data?.dispenser_jar_charge ?? 150
        ),
      });
    } catch (error) {
      console.error("Unable to load invoice customers:", error);

      if (requestId === customerRequestRef.current) {
        setCustomerError(error?.message || "Unable to load customers.");
      }
    } finally {
      if (requestId === customerRequestRef.current) {
        setLoadingCustomers(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadCustomers();

    return () => {
      customerRequestRef.current += 1;
    };
  }, [loadCustomers]);

  // ======================================
  // SELECTED CUSTOMER & GROUP
  // ======================================

  const selectedCustomer = useMemo(
    () =>
      customers.find(
        (customer) => String(customer.id) === String(customerId)
      ) || null,
    [customers, customerId]
  );

  const selectedGroup = useMemo(() => {
    const targetGroupId =
      selectedGroupId && selectedGroupId !== "all"
        ? selectedGroupId
        : selectedCustomer?.group_id;

    return (
      customerGroups.find(
        (group) => String(group.id) === String(targetGroupId)
      ) || null
    );
  }, [customerGroups, selectedGroupId, selectedCustomer]);

  // ======================================
  // CUSTOMER SEARCH
  // ======================================

  const filteredCustomers = useMemo(() => {
    const search = customerSearch.trim().toLocaleLowerCase();

    return customers
      .filter((customer) => {
        if (!selectedGroupId || selectedGroupId === "all") return true;
        return String(customer.group_id || "") === String(selectedGroupId);
      })
      .filter((customer) => {
        if (!search) return true;

        const name = String(customer.name || "").toLocaleLowerCase();
        const phone = String(customer.phone || "").toLocaleLowerCase();

        return name.includes(search) || phone.includes(search);
      });
  }, [customers, selectedGroupId, customerSearch]);

  // ======================================
  // LOAD ELIGIBLE DELIVERIES
  // ======================================

  const loadDeliveries = useCallback(async () => {
    const requestId = ++deliveryRequestRef.current;

    setDeliveries([]);
    setSelectedDeliveryIds([]);
    setDeliveryError("");

    if (!businessId || !customerId || !periodStart || !periodEnd) {
      setLoadingDeliveries(false);
      return;
    }

    if (periodStart > periodEnd) {
      setLoadingDeliveries(false);
      setDeliveryError("Billing start date cannot be after the end date.");
      return;
    }

    setLoadingDeliveries(true);

    try {
      const { data: deliveryData, error: deliveryFetchError } = await supabase
        .from("deliveries")
        .select(
          `
          id,
          business_id,
          customer_id,
          delivery_date,
          jar_quantity,
          jars_received,
          jar_rate,
          amount
        `
        )
        .eq("business_id", businessId)
        .eq("customer_id", customerId)
        .gte("delivery_date", periodStart)
        .lte("delivery_date", periodEnd)
        .order("delivery_date", { ascending: true });

      if (deliveryFetchError) throw deliveryFetchError;
      if (requestId !== deliveryRequestRef.current) return;

      const rows = deliveryData ?? [];

      if (rows.length === 0) {
        setDeliveries([]);
        return;
      }

      const deliveryIds = rows.map((delivery) => delivery.id);

      const { data: deliveryItems, error: itemsError } = await supabase
        .from("delivery_items")
        .select("id, delivery_id")
        .eq("business_id", businessId)
        .in("delivery_id", deliveryIds);

      if (itemsError) throw itemsError;
      if (requestId !== deliveryRequestRef.current) return;

      const itemIds = (deliveryItems ?? []).map((item) => item.id);

      let billedItemIds = new Set();

      if (itemIds.length > 0) {
        const { data: invoiceLines, error: invoiceLinesError } = await supabase
          .from("invoice_lines")
          .select("source_delivery_item_id")
          .eq("business_id", businessId)
          .in("source_delivery_item_id", itemIds);

        if (invoiceLinesError) throw invoiceLinesError;
        if (requestId !== deliveryRequestRef.current) return;

        billedItemIds = new Set(
          (invoiceLines ?? [])
            .map((line) => line.source_delivery_item_id)
            .filter(Boolean)
        );
      }

      const billedDeliveryIds = new Set(
        (deliveryItems ?? [])
          .filter((item) => billedItemIds.has(item.id))
          .map((item) => item.delivery_id)
      );

      const eligibleDeliveries = rows
        .filter((delivery) => !billedDeliveryIds.has(delivery.id))
        .filter((delivery) =>
          (deliveryItems ?? []).some((item) => item.delivery_id === delivery.id)
        );

      if (requestId === deliveryRequestRef.current) {
        setDeliveries(eligibleDeliveries);
      }
    } catch (error) {
      console.error("Unable to load invoice deliveries:", error);

      if (requestId === deliveryRequestRef.current) {
        setDeliveryError(error?.message || "Unable to load deliveries.");
      }
    } finally {
      if (requestId === deliveryRequestRef.current) {
        setLoadingDeliveries(false);
      }
    }
  }, [businessId, customerId, periodStart, periodEnd]);

  useEffect(() => {
    void loadDeliveries();

    return () => {
      deliveryRequestRef.current += 1;
    };
  }, [loadDeliveries]);

  // ======================================
  // SELECTED DELIVERY DATA & TOTALS
  // ======================================

  const selectedDeliveries = useMemo(() => {
    const selectedIds = new Set(selectedDeliveryIds.map(String));

    return deliveries.filter((delivery) =>
      selectedIds.has(String(getDeliveryId(delivery)))
    );
  }, [deliveries, selectedDeliveryIds]);

  const subtotal = useMemo(
    () =>
      selectedDeliveries.reduce(
        (total, delivery) => total + getDeliveryAmount(delivery),
        0
      ),
    [selectedDeliveries]
  );

  const totalJars = useMemo(
    () =>
      selectedDeliveries.reduce(
        (total, delivery) => total + getDeliveryQuantity(delivery),
        0
      ),
    [selectedDeliveries]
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

  const allDeliveriesSelected =
    deliveries.length > 0 &&
    deliveries.every((delivery) =>
      selectedDeliveryIds.some(
        (id) => String(id) === String(getDeliveryId(delivery))
      )
    );

  // ======================================
  // HANDLERS
  // ======================================

  function handleGroupChange(value) {
    setSelectedGroupId(value);
    setCustomerId("");
    setCustomerSearch("");
    setDeliveries([]);
    setSelectedDeliveryIds([]);
    setDeliveryError("");
    setPageError("");
  }

  function handleCustomerChange(value) {
    setCustomerId(value);
    setSelectedDeliveryIds([]);
    setDeliveryError("");
    setPageError("");
  }

  function toggleDelivery(delivery) {
    const id = getDeliveryId(delivery);
    if (!id) return;

    setSelectedDeliveryIds((current) => {
      const exists = current.some(
        (selectedId) => String(selectedId) === String(id)
      );

      return exists
        ? current.filter((selectedId) => String(selectedId) !== String(id))
        : [...current, id];
    });

    setPageError("");
  }

  function selectAllDeliveries() {
    const allIds = deliveries.map(getDeliveryId).filter(Boolean);
    setSelectedDeliveryIds(allDeliveriesSelected ? [] : allIds);
    setPageError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setPageError("");

    if (!businessId) {
      setPageError("Business account is not available.");
      return;
    }

    if (!customerId || !selectedCustomer) {
      setPageError("Please select a customer.");
      return;
    }

    if (!invoiceDate || !periodStart || !periodEnd) {
      setPageError("Please complete all required date fields.");
      return;
    }

    if (periodStart > periodEnd) {
      setPageError("Billing period start date cannot be after the end date.");
      return;
    }

    if (selectedDeliveryIds.length === 0) {
      setPageError("Please select at least one eligible delivery.");
      return;
    }

    const lostJarQuantities = [
      thermalLostQty,
      capsuleLostQty,
      dispenserLostQty,
    ];

    if (
      lostJarQuantities.some(
        (quantity) =>
          quantity === "" ||
          !Number.isInteger(Number(quantity)) ||
          Number(quantity) < 0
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

    if (
      discountAmountInput.trim() !== "" &&
      (!Number.isFinite(Number(discountAmountInput)) ||
        Number(discountAmountInput) < 0)
    ) {
      setPageError("Discount must be a valid non-negative amount.");
      return;
    }

    if (discountAmount > discountableSubtotal) {
      setPageError(
        "Discount cannot be greater than the current invoice amount."
      );
      return;
    }

    setSaving(true);

    try {
      const createdInvoice = await createInvoice({
        businessId,
        customerId,

        invoiceData: {
          invoice_date: invoiceDate,
          period_start: periodStart,
          period_end: periodEnd,

          notes: notes.trim(),

          thermal_jar_lost_qty: Number(thermalLostQty),
          capsule_jar_lost_qty: Number(capsuleLostQty),
          dispenser_jar_lost_qty: Number(dispenserLostQty),

          additional_charges: Number(additionalCharges),
          discount_amount: discountAmount,
        },

        deliveryIds: selectedDeliveryIds,
        settings: invoiceSettings,
      });

      if (!createdInvoice?.id) {
        throw new Error(
          "Invoice ID was not returned. Check the invoice list before trying again."
        );
      }

      navigate(`/invoices/${createdInvoice.id}`, {
        replace: true,
        state: {
          message: "Invoice created successfully.",
        },
      });
    } catch (error) {
      console.error("Invoice creation failed:", error);

      setPageError(
        error?.message || "Unable to create invoice. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const canCreateInvoice =
    Boolean(businessId) &&
    Boolean(selectedCustomer) &&
    selectedDeliveryIds.length > 0 &&
    !loadingCustomers &&
    !loadingDeliveries &&
    !saving &&
    periodStart <= periodEnd;

  // ======================================
  // MAIN UI
  // ======================================

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF9F5] px-2.5 pt-3 pb-28 text-[#20223A] sm:px-5 sm:pt-6 sm:pb-10 lg:px-8">
      <form data-aj-mobile-form="invoice"
        id="create-invoice-form"
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-[1350px] min-w-0 flex-col gap-3.5 sm:gap-5"
      >
        {/* Executive Top Bar */}
        <header className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#20223A]/15 bg-[#20223A] px-3.5 py-3 text-white shadow-sm sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              to="/invoices"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/15"
            >
              <ArrowLeft size={15} />
              <span>{amritStaticT("Invoices")}</span>
            </Link>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">{amritStaticT("Create Customer Invoice")}</h1>
              <p className="hidden truncate text-xs text-indigo-200 sm:block">
                Generate invoice from unbilled water jar deliveries
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs sm:text-xs">
            <FileText size={13} />
            <span>New Bill</span>
          </span>
        </header>

        {pageError && <Message tone="error">{pageError}</Message>}

        {/* ======================================
            STEP 1 — INVOICE DATES
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="01"
            title="Invoice & Billing Dates"
            description="Choose the invoice issue date and delivery billing period."
            icon={CalendarDays}
          />

          {/* Quick Period Chips */}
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
                  disabled={saving}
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
                disabled={saving}
                onChange={(event) => setInvoiceDate(event.target.value)}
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
                disabled={saving}
                onChange={(event) => setPeriodStart(event.target.value)}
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
                disabled={saving}
                onChange={(event) => setPeriodEnd(event.target.value)}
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
            STEP 2 — CUSTOMER
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="02"
            title="Select Customer"
            description="Filter by group or search by customer name / mobile number."
            icon={Users}
          />

          {customerError && (
            <div className="mb-3 space-y-2">
              <Message tone="error">{customerError}</Message>

              <button
                type="button"
                onClick={loadCustomers}
                className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-[#4F46E5] hover:underline"
              >
                <RefreshCw size={14} />{amritStaticT("Retry loading customers")}</button>
            </div>
          )}

          {loadingCustomers ? (
            <div className="flex min-h-20 items-center justify-center gap-2 text-xs font-semibold text-slate-500">
              <LoaderCircle size={18} className="animate-spin text-[#4F46E5]" />
              <span>{amritStaticT("Loading customers...")}</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4">
                <label className="min-w-0">
                  <span className={labelClass}>{amritStaticT("Customer Group")}</span>

                  <select
                    value={selectedGroupId}
                    disabled={saving}
                    onChange={(event) => handleGroupChange(event.target.value)}
                    className={inputClass}
                  >
                    <option value="all">
                      All Customer Groups ({customers.length})
                    </option>

                    {customerGroups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="min-w-0">
                  <span className={labelClass}>{amritStaticT("Search Customer")}</span>

                  <div className="relative">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="search"
                      value={customerSearch}
                      onChange={(event) =>
                        setCustomerSearch(event.target.value)
                      }
                      disabled={saving}
                      placeholder={amritStaticT("Filter by name or phone...")}
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </label>
              </div>

              <label className="mt-3 block sm:mt-4">
                <span className={labelClass}>{amritStaticT("Customer") + " "}<span className="text-rose-600">*</span>
                </span>

                <select
                  value={customerId}
                  required
                  disabled={saving}
                  onChange={(event) => handleCustomerChange(event.target.value)}
                  className={inputClass}
                >
                  <option value="">
                    {filteredCustomers.length
                      ? `Select a customer (${filteredCustomers.length} available)...`
                      : amritStaticT("No matching customers")}
                  </option>

                  {filteredCustomers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                      {customer.phone ? ` — ${customer.phone}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {selectedCustomer && (
            <div className="mt-3 rounded-2xl border border-indigo-200/80 bg-[#FAF9F5] p-3">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                    <Users size={16} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                      {selectedCustomer.name}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      {selectedCustomer.phone || "No mobile number"}
                    </p>
                  </div>
                </div>

                {selectedGroup && (
                  <span className="max-w-[40%] shrink-0 truncate rounded-lg bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-[#4F46E5] ring-1 ring-indigo-200/70">
                    {selectedGroup.name}
                  </span>
                )}
              </div>

              {selectedCustomer.address && (
                <p className="mt-2 border-t border-[#E6E3DC] pt-2 text-[11px] leading-4 text-slate-600">
                  {selectedCustomer.address}
                </p>
              )}
            </div>
          )}
        </section>

        {/* ======================================
            STEP 3 — DELIVERIES
        ====================================== */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
          <div className="p-3.5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <StepHeading
                number="03"
                title="Select Eligible Deliveries"
                description="Choose unbilled water jar deliveries to include in this invoice."
                icon={Package}
              />

              {deliveries.length > 0 && !loadingDeliveries && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={selectAllDeliveries}
                  className="inline-flex min-h-9.5 w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 text-xs font-bold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-50 touch-manipulation sm:w-auto"
                >
                  <CheckCircle2 size={14} />
                  <span>
                    {allDeliveriesSelected
                      ? amritStaticT("Deselect All")
                      : `Select All (${deliveries.length})`}
                  </span>
                </button>
              )}
            </div>

            {!customerId && !loadingDeliveries && (
              <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] px-3 py-8 text-center">
                <Package size={26} className="mx-auto text-[#4F46E5]" />
                <p className="mt-2 text-xs font-extrabold text-[#20223A]">{amritStaticT("Select a customer first")}</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Eligible unbilled deliveries for the selected dates will appear
                  here.
                </p>
              </div>
            )}

            {loadingDeliveries && (
              <div className="flex min-h-24 flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500">
                <LoaderCircle
                  size={22}
                  className="animate-spin text-[#4F46E5]"
                />
                <span>{amritStaticT("Loading eligible deliveries...")}</span>
              </div>
            )}

            {!loadingDeliveries && deliveryError && (
              <div className="space-y-2">
                <Message tone="error">{deliveryError}</Message>

                <button
                  type="button"
                  onClick={loadDeliveries}
                  className="inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-[#4F46E5] hover:underline"
                >
                  <RefreshCw size={14} />{amritStaticT("Retry")}</button>
              </div>
            )}

            {!loadingDeliveries &&
              !deliveryError &&
              customerId &&
              deliveries.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#E6E3DC] bg-[#FAF9F5] px-3 py-8 text-center">
                  <CalendarDays
                    size={26}
                    className="mx-auto text-slate-400"
                  />
                  <p className="mt-2 text-xs font-extrabold text-[#20223A]">
                    No eligible deliveries found
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-[11px] leading-4 text-slate-500">
                    No unbilled delivery records are available for this customer
                    and billing period.
                  </p>
                </div>
              )}

            {/* DESKTOP TABLE */}
            {!loadingDeliveries &&
              !deliveryError &&
              deliveries.length > 0 && (
                <>
                  <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto rounded-xl border border-[#E6E3DC] md:block">
                    <table className="w-full min-w-[700px] text-left text-sm">
                      <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="w-12 px-4 py-3">
                            <input
                              type="checkbox"
                              checked={allDeliveriesSelected}
                              onChange={selectAllDeliveries}
                              disabled={saving}
                              aria-label={amritStaticT("Select all deliveries")}
                              className="size-4 accent-[#4F46E5]"
                            />
                          </th>
                          <th className="px-4 py-3">{amritStaticT("Delivery Date")}</th>
                          <th className="px-4 py-3">{amritStaticT("Description")}</th>
                          <th className="px-4 py-3 text-right">{amritStaticT("Jars")}</th>
                          <th className="px-4 py-3 text-right">{amritStaticT("Rate")}</th>
                          <th className="px-4 py-3 text-right">{amritStaticT("Amount")}</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-[#E6E3DC]/70">
                        {deliveries.map((delivery) => {
                          const id = getDeliveryId(delivery);
                          const checked = selectedDeliveryIds.some(
                            (selectedId) => String(selectedId) === String(id)
                          );

                          return (
                            <tr
                              key={id}
                              onClick={() => !saving && toggleDelivery(delivery)}
                              className={`cursor-pointer transition ${
                                checked
                                  ? "bg-indigo-50/60"
                                  : "hover:bg-[#FAF9F5]"
                              }`}
                            >
                              <td
                                onClick={(e) => e.stopPropagation()}
                                className="px-4 py-3.5"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={!id || saving}
                                  onChange={() => toggleDelivery(delivery)}
                                  aria-label={`Select delivery on ${getDeliveryDate(delivery)}`}
                                  className="size-4 accent-[#4F46E5]"
                                />
                              </td>

                              <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-600">
                                {formatDate(getDeliveryDate(delivery))}
                              </td>

                              <td className="px-4 py-3.5 font-bold text-[#20223A]">
                                Water jar delivery
                              </td>

                              <td className="px-4 py-3.5 text-right font-bold tabular-nums">
                                {getDeliveryQuantity(delivery)}
                              </td>

                              <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">
                                {currency(getDeliveryRate(delivery))}
                              </td>

                              <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-[#20223A]">
                                {currency(getDeliveryAmount(delivery))}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>)}</ResponsiveOnly>

                  {/* MOBILE DELIVERY CARDS */}
                  <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 md:hidden">
                    {deliveries.map((delivery) => {
                      const id = getDeliveryId(delivery);
                      const checked = selectedDeliveryIds.some(
                        (selectedId) => String(selectedId) === String(id)
                      );

                      return (
                        <label
                          key={id}
                          className={`flex min-h-[54px] min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-3 transition touch-manipulation ${
                            checked
                              ? "border-[#4F46E5] bg-indigo-50/60 ring-1 ring-[#4F46E5]"
                              : "border-[#E6E3DC] bg-white hover:bg-[#FAF9F5]"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={saving}
                            onChange={() => toggleDelivery(delivery)}
                            className="size-4.5 shrink-0 accent-[#4F46E5]"
                          />

                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-[#20223A]">
                                {formatDate(getDeliveryDate(delivery))}
                              </span>

                              <span className="shrink-0 text-xs font-extrabold tabular-nums text-[#4F46E5]">
                                {currency(getDeliveryAmount(delivery))}
                              </span>
                            </span>

                            <span className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] font-medium text-slate-500">
                              <span>
                                Jars:{" "}
                                <strong className="text-[#20223A]">
                                  {getDeliveryQuantity(delivery)}
                                </strong>
                              </span>
                              <span>{amritStaticT("Rate:") + " "}{currency(getDeliveryRate(delivery))}
                              </span>
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>)}</ResponsiveOnly>
                </>
              )}
          </div>

          {/* SELECTED TOTAL BAR */}
          {selectedDeliveryIds.length > 0 && (
            <div className="grid grid-cols-3 gap-2 border-t border-[#E6E3DC] bg-[#FAF9F5] p-3.5 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Selected")}</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#20223A]">
                  {selectedDeliveryIds.length}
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
            STEP 4 — ADDITIONAL CHARGES & DISCOUNT
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="04"
            title="Lost Jars, Charges & Discount"
            description="Adjust lost jar penalties, extra charges, or flat discount."
            icon={Wallet}
          />

          {/* LOST JAR CARDS */}
          <div className="space-y-2.5 sm:grid sm:grid-cols-3 sm:gap-3 sm:space-y-0">
            <LostJarCard
              label="Thermal Jar"
              field="thermalLostQty"
              value={thermalLostQty}
              setter={setThermalLostQty}
              rate={invoiceSettings.thermal_jar_charge}
              saving={saving}
            />

            <LostJarCard
              label="Capsule Jar"
              field="capsuleLostQty"
              value={capsuleLostQty}
              setter={setCapsuleLostQty}
              rate={invoiceSettings.capsule_jar_charge}
              saving={saving}
            />

            <LostJarCard
              label="Dispenser Jar"
              field="dispenserLostQty"
              value={dispenserLostQty}
              setter={setDispenserLostQty}
              rate={invoiceSettings.dispenser_jar_charge}
              saving={saving}
            />
          </div>

          {/* OTHER CHARGES & DISCOUNT */}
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
                  disabled={saving}
                  onChange={(event) =>
                    setAdditionalCharges(event.target.value)
                  }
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
                  disabled={saving}
                  onChange={(event) =>
                    setDiscountAmountInput(event.target.value)
                  }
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
            STEP 5 — REVIEW & NOTES
        ====================================== */}
        <section data-aj-mobile-section className={sectionClass}>
          <StepHeading
            number="05"
            title="Review & Finalize"
            description="Verify invoice summary and add optional customer notes."
            icon={FileText}
          />

          <div className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-4">
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between gap-2 text-slate-600">
                <span>
                  Delivery subtotal ({selectedDeliveryIds.length} records ·{" "}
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

              <div className="mt-2 flex items-baseline justify-between rounded-xl bg-[#20223A] px-3.5 py-3 text-white">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Estimated Invoice Total
                </span>
                <span className="text-xl font-extrabold tabular-nums text-emerald-400 sm:text-2xl">
                  {currency(estimatedInvoiceTotal)}
                </span>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-2.5">
              <p className="text-[11px] leading-4 text-amber-900">
                <strong>Note:</strong> Any previous unpaid balance will be
                calculated automatically by the database when generating the
                final invoice.
              </p>
            </div>
          </div>

          {/* NOTES */}
          <div className="mt-3.5">
            <label htmlFor="invoiceNotes" className={labelClass}>{amritStaticT("Invoice Notes")}{" "}
              <span className="font-normal lowercase text-slate-400">{amritStaticT("(optional)")}</span>
            </label>

            <textarea
              id="invoiceNotes"
              rows={2}
              maxLength={2000}
              value={notes}
              disabled={saving}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Payment instructions or additional remarks..."
              className="w-full min-w-0 resize-y rounded-xl border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50"
            />
          </div>
        </section>

        {/* ======================================
            LIVE INVOICE PREVIEW
        ====================================== */}
        {selectedCustomer && selectedDeliveryIds.length > 0 && (
          <section className="min-w-0 space-y-2 overflow-hidden">
            <div className="flex items-center gap-2 px-1">
              <FileText size={16} className="text-[#4F46E5]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A] sm:text-sm">{amritStaticT("Live Invoice Preview")}</h2>
            </div>

            <div className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-[#E6E3DC] bg-white">
              <InvoicePreview
                invoice={{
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
                  paidAmount: 0,
                }}
                customer={selectedCustomer}
                items={selectedDeliveries.map((delivery) => ({
                  id: getDeliveryId(delivery),
                  delivery_id: getDeliveryId(delivery),
                  description: "Water jar delivery",
                  deliveryDate: getDeliveryDate(delivery),
                  quantity: getDeliveryQuantity(delivery),
                  rate: getDeliveryRate(delivery),
                  amount: getDeliveryAmount(delivery),
                }))}
              />
            </div>
          </section>
        )}

        {/* DESKTOP ACTIONS */}
        <div className="hidden items-center justify-between gap-4 rounded-2xl border border-[#E6E3DC] bg-white p-4 shadow-2xs sm:flex">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Estimated total after discount
            </p>
            <p className="text-2xl font-extrabold tabular-nums text-[#20223A]">
              {currency(estimatedInvoiceTotal)}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/invoices"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-5 text-sm font-semibold text-[#20223A] transition hover:bg-[#FAF9F5]"
            >{amritStaticT("Cancel")}</Link>

            <button
              type="submit"
              disabled={!canCreateInvoice}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  <span>Creating Invoice...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>Create Invoice</span>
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
              Estimated Total
            </p>
            <p className="truncate text-base font-extrabold tabular-nums text-[#20223A]">
              {currency(estimatedInvoiceTotal)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/invoices")}
            disabled={saving}
            className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white px-3.5 text-xs font-semibold text-[#20223A] disabled:opacity-50 touch-manipulation"
          >{amritStaticT("Cancel")}</button>

          <button
            type="submit"
            form="create-invoice-form"
            disabled={!canCreateInvoice}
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
                <span>Create Invoice</span>
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}

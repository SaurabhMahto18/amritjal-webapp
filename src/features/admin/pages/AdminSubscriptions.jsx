import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../../lib/supabase";
import { adminSubscriptionService } from "../services/adminSubscriptionService";

// Local SVG icons - zero external dependencies
function Icon({ children, className = "", size = 16, ...props }) {
  return (
    <svg
      xmlns="http://w3.org"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const FiSearch = (props) => (
  <Icon {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Icon>
);

const FiX = (props) => (
  <Icon {...props}>
    <path d="m18 6-12 12M6 6l12 12" />
  </Icon>
);

const FiUsers = (props) => (
  <Icon {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="10" cy="7" r="4" />
    <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </Icon>
);

const FiCheckCircle = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m8 12 3 3 5-6" />
  </Icon>
);

const FiGift = (props) => (
  <Icon {...props}>
    <rect x="3" y="8" width="18" height="13" rx="2" />
    <path d="M12 8v13M3 12h18M12 8H7a2.5 2.5 0 1 1 2.5-2.5C9.5 7 12 8 12 8ZM12 8h5a2.5 2.5 0 1 0-2.5-2.5C14.5 7 12 8 12 8Z" />
  </Icon>
);

const FiClock = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </Icon>
);

const FiDroplet = (props) => (
  <Icon {...props}>
    <path d="M12 2.5S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5Z" />
  </Icon>
);

const FiSettings = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" />
  </Icon>
);

const FiShield = (props) => (
  <Icon {...props}>
    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
    <path d="m9 12 2 2 4-4" />
  </Icon>
);

const FiCalendar = (props) => (
  <Icon {...props}>
    <rect x="3" y="4" width="18" height="17" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icon>
);

const FiSave = (props) => (
  <Icon {...props}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
    <path d="M17 21v-8H7v8M7 3v5h8" />
  </Icon>
);

const FiAlertCircle = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </Icon>
);

const FiCreditCard = (props) => (
  <Icon {...props}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M2 10h20M7 15h3" />
  </Icon>
);

const FiEdit3 = (props) => (
  <Icon {...props}>
    <path d="m16 4 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15v5Z" />
  </Icon>
);

const FiMail = (props) => (
  <Icon {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </Icon>
);

const FiChevronRight = (props) => (
  <Icon {...props}>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

const FiExternalLink = (props) => (
  <Icon {...props}>
    <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </Icon>
);

const FiRefreshCw = (props) => (
  <Icon {...props}>
    <path d="M20 7v5h-5M4 17v-5h5" />
    <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
  </Icon>
);

const initialForm = {
  plan_id: "",
  status: "active",
  billing_cycle: "monthly",
  custom_customer_limit: "",
  is_complimentary: false,
  full_access_override: false,
  grant_reason: "",
  access_expires_at: "",
};

const STATUSES = [
  "active",
  "trialing",
  "past_due",
  "cancelled",
  "expired",
  "suspended",
];

// Smooth count-up hook for KPI numbers
function useAnimatedNumber(target, duration = 450) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const end = Number(target) || 0;
    const start = prevRef.current;
    if (start === end) {
      setDisplay(end);
      return;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return display;
}

export default function AdminSubscriptions() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  const [activeTab, setActiveTab] = useState("subscriptions");
  const [payments, setPayments] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofLoading, setProofLoading] = useState(false);
  const [reviewingPayment, setReviewingPayment] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // SEO Protection: Prevent search engine indexing of internal admin routes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Subscriptions & Billing | JalVyapar HQ";

    let metaRobots = document.querySelector('meta[name="robots"]');
    const createdMeta = !metaRobots;
    const prevContent = metaRobots?.getAttribute("content") || "";

    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.setAttribute("name", "robots");
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute("content", "noindex, nofollow, noarchive");

    return () => {
      document.title = prevTitle;
      if (createdMeta && metaRobots) {
        metaRobots.remove();
      } else if (metaRobots) {
        metaRobots.setAttribute("content", prevContent);
      }
    };
  }, []);

  // Load subscriptions and payments (supports silent background sync)
  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setSyncing(true);
    } else {
      setLoading(true);
      setMessage("");
    }

    try {
      const [result, paymentRows] = await Promise.all([
        adminSubscriptionService.getAdminSubscriptionData(),
        adminSubscriptionService.getSubscriptionPayments(),
      ]);

      setSubscriptions(result.subscriptions || []);
      setPlans(result.plans || []);
      setPayments(paymentRows || []);
    } catch (error) {
      console.error("Subscription loading error:", error);
      if (!silent) {
        setMessage(error.message || "Unable to load subscription data.");
        setMessageType("error");
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  // Initial load + 60s silent background auto-sync (replaces top refresh button)
  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        !selected &&
        !selectedPayment
      ) {
        loadData({ silent: true });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [loadData, selected, selectedPayment]);

  // Lock background scroll & support Escape key for active modals
  useEffect(() => {
    if (!selected && !selectedPayment) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        if (selected && !saving) closeEditor();
        if (selectedPayment && !reviewingPayment) closePaymentReview();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selected, selectedPayment, saving, reviewingPayment]);

  const openEditor = (subscription) => {
    setSelected(subscription);
    setForm({
      plan_id: subscription.plan_id || "",
      status: subscription.status || "active",
      billing_cycle: subscription.billing_cycle || "monthly",
      custom_customer_limit: subscription.custom_customer_limit ?? "",
      is_complimentary: Boolean(subscription.is_complimentary),
      full_access_override: Boolean(subscription.full_access_override),
      grant_reason: subscription.grant_reason || "",
      access_expires_at: subscription.access_expires_at
        ? new Date(subscription.access_expires_at).toISOString().slice(0, 16)
        : "",
    });
    setMessage("");
    setMessageType("error");
  };

  const closeEditor = () => {
    if (saving) return;
    setSelected(null);
    setForm(initialForm);
    setMessage("");
  };

  const updateField = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const saveSubscription = async (event) => {
    event.preventDefault();
    if (!selected || saving) return;

    const customLimit =
      form.custom_customer_limit === ""
        ? null
        : Number(form.custom_customer_limit);

    if (
      customLimit !== null &&
      (!Number.isInteger(customLimit) || customLimit < 0)
    ) {
      setMessage("Custom customer limit must be a non-negative integer.");
      setMessageType("error");
      return;
    }

    if (form.full_access_override && !form.grant_reason.trim()) {
      setMessage("Please provide a reason for full-access override.");
      setMessageType("error");
      return;
    }

    if (!form.plan_id) {
      setMessage("Please select a subscription plan.");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Unable to verify the admin account.");
      }

      const payload = {
        plan_id: form.plan_id,
        status: form.status,
        billing_cycle: form.billing_cycle,
        custom_customer_limit: customLimit,
        is_complimentary: form.is_complimentary,
        full_access_override: form.full_access_override,
        grant_reason: form.grant_reason.trim() || null,
        granted_by: user.id,
        access_expires_at: form.access_expires_at
          ? new Date(form.access_expires_at).toISOString()
          : null,
      };

      await adminSubscriptionService.updateSubscription(selected.id, payload);

      setSelected(null);
      setForm(initialForm);
      setMessage("Subscription updated successfully.");
      setMessageType("success");

      await loadData({ silent: true });
    } catch (error) {
      console.error("Subscription update error:", error);
      setMessage(error.message || "Unable to update subscription.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  };

  const openPaymentReview = async (payment) => {
    setSelectedPayment(payment);
    setProofUrl("");
    setRejectionReason("");
    setMessage("");
    setProofLoading(true);

    try {
      if (!payment.proof_storage_path) {
        throw new Error("Payment screenshot is not attached.");
      }
      const url = await adminSubscriptionService.getPaymentProofUrl(
        payment.proof_storage_path
      );
      setProofUrl(url);
    } catch (error) {
      setMessage(error.message || "Unable to load payment proof.");
      setMessageType("error");
    } finally {
      setProofLoading(false);
    }
  };

  const closePaymentReview = () => {
    if (reviewingPayment) return;
    setSelectedPayment(null);
    setProofUrl("");
    setRejectionReason("");
  };

  const approveSelectedPayment = async () => {
    if (!selectedPayment || reviewingPayment) return;
    if (
      !window.confirm(
        "Approve this payment and activate or schedule the subscription?"
      )
    )
      return;

    setReviewingPayment(true);
    setMessage("");
    try {
      await adminSubscriptionService.approvePayment(
        selectedPayment.id,
        "Payment verified by platform admin."
      );
      setSelectedPayment(null);
      setProofUrl("");
      setMessage(
        "Payment approved successfully. Subscription workflow processed."
      );
      setMessageType("success");
      await loadData({ silent: true });
    } catch (error) {
      setMessage(error.message || "Unable to approve payment.");
      setMessageType("error");
    } finally {
      setReviewingPayment(false);
    }
  };

  const rejectSelectedPayment = async () => {
    if (!selectedPayment || reviewingPayment) return;
    if (!rejectionReason.trim()) {
      setMessage("Please enter a rejection reason.");
      setMessageType("error");
      return;
    }

    setReviewingPayment(true);
    setMessage("");
    try {
      await adminSubscriptionService.rejectPayment(
        selectedPayment.id,
        rejectionReason
      );
      setSelectedPayment(null);
      setProofUrl("");
      setRejectionReason("");
      setMessage("Payment rejected successfully.");
      setMessageType("success");
      await loadData({ silent: true });
    } catch (error) {
      setMessage(error.message || "Unable to reject payment.");
      setMessageType("error");
    } finally {
      setReviewingPayment(false);
    }
  };

  // Derived metrics
  const pendingPayments = useMemo(
    () => payments.filter((p) => p.payment_status === "pending"),
    [payments]
  );
  const successfulPayments = useMemo(
    () => payments.filter((p) => p.payment_status === "successful"),
    [payments]
  );
  const totalSubscriptionRevenue = useMemo(
    () =>
      successfulPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [successfulPayments]
  );

  const metrics = useMemo(() => {
    let active = 0;
    let complimentary = 0;
    let expired = 0;
    let trialing = 0;
    let customers = 0;

    for (const item of subscriptions) {
      if (item.status === "active") active++;
      if (item.status === "expired") expired++;
      if (item.status === "trialing") trialing++;
      if (item.is_complimentary) complimentary++;
      customers += Number(item.active_customer_count) || 0;
    }

    return {
      total: subscriptions.length,
      active,
      complimentary,
      expired,
      trialing,
      customers,
    };
  }, [subscriptions]);

  const animatedTotalCustomers = useAnimatedNumber(metrics.customers);

  const filteredSubscriptions = useMemo(() => {
    const query = search.toLowerCase().trim();
    return subscriptions.filter((item) => {
      if (statusFilter === "complimentary" && !item.is_complimentary)
        return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "complimentary" &&
        item.status !== statusFilter
      ) {
        return false;
      }

      if (!query) return true;
      const haystack = [
        item.businesses?.name,
        item.businesses?.email,
        item.businesses?.phone,
        item.subscription_plans?.name,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [subscriptions, search, statusFilter]);

  const getLimit = (item) =>
    item.custom_customer_limit ??
    item.subscription_plans?.max_customers ??
    "Not configured";

  const isOverrideActive = (item) =>
    item.full_access_override &&
    (!item.access_expires_at || new Date(item.access_expires_at) > new Date());

  return (
    <section
      aria-label={amritStaticT("Subscription and payment management")}
      className="w-full min-w-0 space-y-4 sm:space-y-5"
    >
      {/* Keyframe animations */}
      <style>{`
        @keyframes hqFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hqSheetUp {
          from { opacity: 0; transform: translateY(20px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .hq-fade-up {
          animation: hqFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hq-sheet-up {
          animation: hqSheetUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* GLOBAL FEEDBACK BANNER */}
      {message && !selected && !selectedPayment && (
        <div
          role="alert"
          className={`hq-fade-up flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-medium sm:text-sm ${
            messageType === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {messageType === "success" ? (
            <FiCheckCircle className="shrink-0 text-emerald-600" size={17} />
          ) : (
            <FiAlertCircle className="shrink-0 text-rose-600" size={17} />
          )}
          <span className="flex-1">{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="rounded-lg p-1 text-current/70 transition hover:bg-black/5"
            aria-label={amritStaticT("Dismiss message")}
          >
            <FiX size={15} />
          </button>
        </div>
      )}

      {/* VIEW SWITCHER & PASSIVE SYNC BAR (No top page header or refresh button) */}
      <div className="hq-fade-up flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-3.5">
        <div
          role="tablist"
          aria-label={amritStaticT("Subscription views")}
          className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "subscriptions"}
            onClick={() => setActiveTab("subscriptions")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
              activeTab === "subscriptions"
                ? "bg-[#090D16] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
            }`}
          >
            <FiCreditCard size={15} />
            <span>{amritStaticT("Subscriptions")}</span>
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                activeTab === "subscriptions"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-white text-slate-600"
              }`}
            >
              {subscriptions.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "payments"}
            onClick={() => setActiveTab("payments")}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
              activeTab === "payments"
                ? "bg-[#090D16] text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
            }`}
          >
            <FiShield size={15} />
            <span>Verifications</span>
            {pendingPayments.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === "payments"
                    ? "bg-amber-500/25 text-amber-300"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                {pendingPayments.length}
              </span>
            )}
          </button>
        </div>

        <div className="hidden items-center gap-1.5 px-2 text-[11px] font-medium text-slate-400 sm:flex">
          <FiRefreshCw
            size={12}
            className={syncing ? "animate-spin text-emerald-600" : ""}
          />
          <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
        </div>
      </div>

      {activeTab === "subscriptions" ? (
        <>
          {/* KPI ROW (1st Card Obsidian Hero + 4 Crisp White Contrast Cards) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-5">
            <StatCard
              label={amritStaticT("Total Plans")}
              value={metrics.total}
              description={amritStaticT("All accounts")}
              icon={<FiCreditCard />}
              heroDark
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              delay={0}
            />
            <StatCard
              label={amritStaticT("Active")}
              value={metrics.active}
              description={amritStaticT("Live billing")}
              icon={<FiCheckCircle />}
              accent="emerald"
              active={statusFilter === "active"}
              onClick={() =>
                setStatusFilter((prev) => (prev === "active" ? "all" : "active"))
              }
              delay={40}
            />
            <StatCard
              label={amritStaticT("Trialing")}
              value={metrics.trialing}
              description={amritStaticT("Evaluation")}
              icon={<FiClock />}
              accent="indigo"
              active={statusFilter === "trialing"}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "trialing" ? "all" : "trialing"
                )
              }
              delay={80}
            />
            <StatCard
              label={amritStaticT("Complimentary")}
              value={metrics.complimentary}
              description={amritStaticT("Admin granted")}
              icon={<FiGift />}
              accent="amber"
              active={statusFilter === "complimentary"}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "complimentary" ? "all" : "complimentary"
                )
              }
              delay={120}
            />
            <StatCard
              label={amritStaticT("Expired")}
              value={metrics.expired}
              description={amritStaticT("Needs renewal")}
              icon={<FiAlertCircle />}
              accent="rose"
              active={statusFilter === "expired"}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "expired" ? "all" : "expired"
                )
              }
              className="col-span-2 sm:col-span-1"
              delay={160}
            />
          </div>

          {/* COMPACT ACTIVE CUSTOMER REACH STRIP */}
          <div
            style={{ animationDelay: "180ms" }}
            className="hq-fade-up flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                <FiUsers size={17} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                  Subscribed Network Reach
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  Combined active customers across businesses
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-lg font-extrabold tabular-nums tracking-tight text-emerald-700 sm:text-2xl">
                {animatedTotalCustomers.toLocaleString("en-IN")}
              </p>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("customers")}</p>
            </div>
          </div>

          {/* BUSINESS SUBSCRIPTIONS DIRECTORY */}
          <div
            style={{ animationDelay: "220ms" }}
            className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
          >
            {/* Directory Header Bar */}
            <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Subscription Directory")}</h2>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                  {filteredSubscriptions.length}
                </span>
                {statusFilter !== "all" && (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-indigo-700">
                    {statusFilter.replace("_", " ")}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-72">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <FiSearch size={15} />
                  </span>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={amritStaticT("Search business, email, phone, plan…")}
                    aria-label={amritStaticT("Search subscriptions")}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  />
                </div>

                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-emerald-700 transition hover:bg-slate-50"
                  >
                    <FiX size={13} />{amritStaticT("Reset")}</button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-14 animate-pulse rounded-xl bg-slate-100"
                  />
                ))}
              </div>
            ) : filteredSubscriptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
                  <FiSearch size={20} />
                </div>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900">{amritStaticT("No matching subscriptions")}</h3>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Adjust your search query or clear active status filters.
                </p>
                {(search || statusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("all");
                    }}
                    className="mt-3.5 rounded-xl bg-[#090D16] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                  >{amritStaticT("Reset all filters")}</button>
                )}
              </div>
            ) : (
              <>
                {/* MOBILE COMPACT CARD LIST (< lg) */}
                <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
                  {filteredSubscriptions.map((item) => (
                    <article key={item.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                            <FiDroplet size={16} />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-900">
                              {item.businesses?.name || "Unknown business"}
                            </h3>
                            <p className="truncate text-xs text-slate-500">
                              {item.businesses?.email || "No email on file"}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50/80 p-2 text-center">
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase text-slate-400">{amritStaticT("Plan")}</p>
                          <p className="mt-0.5 truncate text-xs font-bold text-indigo-700">
                            {item.subscription_plans?.name || "Unknown"}
                          </p>
                        </div>
                        <div className="border-x border-slate-200/70">
                          <p className="font-mono text-[10px] font-bold uppercase text-slate-400">
                            Usage
                          </p>
                          <p className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-700">
                            {Number(
                              item.active_customer_count || 0
                            ).toLocaleString("en-IN")}{" "}
                            <span className="font-normal text-slate-400">
                              / {isOverrideActive(item) ? "∞" : getLimit(item)}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase text-slate-400">{amritStaticT("Access")}</p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">
                            {isOverrideActive(item)
                              ? "Full Override"
                              : item.is_complimentary
                              ? amritStaticT("Complimentary")
                              : amritStaticT("Standard")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] capitalize text-slate-500">{amritStaticT("Cycle:")}{" "}
                          <strong className="font-semibold text-slate-700">
                            {item.billing_cycle || "monthly"}
                          </strong>
                        </span>

                        <button
                          type="button"
                          onClick={() => openEditor(item)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                        >
                          <FiEdit3 size={13} className="text-emerald-400" />{amritStaticT("Manage Plan")}<FiChevronRight size={13} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>)}</ResponsiveOnly>

                {/* DESKTOP COMPACT TABLE (lg+) */}
                <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-5 py-3.5">{amritStaticT("Business")}</th>
                        <th className="px-4 py-3.5">{amritStaticT("Plan")}</th>
                        <th className="px-4 py-3.5">{amritStaticT("Customers")}</th>
                        <th className="px-4 py-3.5">{amritStaticT("Limit")}</th>
                        <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                        <th className="px-4 py-3.5">{amritStaticT("Access")}</th>
                        <th className="px-5 py-3.5 text-right">{amritStaticT("Action")}</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredSubscriptions.map((item) => (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                                <FiDroplet size={16} />
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[230px] truncate font-bold text-slate-900">
                                  {item.businesses?.name || "Unknown business"}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                                  <FiMail
                                    size={12}
                                    className="shrink-0 text-slate-400"
                                  />
                                  {item.businesses?.email || "No email"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                              {item.subscription_plans?.name || "Unknown"}
                            </span>
                            <p className="mt-1 text-[11px] capitalize text-slate-400">
                              {item.billing_cycle || "monthly"} billing
                            </p>
                          </td>

                          <td className="px-4 py-3.5 font-extrabold tabular-nums text-emerald-700">
                            {Number(
                              item.active_customer_count || 0
                            ).toLocaleString("en-IN")}
                          </td>

                          <td className="px-4 py-3.5 font-semibold tabular-nums text-slate-700">
                            {isOverrideActive(item) ? amritStaticT("Unlimited") : getLimit(item)}
                          </td>

                          <td className="px-4 py-3.5">
                            <StatusBadge status={item.status} />
                          </td>

                          <td className="px-4 py-3.5">
                            {isOverrideActive(item) ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                <FiShield size={13} />
                                Full Access
                              </span>
                            ) : item.is_complimentary ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                                <FiGift size={13} />{amritStaticT("Complimentary")}</span>
                            ) : (
                              <span className="text-xs text-slate-400">{amritStaticT("Standard")}</span>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditor(item)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-slate-800"
                            >
                              <FiEdit3 size={13} className="text-emerald-400" />{amritStaticT("Manage Plan")}</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>)}</ResponsiveOnly>
              </>
            )}

            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400 sm:px-5">{amritStaticT("Showing")}{" "}
              <strong className="font-semibold text-slate-700">
                {filteredSubscriptions.length}
              </strong>{" "}{amritStaticT("of") + " "}{subscriptions.length} subscriptions
            </div>
          </div>
        </>
      ) : (
        <PaymentManagementPanel
          payments={payments}
          pendingPayments={pendingPayments}
          successfulPayments={successfulPayments}
          totalRevenue={totalSubscriptionRevenue}
          onReview={openPaymentReview}
        />
      )}

      {/* ================================================================= */}
      {/* PAYMENT VERIFICATION MODAL (PART 2 OF 2 - PASTE BELOW PART 1)      */}
      {/* ================================================================= */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePaymentReview();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-review-title"
            className="hq-sheet-up flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Obsidian Modal Header */}
            <header className="shrink-0 bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Payment Verification
                  </p>
                  <h2
                    id="payment-review-title"
                    className="mt-0.5 truncate text-lg font-bold text-white sm:text-xl"
                  >
                    {selectedPayment.businesses?.name || "Business payment"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {selectedPayment.subscription_plans?.name || "Plan"} •{" "}
                    <span className="capitalize">
                      {selectedPayment.billing_cycle}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closePaymentReview}
                  disabled={reviewingPayment}
                  aria-label={amritStaticT("Close payment review")}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                >
                  <FiX size={17} />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              {message && (
                <div
                  role="alert"
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium sm:text-sm ${
                    messageType === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  <FiAlertCircle className="mt-0.5 shrink-0" size={16} />
                  <span>{message}</span>
                </div>
              )}

              {/* Payment Summary Strip */}
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs sm:grid-cols-3 sm:p-4 sm:text-sm">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Amount")}</p>
                  <p className="mt-1 text-base font-extrabold tabular-nums text-emerald-700 sm:text-lg">
                    ₹
                    {Number(selectedPayment.amount || 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("UTR / Reference")}</p>
                  <p className="mt-1 break-all font-mono text-xs font-bold text-slate-900">
                    {selectedPayment.reference_no || "—"}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Status")}</p>
                  <div className="mt-1">
                    <StatusBadge status={selectedPayment.payment_status} />
                  </div>
                </div>
              </div>

              {/* Payment Screenshot Preview */}
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-3.5 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Uploaded Payment Screenshot
                  </p>
                  {proofUrl && (
                    <a
                      href={proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-slate-200 transition hover:border-emerald-300"
                    >
                      Open full image <FiExternalLink size={12} />
                    </a>
                  )}
                </div>

                {proofLoading ? (
                  <div className="mt-3 h-52 animate-pulse rounded-xl bg-slate-200/70" />
                ) : proofUrl ? (
                  <img
                    src={proofUrl}
                    alt={amritStaticT("Subscription payment proof")}
                    className="mt-3 max-h-80 w-full rounded-xl border border-slate-200 bg-white object-contain"
                  />
                ) : (
                  <p className="mt-3 text-xs text-slate-400">
                    Screenshot preview unavailable.
                  </p>
                )}
              </div>

              {selectedPayment.payment_status === "pending" && (
                <div>
                  <label
                    htmlFor="payment-rejection-reason"
                    className="mb-1.5 block text-xs font-bold text-slate-700"
                  >{amritStaticT("Rejection Reason (required if rejecting)")}</label>
                  <input
                    id="payment-rejection-reason"
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder={amritStaticT("e.g., UTR not matched or amount mismatch")}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:ring-3 focus:ring-rose-500/15 sm:text-sm"
                  />
                </div>
              )}
            </div>

            <footer className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={closePaymentReview}
                disabled={reviewingPayment}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
              >{amritStaticT("Close")}</button>

              {selectedPayment.payment_status === "pending" && (
                <>
                  <button
                    type="button"
                    onClick={rejectSelectedPayment}
                    disabled={reviewingPayment || !rejectionReason.trim()}
                    className="min-h-10 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                  >
                    {reviewingPayment ? amritStaticT("Processing…") : amritStaticT("Reject Payment")}
                  </button>

                  <button
                    type="button"
                    onClick={approveSelectedPayment}
                    disabled={reviewingPayment}
                    className="min-h-10 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-50 sm:text-sm"
                  >
                    {reviewingPayment
                      ? amritStaticT("Processing…")
                      : amritStaticT("Approve & Activate Plan")}
                  </button>
                </>
              )}
            </footer>
          </section>
        </div>
      )}

      {/* ================================================================= */}
      {/* MANAGE SUBSCRIPTION MODAL                                         */}
      {/* ================================================================= */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditor();
          }}
        >
          <form
            onSubmit={saveSubscription}
            role="dialog"
            aria-modal="true"
            aria-labelledby="subscription-modal-title"
            className="hq-sheet-up flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Obsidian Modal Header */}
            <header className="shrink-0 bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Subscription Controls
                  </p>
                  <h2
                    id="subscription-modal-title"
                    className="mt-0.5 truncate text-lg font-bold text-white sm:text-xl"
                  >
                    {selected.businesses?.name || "Business subscription"}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                    <FiUsers size={12} className="shrink-0 text-emerald-400" />
                    <span>
                      Current usage:{" "}
                      <strong className="font-semibold text-white">
                        {Number(
                          selected.active_customer_count || 0
                        ).toLocaleString("en-IN")}
                      </strong>{" "}
                      active customers
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeEditor}
                  disabled={saving}
                  aria-label={amritStaticT("Close subscription editor")}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
                >
                  <FiX size={17} />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
              {message && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-800 sm:text-sm"
                >
                  <FiAlertCircle className="mt-0.5 shrink-0" size={16} />
                  <span>{message}</span>
                </div>
              )}

              {/* Plan & Status Fields */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label={amritStaticT("Subscription Plan")} required>
                  <select
                    required
                    value={form.plan_id}
                    onChange={(e) => updateField("plan_id", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  >
                    <option value="">Select plan</option>
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} (
                        {plan.max_customers === null
                          ? amritStaticT("Unlimited")
                          : `${Number(plan.max_customers).toLocaleString(
                              "en-IN"
                            )} customers`}
                        )
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={amritStaticT("Status")}>
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold capitalize text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={amritStaticT("Billing Cycle")}>
                  <select
                    value={form.billing_cycle}
                    onChange={(e) =>
                      updateField("billing_cycle", e.target.value)
                    }
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  >
                    <option value="monthly">{amritStaticT("Monthly")}</option>
                    <option value="yearly">{amritStaticT("Yearly")}</option>
                    <option value="custom">{amritStaticT("Custom")}</option>
                  </select>
                </Field>

                <Field label={amritStaticT("Custom Customer Limit")}>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.custom_customer_limit}
                    onChange={(e) =>
                      updateField("custom_customer_limit", e.target.value)
                    }
                    placeholder={amritStaticT("Use default plan limit")}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  />
                </Field>
              </div>

              {/* Access Toggles */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Access Overrides
                </p>

                <ToggleRow
                  icon={<FiGift size={17} />}
                  title="Complimentary Access"
                  description="Mark subscription as free or admin-sponsored."
                  checked={form.is_complimentary}
                  onChange={(checked) =>
                    updateField("is_complimentary", checked)
                  }
                />

                <div className="h-px bg-slate-200/80" />

                <ToggleRow
                  icon={<FiShield size={17} />}
                  title="Full-Access Override"
                  description="Bypass plan customer limits for this business."
                  checked={form.full_access_override}
                  onChange={(checked) =>
                    updateField("full_access_override", checked)
                  }
                />
              </div>

              {/* Audit & Expiration */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field
                  label={amritStaticT("Access Reason")}
                  required={form.full_access_override}
                >
                  <input
                    type="text"
                    required={form.full_access_override}
                    value={form.grant_reason}
                    onChange={(e) =>
                      updateField("grant_reason", e.target.value)
                    }
                    placeholder={amritStaticT("Reason for complimentary or override access")}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                  />
                </Field>

                <Field label={amritStaticT("Override Expiration")}>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <FiCalendar size={14} />
                    </span>
                    <input
                      type="datetime-local"
                      value={form.access_expires_at}
                      onChange={(e) =>
                        updateField("access_expires_at", e.target.value)
                      }
                      className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                    />
                  </div>
                </Field>
              </div>
            </div>

            <footer className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
              >{amritStaticT("Cancel")}</button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-50 sm:text-sm"
              >
                <FiSave size={15} />
                {saving ? amritStaticT("Saving Changes…") : amritStaticT("Save Changes")}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}

// =====================================================================
// PAYMENT VERIFICATIONS PANEL
// =====================================================================
function PaymentManagementPanel({
  payments,
  pendingPayments,
  successfulPayments,
  totalRevenue,
  onReview,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="space-y-4 sm:space-y-5">
      {/* KPI Row: 1st Card Obsidian Hero + 2 Crisp White Contrast Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label={amritStaticT("Verified Revenue")}
          value={totalRevenue}
          isCurrency
          description={`${successfulPayments.length} approved payments`}
          icon={<FiCheckCircle />}
          heroDark
          delay={0}
        />
        <StatCard
          label={amritStaticT("Pending Approval")}
          value={pendingPayments.length}
          description={amritStaticT("Awaiting proof check")}
          icon={<FiClock />}
          accent="amber"
          delay={45}
        />
        <StatCard
          label={amritStaticT("Total Submissions")}
          value={payments.length}
          description={amritStaticT("All payment attempts")}
          icon={<FiCreditCard />}
          accent="indigo"
          delay={90}
        />
      </div>

      {/* Verification Ledger Card */}
      <div
        style={{ animationDelay: "140ms" }}
        className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Payment Verifications")}</h2>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
              {payments.length}
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Verify screenshots & UTRs
          </span>
        </div>

        {payments.length === 0 ? (
          <div className="px-5 py-12 text-center text-xs text-slate-500 sm:text-sm">
            No subscription payment submissions found yet.
          </div>
        ) : (
          <>
            {/* Mobile Payment Cards (< lg) */}
            <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
              {payments.map((payment) => (
                <article key={payment.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {payment.businesses?.name || "Unknown business"}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {payment.subscription_plans?.name || "—"} •{" "}
                        <span className="capitalize">
                          {payment.billing_cycle}
                        </span>
                      </p>
                    </div>
                    <StatusBadge status={payment.payment_status} />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-xs">
                    <span className="font-extrabold tabular-nums text-emerald-700">
                      ₹{Number(payment.amount || 0).toLocaleString("en-IN")}
                    </span>
                    <span className="truncate font-mono text-[11px] text-slate-600">
                      UTR: {payment.reference_no || "—"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onReview(payment)}
                    className={`w-full rounded-xl py-2.5 text-xs font-bold transition ${
                      payment.payment_status === "pending"
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : "bg-[#090D16] text-white hover:bg-slate-800"
                    }`}
                  >
                    {payment.payment_status === "pending"
                      ? amritStaticT("Review & Approve Proof")
                      : amritStaticT("View Payment Proof")}
                  </button>
                </article>
              ))}
            </div>)}</ResponsiveOnly>

            {/* Desktop Payment Table (lg+) */}
            <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">{amritStaticT("Business")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Plan")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Amount")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("UTR / Ref")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Submitted")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {payment.businesses?.name || "Unknown business"}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                          {payment.subscription_plans?.name || "—"}
                        </span>{" "}
                        <span className="text-xs capitalize text-slate-400">
                          ({payment.billing_cycle})
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-extrabold tabular-nums text-emerald-700">
                        ₹{Number(payment.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {payment.reference_no || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {new Date(payment.created_at).toLocaleDateString(
                          "en-IN",
                          {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          }
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={payment.payment_status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onReview(payment)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            payment.payment_status === "pending"
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "bg-[#090D16] text-white hover:bg-slate-800"
                          }`}
                        >
                          {payment.payment_status === "pending"
                            ? amritStaticT("Review Proof")
                            : amritStaticT("View Proof")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}
      </div>
    </div>
  );
}

// =====================================================================
// SHARED HELPER COMPONENTS (Screenshot Hybrid Contrast Theme)
// =====================================================================
function StatCard({
  label,
  value,
  description,
  icon,
  accent = "emerald",
  heroDark = false,
  active = false,
  onClick,
  isCurrency = false,
  className = "",
  delay = 0,
}) {
  const animatedVal = useAnimatedNumber(value);

  const accents = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/80",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/80",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/80",
    rose: "bg-rose-50 text-rose-600 ring-rose-200/80",
  };

  const formattedValue = isCurrency
    ? `₹${animatedVal.toLocaleString("en-IN")}`
    : animatedVal.toLocaleString("en-IN");

  const Wrapper = onClick ? "button" : "div";

  if (heroDark) {
    return (
      <Wrapper
        {...(onClick ? { type: "button", onClick, "aria-pressed": active } : {})}
        style={{ animationDelay: `${delay}ms` }}
        className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-[#090D16] p-4 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
          active
            ? "border-emerald-400 ring-2 ring-emerald-500/35"
            : "border-slate-800 hover:border-slate-700"
        } ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/25 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">
              {label}
            </p>
            <p className="mt-2 truncate text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
              {formattedValue}
            </p>
            {description && (
              <p className="mt-2 truncate text-[11px] text-emerald-400/90">
                {description}
              </p>
            )}
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 transition-transform group-hover:scale-105">
            {icon}
          </span>
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper
      {...(onClick ? { type: "button", onClick, "aria-pressed": active } : {})}
      style={{ animationDelay: `${delay}ms` }}
      className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
        active
          ? "border-emerald-500 ring-2 ring-emerald-500/25 shadow-sm"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {formattedValue}
          </p>
          {description && (
            <p className="mt-2 truncate text-[11px] text-slate-400">
              {description}
            </p>
          )}
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            accents[accent] || accents.emerald
          }`}
        >
          {icon}
        </span>
      </div>
    </Wrapper>
  );
}

function StatusBadge({ status }) {
  const styles = {
    active: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    successful: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    trialing: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    pending: "bg-amber-50 text-amber-700 ring-amber-200/80",
    past_due: "bg-amber-50 text-amber-700 ring-amber-200/80",
    cancelled: "bg-rose-50 text-rose-700 ring-rose-200/80",
    expired: "bg-rose-50 text-rose-700 ring-rose-200/80",
    rejected: "bg-rose-50 text-rose-700 ring-rose-200/80",
    suspended: "bg-rose-50 text-rose-700 ring-rose-200/80",
  };

  const label = String(status || "unknown").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${
        styles[status] || "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function ToggleRow({ icon, title, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 sm:text-sm">
            {title}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-emerald-600" />
        <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function Field({ label, required = false, children }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block text-xs font-bold text-slate-700">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      {children}
    </label>
  );
}

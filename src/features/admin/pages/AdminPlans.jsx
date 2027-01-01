import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { adminPlanService } from "../services/adminPlanService";
import {
  Search,
  Plus,
  Pencil,
  X,
  Check,
  Layers,
  Users,
  AlertCircle,
  CheckCircle2,
  Power,
  Sparkles,
  Loader2,
  Crown,
} from "lucide-react";

const EMPTY_FORM = {
  code: "",
  name: "",
  max_customers: "",
  price_monthly: "",
  price_yearly: "",
  is_custom: false,
  is_active: true,
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 sm:text-sm";

function money(value) {
  if (value === null || value === undefined || value === "") return "Custom";

  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function useAnimatedCount(target, loading, duration = 550) {
  const isNumeric = typeof target === "number" && !Number.isNaN(target);
  const [display, setDisplay] = useState(isNumeric ? 0 : target);

  useEffect(() => {
    if (loading || !isNumeric) {
      setDisplay(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, loading, isNumeric, duration]);

  return display;
}

function Field({ label, hint, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>
      )}
    </label>
  );
}

function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  featured = false,
  active = false,
  loading = false,
  accent = "emerald",
  onClick,
}) {
  const animated = useAnimatedCount(value, loading);

  const iconThemes = {
    featured:
      "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-sm shadow-emerald-500/25",
    emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
    amber: "bg-amber-50 text-amber-600 ring-1 ring-amber-200/80",
    violet: "bg-violet-50 text-violet-600 ring-1 ring-violet-200/80",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:p-4 ${
        featured
          ? "border-slate-800 bg-[#090D16] text-white shadow-md"
          : active
            ? "border-emerald-500 bg-white shadow-xs ring-2 ring-emerald-500/20"
            : "border-slate-200/90 bg-white text-slate-900 hover:border-emerald-400/60"
      }`}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-emerald-500/20 blur-xl transition-transform duration-500 group-hover:scale-125"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`truncate text-[11px] font-semibold ${
              featured ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {label}
          </p>

          {loading ? (
            <div
              className={`mt-1.5 h-6 w-12 animate-pulse rounded-md ${
                featured ? "bg-white/10" : "bg-slate-100"
              }`}
            />
          ) : (
            <p
              className={`mt-1 font-mono text-xl font-bold tracking-tight sm:text-2xl ${
                featured ? "text-white" : "text-slate-900"
              }`}
            >
              {animated.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
            featured ? iconThemes.featured : iconThemes[accent]
          }`}
        >
          <Icon size={15} strokeWidth={2.2} />
        </div>
      </div>

      <p className="mt-2 truncate text-[10px] text-slate-400 sm:text-[11px]">
        {detail}
      </p>
    </button>
  );
}

function Notice({ notice, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!notice) return null;

  const success = notice.type === "success";
  const Icon = success ? CheckCircle2 : AlertCircle;

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium animate-[fadeIn_200ms_ease-out] ${
        success
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-rose-200 bg-rose-50 text-rose-700"
      }`}
    >
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span className="flex-1">{notice.text}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label={amritStaticT("Dismiss")}
        className="rounded-md p-0.5 hover:bg-black/5"
      >
        <X size={15} />
      </button>
    </div>
  );
}

export default function AdminPlans() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusBusy, setStatusBusy] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [billingPreview, setBillingPreview] = useState("monthly");

  const [editorOpen, setEditorOpen] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [notice, setNotice] = useState(null);

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Subscription Plans | JalVyapar HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    const prevContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = prevTitle;
      if (existed) {
        if (prevContent !== null) robotsMeta.setAttribute("content", prevContent);
        else robotsMeta.removeAttribute("content");
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  const loadPlans = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const rows = await adminPlanService.getPlans();
      setPlans(rows);
    } catch (error) {
      if (!silent) {
        setNotice({
          type: "error",
          text: error.message || "Unable to load subscription plans.",
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + automatic 60s background sync (no refresh button)
  useEffect(() => {
    loadPlans(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadPlans(true);
      }
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadPlans]);

  const filteredPlans = useMemo(() => {
    const query = search.trim().toLowerCase();

    return plans.filter((plan) => {
      const matchesSearch =
        !query || `${plan.name} ${plan.code}`.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && plan.is_active) ||
        (statusFilter === "inactive" && !plan.is_active) ||
        (statusFilter === "custom" && plan.is_custom);

      return matchesSearch && matchesStatus;
    });
  }, [plans, search, statusFilter]);

  const activeCount = useMemo(
    () => plans.filter((plan) => plan.is_active).length,
    [plans]
  );

  const customCount = useMemo(
    () => plans.filter((plan) => plan.is_custom).length,
    [plans]
  );

  function updateForm(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function openCreate() {
    setEditingPlan(null);
    setForm({ ...EMPTY_FORM });
    setNotice(null);
    setEditorOpen(true);
    requestAnimationFrame(() => setModalVisible(true));
  }

  function openEdit(plan) {
    setEditingPlan(plan);

    setForm({
      code: plan.code || "",
      name: plan.name || "",
      max_customers: plan.max_customers ?? "",
      price_monthly: plan.price_monthly ?? "",
      price_yearly: plan.price_yearly ?? "",
      is_custom: Boolean(plan.is_custom),
      is_active: Boolean(plan.is_active),
    });

    setNotice(null);
    setEditorOpen(true);
    requestAnimationFrame(() => setModalVisible(true));
  }

  function closeEditor() {
    if (saving) return;

    setModalVisible(false);
    setTimeout(() => {
      setEditorOpen(false);
      setEditingPlan(null);
      setForm({ ...EMPTY_FORM });
    }, 180);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setNotice(null);

    try {
      const saved = await adminPlanService.savePlan(
        form,
        editingPlan?.id || null
      );

      closeEditor();

      setNotice({
        type: "success",
        text: `${saved.name} ${
          editingPlan ? "updated" : "created"
        } successfully.`,
      });

      await loadPlans(true);
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Unable to save plan.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(plan) {
    const nextStatus = !plan.is_active;
    const action = nextStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${plan.name}?`
    );

    if (!confirmed) return;

    setStatusBusy(plan.id);
    setNotice(null);

    try {
      const updated = await adminPlanService.setPlanStatus(
        plan.id,
        nextStatus
      );

      setPlans((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );

      setNotice({
        type: "success",
        text: `${updated.name} ${action}d successfully.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Unable to update plan status.",
      });
    } finally {
      setStatusBusy("");
    }
  }

  useEffect(() => {
    if (!editorOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape" && !saving) {
        closeEditor();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [editorOpen, saving]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* COMPACT CATALOGUE ACTION STRIP (NO REFRESH BUTTON) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs sm:px-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-500/25">
            <Sparkles size={11} />
            <span>PRICING CATALOGUE</span>
          </span>
          <span className="hidden text-xs text-slate-500 sm:inline">
            Configure subscription tiers & customer caps
          </span>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-95"
        >
          <Plus size={15} strokeWidth={2.4} />
          <span>New Plan</span>
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {/* INTERACTIVE KPI FILTER CARDS */}
      <section className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 sm:gap-3">
        <KpiCard
          label="Total Plans"
          value={plans.length}
          detail="Configured tiers"
          icon={Layers}
          featured
          loading={loading}
          onClick={() => setStatusFilter("all")}
        />
        <KpiCard
          label="Active Plans"
          value={activeCount}
          detail="Live for signup"
          icon={Check}
          accent="emerald"
          loading={loading}
          active={statusFilter === "active"}
          onClick={() =>
            setStatusFilter((prev) => (prev === "active" ? "all" : "active"))
          }
        />
        <KpiCard
          label="Inactive Plans"
          value={plans.length - activeCount}
          detail="Hidden from signup"
          icon={Power}
          accent="amber"
          loading={loading}
          active={statusFilter === "inactive"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "inactive" ? "all" : "inactive"
            )
          }
        />
        <KpiCard
          label="Custom Plans"
          value={customCount}
          detail="Enterprise limits"
          icon={Crown}
          accent="violet"
          loading={loading}
          active={statusFilter === "custom"}
          onClick={() =>
            setStatusFilter((prev) => (prev === "custom" ? "all" : "custom"))
          }
        />
      </section>

      {/* PLAN CATALOGUE */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Configured Tiers")}</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
              {filteredPlans.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* MOBILE BILLING PREVIEW SWITCHER (< md) */}
            <div className="flex items-center rounded-xl bg-slate-100 p-0.5 md:hidden">
              <button
                type="button"
                onClick={() => setBillingPreview("monthly")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  billingPreview === "monthly"
                    ? "bg-[#090D16] text-emerald-300 shadow-2xs"
                    : "text-slate-600"
                }`}
              >{amritStaticT("Monthly")}</button>
              <button
                type="button"
                onClick={() => setBillingPreview("yearly")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  billingPreview === "yearly"
                    ? "bg-[#090D16] text-emerald-300 shadow-2xs"
                    : "text-slate-600"
                }`}
              >{amritStaticT("Yearly")}</button>
            </div>

            <div className="relative flex-1 sm:w-56 sm:flex-initial">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search plan or code...")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label={amritStaticT("Filter by status")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 focus:bg-white"
            >
              <option value="all">{amritStaticT("All Status")}</option>
              <option value="active">{amritStaticT("Active")}</option>
              <option value="inactive">{amritStaticT("Inactive")}</option>
              <option value="custom">{amritStaticT("Custom")}</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
              >
                <div className="space-y-1.5">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-7 w-20 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
              <Layers size={22} />
            </div>
            <h3 className="mt-3 text-sm font-bold text-slate-800">{amritStaticT("No plans found")}</h3>
            <p className="mt-1 text-xs text-slate-500">
              Try another search term or reset your status filter.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE COMPACT PLAN CARDS (< md) */}
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 md:hidden">
              {filteredPlans.map((plan) => {
                const isCustom = plan.is_custom || plan.max_customers == null;
                const priceDisplay =
                  billingPreview === "yearly"
                    ? money(plan.price_yearly)
                    : money(plan.price_monthly);

                return (
                  <div
                    key={plan.id}
                    className={`space-y-2.5 p-3.5 transition ${
                      plan.is_active ? "" : "bg-slate-50/60 opacity-85"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="truncate text-xs font-bold text-slate-900">
                            {plan.name}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              plan.is_active
                                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                                : "bg-slate-100 text-slate-500 ring-1 ring-slate-200/80"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                plan.is_active
                                  ? "bg-emerald-500"
                                  : "bg-slate-400"
                              }`}
                            />
                            {plan.is_active ? amritStaticT("Active") : amritStaticT("Inactive")}
                          </span>
                        </div>

                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                          {plan.code}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-sm font-extrabold text-slate-900">
                          {priceDisplay}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          /{billingPreview === "yearly" ? "yr" : "mo"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                        <Users size={12} className="text-emerald-600" />
                        {isCustom
                          ? amritStaticT("Custom capacity")
                          : `${Number(plan.max_customers).toLocaleString(
                              "en-IN"
                            )} customers`}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(plan)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 active:scale-95"
                        >
                          <Pencil size={12} />
                          <span>{amritStaticT("Edit")}</span>
                        </button>

                        <button
                          type="button"
                          disabled={statusBusy === plan.id}
                          onClick={() => toggleStatus(plan)}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 disabled:opacity-50 ${
                            plan.is_active
                              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
                              : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                          }`}
                        >
                          {statusBusy === plan.id
                            ? "..."
                            : plan.is_active
                              ? amritStaticT("Disable")
                              : amritStaticT("Enable")}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP TABLE (>= md) */}
            <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">{amritStaticT("Plan")}</th>
                    <th className="px-5 py-3">{amritStaticT("Capacity")}</th>
                    <th className="px-5 py-3">{amritStaticT("Monthly")}</th>
                    <th className="px-5 py-3">{amritStaticT("Yearly")}</th>
                    <th className="px-5 py-3">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3 text-right">{amritStaticT("Actions")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredPlans.map((plan) => (
                    <tr
                      key={plan.id}
                      className="transition hover:bg-slate-50/90"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900">{plan.name}</p>
                          {plan.is_custom && (
                            <span className="rounded bg-violet-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-violet-700 ring-1 ring-violet-200">
                              CUSTOM
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-slate-400">
                          {plan.code}
                        </p>
                      </td>

                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                        {plan.is_custom || plan.max_customers == null
                          ? "Custom limit"
                          : `${Number(plan.max_customers).toLocaleString(
                              "en-IN"
                            )} customers`}
                      </td>

                      <td className="px-5 py-3.5 font-mono text-sm font-bold text-slate-900">
                        {money(plan.price_monthly)}
                      </td>

                      <td className="px-5 py-3.5 font-mono text-sm font-bold text-slate-900">
                        {money(plan.price_yearly)}
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            plan.is_active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                              : "bg-slate-100 text-slate-500 ring-1 ring-slate-200/80"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              plan.is_active
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {plan.is_active ? amritStaticT("Active") : amritStaticT("Inactive")}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(plan)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-700 active:scale-95"
                          >
                            <Pencil size={13} />
                            <span>{amritStaticT("Edit")}</span>
                          </button>

                          <button
                            type="button"
                            disabled={statusBusy === plan.id}
                            onClick={() => toggleStatus(plan)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-50 ${
                              plan.is_active
                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 hover:bg-rose-100"
                                : "bg-[#090D16] text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                            }`}
                          >
                            {statusBusy === plan.id
                              ? amritStaticT("Updating...")
                              : plan.is_active
                                ? amritStaticT("Deactivate")
                                : amritStaticT("Activate")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}
      </section>

      {/* ANIMATED PLAN EDITOR MODAL / BOTTOM SHEET */}
      {editorOpen && (
        <div
          className={`fixed inset-0 z-[100] flex items-end justify-center bg-[#090D16]/75 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-5 ${
            modalVisible ? "opacity-100" : "opacity-0"
          }`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              closeEditor();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-modal-title"
            className={`flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
              modalVisible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-[0.98] opacity-0 sm:translate-y-3"
            }`}
          >
            {/* MOBILE DRAG PILL */}
            <div className="flex justify-center bg-[#090D16] pt-2 sm:hidden">
              <span className="h-1 w-9 rounded-full bg-white/20" />
            </div>

            {/* OBSIDIAN HEADER */}
            <header className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#090D16] px-4 py-3.5 text-white sm:px-6">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  Plan Configuration
                </p>
                <h2
                  id="plan-modal-title"
                  className="mt-0.5 text-sm font-bold text-white sm:text-base"
                >
                  {editingPlan
                    ? amritStaticT("Edit Subscription Plan")
                    : amritStaticT("Create Subscription Plan")}
                </h2>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeEditor}
                aria-label={amritStaticT("Close")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </header>

            <form
              onSubmit={handleSubmit}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              <div className="space-y-4 p-4 sm:p-6">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Field label={amritStaticT("Plan Name")}>
                    <input
                      required
                      value={form.name}
                      onChange={(event) => updateForm("name", event.target.value)}
                      placeholder={amritStaticT("e.g. Growth Starter")}
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field
                    label={amritStaticT("Plan Code")}
                    hint={
                      editingPlan
                        ? "Existing codes cannot be changed."
                        : "Unique slug, e.g. growth_starter"
                    }
                  >
                    <input
                      required
                      disabled={Boolean(editingPlan)}
                      value={form.code}
                      onChange={(event) => updateForm("code", event.target.value)}
                      placeholder="growth_starter"
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </Field>

                  <Field label={amritStaticT("Monthly Price (₹)")}>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={form.is_custom}
                      value={form.price_monthly}
                      onChange={(event) =>
                        updateForm("price_monthly", event.target.value)
                      }
                      placeholder={form.is_custom ? amritStaticT("Custom") : "59"}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </Field>

                  <Field label={amritStaticT("Yearly Price (₹)")}>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={form.is_custom}
                      value={form.price_yearly}
                      onChange={(event) =>
                        updateForm("price_yearly", event.target.value)
                      }
                      placeholder={form.is_custom ? amritStaticT("Custom") : "590"}
                      className={`${INPUT_CLASS} font-mono`}
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field
                      label={amritStaticT("Maximum Active Customers")}
                      hint="Custom plans support negotiated customer limits."
                    >
                      <input
                        type="number"
                        min="1"
                        step="1"
                        disabled={form.is_custom}
                        value={form.max_customers}
                        onChange={(event) =>
                          updateForm("max_customers", event.target.value)
                        }
                        placeholder={form.is_custom ? amritStaticT("Custom") : "100"}
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </Field>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.is_custom}
                      onChange={(event) =>
                        updateForm("is_custom", event.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      <span className="block text-xs font-bold text-slate-900 sm:text-sm">
                        Custom / Enterprise Plan
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        Pricing and customer limit are configured per contract.
                      </span>
                    </span>
                  </label>

                  <div className="border-t border-slate-200/80" />

                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(event) =>
                        updateForm("is_active", event.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>
                      <span className="block text-xs font-bold text-slate-900 sm:text-sm">
                        Plan is Active
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        Available for new business subscriptions.
                      </span>
                    </span>
                  </label>
                </div>

                {editingPlan && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
                    Updating catalogue values does not alter past payment records. Verify customer-cap impact before lowering limits.
                  </div>
                )}
              </div>

              <footer className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-white px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex sm:justify-end sm:px-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeEditor}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >{amritStaticT("Cancel")}</button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-95 disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{amritStaticT("Saving...")}</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      <span>{editingPlan ? amritStaticT("Save Changes") : "Create Plan"}</span>
                    </>
                  )}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

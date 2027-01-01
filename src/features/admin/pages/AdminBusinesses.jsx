import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  ShieldAlert,
  Archive,
  Search,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ArrowUpRight,
  ShieldCheck,
  X,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";

import BusinessStatusBadge from "../components/BusinessStatusBadge";
import BusinessStatusModal from "../components/BusinessStatusModal";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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

function AccountStatusBadge({ status }) {
  const normalized = String(status || "unknown").toLowerCase();

  const styles = {
    active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/90",
    inactive: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90",
    archived: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/90",
    unknown: "bg-slate-100 text-slate-600 ring-1 ring-slate-200/90",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize sm:text-[11px] ${
        styles[normalized] || styles.unknown
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{normalized}</span>
    </span>
  );
}

function KpiCard({
  title,
  value,
  description,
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
    slate: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80",
    rose: "bg-rose-50 text-rose-600 ring-1 ring-rose-200/80",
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
            {title}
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
        {description}
      </p>
    </button>
  );
}

export default function AdminBusinesses() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [businesses, setBusinesses] = useState([]);
  const [accessStatuses, setAccessStatuses] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [accessError, setAccessError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");

  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const hasLoadedRef = useRef(false);

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Registered Businesses | JalVyapar HQ";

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

  // Load businesses & suspension statuses
  const loadBusinesses = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      setError("");
      setAccessError("");

      const { data, error: queryError } = await supabase
        .from("businesses")
        .select(
          "id, name, legal_name, email, phone, district, state, status, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (queryError) throw queryError;

      const businessList = data || [];
      setBusinesses(businessList);
      hasLoadedRef.current = true;

      if (businessList.length > 0) {
        const businessIds = businessList.map((business) => business.id);

        const { data: accessData, error: accessQueryError } = await supabase
          .from("business_access_controls")
          .select(
            "business_id, is_suspended, suspension_reason, suspended_at, suspended_by, updated_at"
          )
          .in("business_id", businessIds);

        if (accessQueryError) {
          throw accessQueryError;
        }

        const statusMap = {};
        (accessData || []).forEach((item) => {
          statusMap[item.business_id] = item;
        });

        setAccessStatuses(statusMap);
      } else {
        setAccessStatuses({});
      }
    } catch (err) {
      console.error("Business list error:", err);

      if (hasLoadedRef.current) {
        setAccessError(err.message);
      } else if (!silent) {
        setError(err.message || "Unable to load registered businesses.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + automatic 60s background sync (no refresh button)
  useEffect(() => {
    loadBusinesses(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadBusinesses(true);
      }
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadBusinesses]);

  const filteredBusinesses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return businesses.filter((business) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          business.name,
          business.legal_name,
          business.email,
          business.phone,
          business.district,
          business.state,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(normalizedSearch)
          );

      const matchesStatus =
        statusFilter === "all" || business.status === statusFilter;

      const isSuspended = accessStatuses[business.id]?.is_suspended === true;

      const matchesAccess =
        accessFilter === "all" ||
        (accessFilter === "suspended" && isSuspended) ||
        (accessFilter === "active" && !isSuspended);

      return matchesSearch && matchesStatus && matchesAccess;
    });
  }, [businesses, search, statusFilter, accessFilter, accessStatuses]);

  const activeCount = useMemo(
    () => businesses.filter((b) => b.status === "active").length,
    [businesses]
  );

  const inactiveCount = businesses.length - activeCount;

  const suspendedCount = useMemo(
    () =>
      businesses.filter((b) => accessStatuses[b.id]?.is_suspended === true)
        .length,
    [businesses, accessStatuses]
  );

  const handleStatusSuccess = (updatedStatus) => {
    if (!selectedBusiness) return;

    setAccessStatuses((previous) => ({
      ...previous,
      [selectedBusiness.id]: updatedStatus,
    }));

    setSelectedBusiness(null);
  };

  const hasFilters =
    Boolean(search) || statusFilter !== "all" || accessFilter !== "all";

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {accessError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            Suspension status could not be refreshed: {accessError}
          </span>
        </div>
      )}

      {/* INTERACTIVE KPI FILTER CARDS */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 sm:gap-3">
        <KpiCard
          title="Loaded Businesses"
          value={businesses.length}
          description="Latest 100 registered"
          icon={Building2}
          featured
          loading={loading}
          onClick={() => {
            setStatusFilter("all");
            setAccessFilter("all");
          }}
        />

        <KpiCard
          title="Active Accounts"
          value={activeCount}
          description="Active business status"
          icon={CheckCircle2}
          accent="emerald"
          loading={loading}
          active={statusFilter === "active"}
          onClick={() =>
            setStatusFilter((prev) => (prev === "active" ? "all" : "active"))
          }
        />

        <KpiCard
          title="Other Statuses"
          value={inactiveCount}
          description="Inactive or archived"
          icon={Archive}
          accent="slate"
          loading={loading}
          active={statusFilter === "inactive"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "inactive" ? "all" : "inactive"
            )
          }
        />

        <KpiCard
          title="Restricted / Suspended"
          value={suspendedCount}
          description="Blocked by HQ admin"
          icon={ShieldAlert}
          accent="rose"
          loading={loading}
          active={accessFilter === "suspended"}
          onClick={() =>
            setAccessFilter((prev) =>
              prev === "suspended" ? "all" : "suspended"
            )
          }
        />
      </div>

      {/* DIRECTORY CONTAINER */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        {/* SEARCH & FILTER BAR */}
        <div className="space-y-2.5 border-b border-slate-100 p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search name, email, phone, city...")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label={amritStaticT("Filter by account status")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              <option value="all">All Account Statuses</option>
              <option value="active">{amritStaticT("Active")}</option>
              <option value="inactive">{amritStaticT("Inactive")}</option>
              <option value="archived">{amritStaticT("Archived")}</option>
            </select>

            <select
              value={accessFilter}
              onChange={(event) => setAccessFilter(event.target.value)}
              aria-label={amritStaticT("Filter by platform access")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              <option value="all">All Access States</option>
              <option value="active">Permitted (Not Suspended)</option>
              <option value="suspended">Suspended Only</option>
            </select>
          </div>

          {hasFilters && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <span className="text-[11px] text-slate-400">{amritStaticT("Showing") + " "}{filteredBusinesses.length} matching account(s)
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setAccessFilter("all");
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-800"
              >{amritStaticT("Reset filters")}</button>
            </div>
          )}
        </div>

        {/* DIRECTORY HEADER BAR */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Business Directory")}</h2>
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80">
              {filteredBusinesses.length}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Sparkles size={11} className="text-emerald-600" />
            <span>Auto-sync</span>
          </span>
        </div>

        {/* LOADING SKELETON */}
        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-100" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-36 animate-pulse rounded bg-slate-100" />
                    <div className="h-3 w-48 animate-pulse rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-7 w-20 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
              <Building2 size={22} />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">
              No businesses found
            </p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
              Try clearing your search term or switching status filters.
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE COMPACT BUSINESS CARDS (< lg) */}
            <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
              {filteredBusinesses.map((business) => {
                const isSuspended =
                  accessStatuses[business.id]?.is_suspended === true;
                const initial =
                  business.name?.trim()?.charAt(0)?.toUpperCase() || "B";
                const locationText = [business.district, business.state]
                  .filter(Boolean)
                  .join(", ");

                return (
                  <div
                    key={business.id}
                    className={`relative space-y-2.5 p-3.5 transition ${
                      isSuspended ? "bg-rose-50/35" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <Link
                        to={`/admin/businesses/${business.id}`}
                        className="group flex min-w-0 items-center gap-2.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-bold text-emerald-400 transition group-hover:bg-emerald-500 group-hover:text-slate-950">
                          {initial}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 group-hover:text-emerald-700 sm:text-sm">
                            {business.name || "Unnamed business"}
                          </p>
                          {business.legal_name && (
                            <p className="truncate text-[11px] text-slate-500">
                              {business.legal_name}
                            </p>
                          )}
                        </div>
                      </Link>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <BusinessStatusBadge suspended={isSuspended} />
                        <AccountStatusBadge status={business.status} />
                      </div>
                    </div>

                    {/* COMPACT CONTACT & LOCATION PILLS */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                      {business.phone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone size={10} className="text-slate-400" />
                          {business.phone}
                        </span>
                      )}

                      {locationText && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={10} className="text-slate-400" />
                          {locationText}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Calendar size={10} />
                        {formatDate(business.created_at)}
                      </span>
                    </div>

                    {/* BOTTOM ACTION BAR */}
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <Link
                        to={`/admin/businesses/${business.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                      >
                        <span>Inspect Dossier</span>
                        <ArrowUpRight size={13} />
                      </Link>

                      <button
                        type="button"
                        onClick={() => setSelectedBusiness(business)}
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                          isSuspended
                            ? "bg-emerald-500 text-slate-950 shadow-2xs"
                            : "bg-[#090D16] text-emerald-300 hover:bg-emerald-500 hover:text-slate-950"
                        }`}
                      >
                        <ShieldCheck size={12} />
                        <span>{amritStaticT("Manage Access")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP TABLE (>= lg) */}
            <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">{amritStaticT("Business")}</th>
                    <th className="px-5 py-3">{amritStaticT("Contact")}</th>
                    <th className="px-5 py-3">{amritStaticT("Location")}</th>
                    <th className="px-5 py-3">{amritStaticT("Account")}</th>
                    <th className="px-5 py-3">{amritStaticT("HQ Access")}</th>
                    <th className="px-5 py-3">{amritStaticT("Registered")}</th>
                    <th className="px-5 py-3 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredBusinesses.map((business) => {
                    const accessStatus = accessStatuses[business.id] || {
                      is_suspended: false,
                    };
                    const isSuspended = accessStatus.is_suspended === true;
                    const initial =
                      business.name?.trim()?.charAt(0)?.toUpperCase() || "B";

                    return (
                      <tr
                        key={business.id}
                        className={`group transition ${
                          isSuspended
                            ? "bg-rose-50/30 hover:bg-rose-50/60"
                            : "hover:bg-slate-50/90"
                        }`}
                      >
                        {/* Business Name */}
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/admin/businesses/${business.id}`}
                            className="flex items-center gap-3"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-bold text-emerald-400 transition-colors group-hover:bg-emerald-500 group-hover:text-slate-950">
                              {initial}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-bold text-slate-900 group-hover:text-emerald-700">
                                {business.name || "Unnamed business"}
                              </p>
                              {business.legal_name && (
                                <p className="truncate text-xs text-slate-500">
                                  {business.legal_name}
                                </p>
                              )}
                            </div>
                          </Link>
                        </td>

                        {/* Contact */}
                        <td className="px-5 py-3.5">
                          <p className="flex items-center gap-1.5 font-mono text-xs font-medium text-slate-800">
                            <Phone size={12} className="text-slate-400" />
                            <span>{business.phone || "No phone"}</span>
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail size={12} className="text-slate-400" />
                            <span className="max-w-[180px] truncate">
                              {business.email || "No email"}
                            </span>
                          </p>
                        </td>

                        {/* Location */}
                        <td className="px-5 py-3.5 text-xs font-medium text-slate-600">
                          {[business.district, business.state]
                            .filter(Boolean)
                            .join(", ") || "—"}
                        </td>

                        {/* Account Status */}
                        <td className="px-5 py-3.5">
                          <AccountStatusBadge status={business.status} />
                        </td>

                        {/* Platform Access Status */}
                        <td className="px-5 py-3.5">
                          <BusinessStatusBadge suspended={isSuspended} />
                        </td>

                        {/* Registered */}
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDate(business.created_at)}
                        </td>

                        {/* Manage Access */}
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBusiness(business)}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-slate-950 active:scale-95"
                          >
                            <ShieldCheck size={13} />
                            <span>{amritStaticT("Manage Access")}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}

        {/* Footer */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[11px] font-medium text-slate-500">{amritStaticT("Showing")}{" "}
          <strong className="font-mono text-slate-800">
            {filteredBusinesses.length}
          </strong>{" "}{amritStaticT("of")}{" "}
          <strong className="font-mono text-slate-800">
            {businesses.length}
          </strong>{" "}
          loaded businesses
        </div>
      </section>

      {/* Business Suspension / Reactivation Modal */}
      {selectedBusiness && (
        <BusinessStatusModal
          business={selectedBusiness}
          accessStatus={
            accessStatuses[selectedBusiness.id] || {
              is_suspended: false,
              suspension_reason: null,
              suspended_at: null,
            }
          }
          onClose={() => setSelectedBusiness(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </div>
  );
}

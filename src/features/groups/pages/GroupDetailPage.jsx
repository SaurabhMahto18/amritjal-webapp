import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import BrandedLoadingState from "../../../components/common/LoadingState";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Users,
  Package,
  Wallet,
  Plus,
  Trash2,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Pencil,
  X,
  Phone,
  UsersRound,
  UserRound,
  HandCoins,
  Search,
  ArrowDownToLine,
  CheckCircle2,
  ShieldAlert,
  ChevronRight,
} from "lucide-react";

import groupService from "../services/groupService";
import useGroups from "../hooks/useGroups";
import GroupForm from "../components/GroupForm";

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const compactCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function CustomerMobileCard({ customer, saving, onRequestRemove }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [deleteRevealed, setDeleteRevealed] = useState(false);
  const pointerStart = useRef(null);
  const swipedRef = useRef(false);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse") return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
    swipedRef.current = false;
  };

  const handlePointerUp = (event) => {
    if (!pointerStart.current) return;

    const deltaX = event.clientX - pointerStart.current.x;
    const deltaY = event.clientY - pointerStart.current.y;
    pointerStart.current = null;

    if (Math.abs(deltaX) > 36 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      setDeleteRevealed(deltaX < 0);
      swipedRef.current = true;
    }
  };

  const phoneNumber = String(customer.phone || "").trim();
  const phoneHref = phoneNumber
    ? `tel:${phoneNumber.replace(/[^\d+]/g, "")}`
    : undefined;

  const rawDue = Number(
    customer.due ?? customer.totalDue ?? customer.total_due ?? 0
  );
  const rawAdvance = Number(
    customer.advance ?? customer.advanceAmount ?? customer.advance_amount ?? 0
  );
  const totalDue = Math.max(0, rawDue);
  const advanceAmount =
    totalDue > 0
      ? 0
      : Math.max(Math.abs(rawAdvance), Math.max(0, -rawDue));
  const hasDue = totalDue > 0;
  const accountAmount = hasDue ? totalDue : advanceAmount;
  const pastDue = Number(customer.pastDue ?? customer.past_due ?? 0);
  const currentDue = Number(customer.currentDue ?? customer.current_due ?? 0);
  const jarBalance = Number(customer.jarBalance ?? customer.jar_balance ?? 0);

  return (
    <article
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerStart.current = null;
      }}
      onClickCapture={(event) => {
        if (event.target.closest?.("[data-swipe-delete]")) return;
        if (swipedRef.current) {
          swipedRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        } else if (deleteRevealed) {
          setDeleteRevealed(false);
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      className="relative overflow-hidden rounded-2xl border border-[#E6E4DD] bg-rose-600 shadow-2xs touch-pan-y"
    >
      <div className="absolute inset-y-0 right-0 flex w-[82px] items-center justify-center bg-rose-600">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setDeleteRevealed(false);
            if (!saving) onRequestRemove(customer);
          }}
          disabled={saving}
          aria-label={`Remove ${customer.name} from group`}
          data-swipe-delete
          title={amritStaticT("Remove customer from group")}
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-white transition hover:bg-rose-700 disabled:opacity-60"
        >
          {saving ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <Trash2 size={18} />
          )}
          <span className="text-[10px] font-bold">{amritStaticT("Remove")}</span>
        </button>
      </div>

      <div
        className={`relative z-10 bg-white px-3 py-3 transition-transform duration-200 ease-out ${
          deleteRevealed ? "-translate-x-[82px]" : "translate-x-0"
        }`}
      >
        <Link
          to={`/customers/${customer.id}`}
          aria-label={`Open ${customer.name || "customer"} profile`}
          className="absolute inset-0 z-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
        />

        <div className="pointer-events-none relative z-10 flex items-center gap-2.5">
          <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
            <UserRound size={24} strokeWidth={1.9} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[13px] font-extrabold leading-5 text-[#20223A]">
              {customer.name}
            </h3>
            <p className="mt-0.5 truncate text-[11px] font-medium leading-4 text-slate-500">
              {customer.phone || "Phone not added"}
            </p>
            <p className="truncate text-[10px] leading-4 text-slate-400">
              {customer.area || customer.address || "Customer"}
            </p>
          </div>

          <div className="pointer-events-auto relative z-20 flex shrink-0 items-center gap-1.5 pr-0.5">
            {phoneHref && (
              <a
                href={phoneHref}
                aria-label={`Call ${customer.name}`}
                onClick={(event) => event.stopPropagation()}
                className="flex size-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-indigo-700 transition hover:bg-indigo-50"
              >
                <Phone size={15} strokeWidth={2.1} />
              </a>
            )}
            <Link
              to={`/customers/${customer.id}`}
              aria-label={`Open account for ${customer.name}`}
              onClick={(event) => event.stopPropagation()}
              className="flex size-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-indigo-700 transition hover:bg-indigo-50"
            >
              <HandCoins size={16} strokeWidth={2} />
            </Link>
          </div>
        </div>

        <div className="pointer-events-none relative z-10 mt-2.5 grid grid-cols-4 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
          <div className="min-w-0 px-1">
            <p className="truncate text-xs font-extrabold text-indigo-700 tabular-nums">
              {jarBalance}
            </p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-slate-500">{amritStaticT("Balance Jar")}</p>
          </div>
          <div className="min-w-0 px-1">
            <p className="truncate text-xs font-extrabold text-[#20223A] tabular-nums">
              {compactCurrency(pastDue)}
            </p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-slate-500">{amritStaticT("Past Due")}</p>
          </div>
          <div className="min-w-0 px-1">
            <p className="truncate text-xs font-extrabold text-[#20223A] tabular-nums">
              {compactCurrency(currentDue)}
            </p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-slate-500">{amritStaticT("Current Due")}</p>
          </div>
          <div className="min-w-0 px-1">
            <p
              className={`truncate text-xs font-extrabold tabular-nums ${
                hasDue ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {compactCurrency(accountAmount)}
            </p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-slate-500">
              {hasDue ? amritStaticT("Total Due") : "Adv Amt"}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function GroupDetailPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { id } = useParams();
  const { updateGroup } = useGroups();

  const [group, setGroup] = useState(null);
  const loadedGroupIdRef = useRef(null);
  const [availableCustomers, setAvailableCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD GROUP DETAILS
  const loadGroup = useCallback(async () => {
    const isFirstLoadForGroup = loadedGroupIdRef.current !== id;
    if (isFirstLoadForGroup) setLoading(true);
    setError("");

    try {
      const [groupData, customerOptions] = await Promise.all([
        groupService.getById(id),
        groupService.getAvailableCustomers(id),
      ]);

      setGroup(groupData);
      loadedGroupIdRef.current = id;
      setAvailableCustomers(customerOptions || []);
    } catch (err) {
      console.error("Group detail loading failed:", err);
      setError(err?.message || "Unable to load group details.");
      if (isFirstLoadForGroup) {
        setGroup(null);
        setAvailableCustomers([]);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  // SEO METADATA
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");
    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    const groupName = group?.name || "Customer Group";
    document.title = `${groupName} | Group Details | JalVyapar`;

    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      group
        ? `Manage ${groupName} customer group, assigned customers, delivery areas, jar balances and outstanding accounts in JalVyapar.`
        : "Manage customer groups, assigned customers and delivery area records in JalVyapar."
    );
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex, nofollow");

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
  }, [group]);

  const groupCustomers = useMemo(
    () => (Array.isArray(group?.customers) ? group.customers : []),
    [group?.customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();

    return groupCustomers.filter((customer) => {
      const due = Number(
        customer.due ?? customer.totalDue ?? customer.total_due ?? 0
      );
      const advance = Number(
        customer.advance ??
          customer.advanceAmount ??
          customer.advance_amount ??
          0
      );

      const matchesSearch =
        !q ||
        String(customer.name || "").toLowerCase().includes(q) ||
        String(customer.phone || "").toLowerCase().includes(q) ||
        String(customer.area || customer.address || "")
          .toLowerCase()
          .includes(q);

      const matchesFilter =
        memberFilter === "all" ||
        (memberFilter === "due" && due > 0) ||
        (memberFilter === "advance" && (advance > 0 || due < 0)) ||
        (memberFilter === "clear" && due === 0 && advance === 0);

      return matchesSearch && matchesFilter;
    });
  }, [groupCustomers, memberSearch, memberFilter]);

  // ADD CUSTOMER TO GROUP
  async function handleAddCustomer(event) {
    event.preventDefault();

    if (!selectedCustomer) {
      setError("Please select a customer.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await groupService.addCustomer(id, selectedCustomer);
      setSelectedCustomer("");
      setSuccess("Customer added to group successfully.");
      setShowAddCustomerModal(false);
      await loadGroup();
    } catch (err) {
      setError(err?.message || "Unable to add customer.");
    } finally {
      setSaving(false);
    }
  }

  // REMOVE CUSTOMER FROM GROUP
  async function confirmRemoveCustomer() {
    if (!removeTarget?.id || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await groupService.removeCustomer(id, removeTarget.id);
      setSuccess(`${removeTarget.name} removed from group.`);
      setRemoveTarget(null);
      await loadGroup();
    } catch (err) {
      setError(err?.message || "Unable to remove customer.");
    } finally {
      setSaving(false);
    }
  }

  // EDIT GROUP
  async function handleUpdateGroup(values) {
    setEditSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateGroup(group.id, values);
      if (result) {
        setShowEditForm(false);
        await loadGroup();
        setSuccess("Group details updated successfully.");
      } else {
        setError(
          "Unable to update group. Please check the details and try again."
        );
      }
      return result;
    } catch (err) {
      setError(err?.message || "Unable to update group.");
      return false;
    } finally {
      setEditSaving(false);
    }
  }

  // EXPORT CSV
  function exportCsv() {
    if (!filteredCustomers.length) return;

    const headers = [
      "Customer Name",
      "Phone",
      "Area",
      "Balance Jar",
      "Due",
      "Advance",
    ];
    const rows = filteredCustomers.map((c) => [
      c.name || "",
      c.phone || "",
      c.area || c.address || "",
      Number(c.jarBalance ?? c.jar_balance ?? 0),
      Number(c.due ?? c.totalDue ?? c.total_due ?? 0),
      Number(c.advance ?? c.advanceAmount ?? c.advance_amount ?? 0),
    ]);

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
    link.download = `${(group?.name || "group").toLowerCase().replace(/\s+/g, "-")}-customers.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if(loading)return <BrandedLoadingState message="Loading group details..."/>;

  if (!group) {
    return (
      <main className="min-h-screen bg-[#FAF9F5] p-3 font-sans sm:p-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-rose-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-rose-700">
            <AlertCircle size={18} />
            <span>Group not available</span>
          </div>
          <p className="mt-2 text-sm text-rose-700">
            {error || "Group not found."}
          </p>
          <button
            type="button"
            onClick={() => void loadGroup()}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white"
          >
            <RefreshCw size={14} />{" " + amritStaticT("Try again")}</button>
        </div>
      </main>
    );
  }

  const summaryItems = [
    {
      title: "Customers",
      value: group.customerCount ?? groupCustomers.length,
      icon: Users,
      tone: "text-indigo-700 bg-indigo-50 ring-indigo-100",
    },
    {
      title: "Balance Jar",
      value: group.balanceJar ?? 0,
      icon: Package,
      tone: "text-sky-700 bg-sky-50 ring-sky-100",
    },
    {
      title: "Total Due",
      value: currency(group.totalDue),
      icon: Wallet,
      tone: "text-rose-700 bg-rose-50 ring-rose-100",
    },
  ];

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3 pb-24 pt-3 font-sans text-[#20223A] sm:px-5 sm:pb-12 sm:pt-4 lg:px-7">
      <div className="mx-auto w-full max-w-[1300px] space-y-3.5 sm:space-y-4">
        {/* MERGED EXECUTIVE GROUP STRIP + SUMMARY */}
        <section className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white px-3.5 py-3 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:px-5 sm:py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
            <div className="flex min-w-0 items-center gap-3 lg:flex-1">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700 sm:size-11">
                <UsersRound size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-extrabold leading-5 text-[#20223A] sm:text-lg">
                  {group.name}
                </h1>
                <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                  {groupCustomers.length} assigned{" "}
                  {groupCustomers.length === 1 ? amritStaticT("customer") : amritStaticT("customers")}
                  {group.area ? ` · ${group.area}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setShowEditForm(true);
                  }}
                  aria-label={amritStaticT("Edit group")}
                  title={amritStaticT("Edit group")}
                  className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 active:scale-95"
                >
                  <Pencil size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setShowAddCustomerModal(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700 active:scale-95 sm:px-3.5"
                >
                  <Plus size={15} />
                  <span>Add Member</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-[#F1EFEA] pt-3 lg:w-[min(56%,560px)] lg:shrink-0 lg:gap-2.5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              {summaryItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex min-w-0 items-center gap-2 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-2"
                  >
                    <div
                      className={`flex size-7 shrink-0 items-center justify-center rounded-lg ring-1 ${item.tone}`}
                    >
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-500 sm:text-[10px]">
                        {amritStaticT(item.title)}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-extrabold text-[#20223A] tabular-nums sm:text-sm">
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ALERTS */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-rose-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label={amritStaticT("Dismiss error")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label={amritStaticT("Dismiss message")}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* GROUP CUSTOMERS DIRECTORY */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          {/* Toolbar Header */}
          <div className="flex flex-col gap-3 border-b border-[#F1EFEA] px-3.5 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Group Customers")}</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">{amritStaticT("Showing") + " "}{filteredCustomers.length}{" " + amritStaticT("of") + " "}{groupCustomers.length}{" "}
                  members
                </p>
              </div>

              <div className="flex items-center gap-1.5 lg:hidden">
                {filteredCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={exportCsv}
                    aria-label={amritStaticT("Export CSV")}
                    className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <ArrowDownToLine size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadGroup()}
                  disabled={loading}
                  aria-label={amritStaticT("Refresh group")}
                  className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>

            {/* Filter Pills + Search + Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label={amritStaticT("Filter group members")}
                className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {[
                  { key: "all", label: "All" },
                  { key: "due", label: "With Due" },
                  { key: "advance", label: "Advance" },
                  { key: "clear", label: "Clear" },
                ].map((tab) => {
                  const active = memberFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMemberFilter(tab.key)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                        active
                          ? "bg-[#20223A] text-white shadow-2xs"
                          : "text-slate-600 hover:text-[#20223A]"
                      }`}
                    >
                      {amritStaticT(tab.label)}
                    </button>
                  );
                })}
              </div>

              <div className="relative min-w-0 flex-1 sm:w-52">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(event) => setMemberSearch(event.target.value)}
                  placeholder={amritStaticT("Search member...")}
                  aria-label={amritStaticT("Search group members")}
                  className="h-9 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-8 pr-7 text-xs text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
                {memberSearch && (
                  <button
                    type="button"
                    onClick={() => setMemberSearch("")}
                    aria-label={amritStaticT("Clear search")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:text-[#20223A]"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="hidden items-center gap-1.5 lg:flex">
                {filteredCustomers.length > 0 && (
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <ArrowDownToLine size={14} />
                    <span>{amritStaticT("Export CSV")}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void loadGroup()}
                  disabled={loading}
                  aria-label={amritStaticT("Refresh group")}
                  title={amritStaticT("Refresh")}
                  className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={loading ? "animate-spin" : ""}
                  />
                </button>
              </div>
            </div>
          </div>

          {groupCustomers.length === 0 ? (
            <div className="px-4 py-12 text-center sm:py-16">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Users size={24} />
              </span>
              <p className="mt-3 text-sm font-extrabold text-[#20223A]">
                No customers assigned
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Click Add Member above to assign customers to this group.
              </p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm font-extrabold text-[#20223A]">
                No matching members found
              </p>
              <button
                type="button"
                onClick={() => {
                  setMemberSearch("");
                  setMemberFilter("all");
                }}
                className="mt-2.5 text-xs font-bold text-indigo-600 underline"
              >{amritStaticT("Reset member filters")}</button>
            </div>
          ) : (
            <>
              {/* Mobile customer cards — swipe left to reveal Remove */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:hidden">
                {filteredCustomers.map((customer) => (
                  <CustomerMobileCard
                    key={customer.id}
                    customer={customer}
                    saving={saving}
                    onRequestRemove={(target) => setRemoveTarget(target)}
                  />
                ))}
              </div>)}</ResponsiveOnly>

              {/* Desktop table */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">{amritStaticT("Customer")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Phone")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Balance Jar")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Due")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Advance")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {filteredCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="group transition-colors hover:bg-[#FAF9F5]"
                      >
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/customers/${customer.id}`}
                            className="flex items-center gap-3"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                              <UserRound size={17} />
                            </span>
                            <div>
                              <p className="text-[13px] font-extrabold text-[#20223A] group-hover:text-indigo-700">
                                {customer.name}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {customer.area || "Area not specified"}
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                          {customer.phone || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-extrabold text-indigo-700 tabular-nums">
                          {customer.jarBalance ?? 0}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-extrabold text-rose-600 tabular-nums">
                          {currency(customer.due)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs font-extrabold text-emerald-700 tabular-nums">
                          {currency(customer.advance)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/customers/${customer.id}`}
                              title="Open customer profile"
                              className="rounded-xl p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <ChevronRight size={16} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setRemoveTarget(customer)}
                              disabled={saving}
                              title={amritStaticT("Remove customer from group")}
                              aria-label={`Remove ${customer.name} from group`}
                              className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Trash2 size={16} />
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
      </div>

      {/* REMOVE CUSTOMER CONFIRMATION MODAL */}
      {removeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#20223A]/60 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setRemoveTarget(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-2xl"
          >
            <div className="flex items-start gap-3 border-b border-[#F1EFEA] bg-[#FAF9F5] p-4 sm:p-5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <ShieldAlert size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-[#20223A]">{amritStaticT("Remove") + " "}{removeTarget.name}?
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  This customer will be unassigned from{" "}
                  <strong className="text-[#20223A]">{group.name}</strong>.
                  Their deliveries, invoices, and payment history remain intact.
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 bg-white p-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setRemoveTarget(null)}
                className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-100 disabled:opacity-50"
              >{amritStaticT("Cancel")}</button>
              <button
                type="button"
                disabled={saving}
                onClick={confirmRemoveCustomer}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Trash2 size={15} />
                )}
                <span>{saving ? amritStaticT("Removing...") : amritStaticT("Remove")}</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {showAddCustomerModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowAddCustomerModal(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg overflow-hidden rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:rounded-[24px]"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-5">
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">{amritStaticT("Add Customer to Group")}</h2>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Only unassigned customers are listed below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustomerModal(false)}
                disabled={saving}
                aria-label={amritStaticT("Close add customer popup")}
                className="flex size-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/20 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3.5 p-4 sm:p-5">
              <select
                value={selectedCustomer}
                onChange={(event) => setSelectedCustomer(event.target.value)}
                disabled={saving}
                className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
              >
                <option value="">Select customer...</option>
                {availableCustomers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.area ? ` — ${customer.area}` : ""}
                  </option>
                ))}
              </select>

              {availableCustomers.length === 0 && (
                <p className="text-xs text-slate-500">
                  No unassigned customers available.
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  disabled={saving}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 text-xs font-bold text-[#20223A] transition hover:bg-slate-100 disabled:opacity-50"
                >{amritStaticT("Cancel")}</button>
                <button
                  type="submit"
                  disabled={saving || !selectedCustomer}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Plus size={15} />
                  )}
                  <span>{amritStaticT("Add Customer")}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* EDIT GROUP MODAL */}
      {showEditForm && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#20223A]/60 p-3 backdrop-blur-xs sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !editSaving)
              setShowEditForm(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            className="my-3 w-full max-w-xl overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:my-6"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-5">
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">{amritStaticT("Edit Group")}</h2>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Update group name or area details
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditForm(false)}
                disabled={editSaving}
                aria-label={amritStaticT("Close edit form")}
                className="flex size-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <GroupForm
                initialData={group}
                onSubmit={handleUpdateGroup}
                onCancel={() => setShowEditForm(false)}
                saving={editSaving}
              />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

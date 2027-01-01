import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Eye,
  LoaderCircle,
  AlertCircle,
  UsersRound,
  Search,
  X,
  ArrowDownToLine,
  ArrowUpDown,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

import useGroups from "../hooks/useGroups";
import GroupForm from "../components/GroupForm";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatMetric = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const FILTERS = [
  { id: "all", label: "All Groups" },
  { id: "due", label: "With Due" },
  { id: "advance", label: "Advance" },
  { id: "no-due", label: "No Due" },
  { id: "empty", label: "Empty" },
];

export default function GroupsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const {
    groups = [],
    loading,
    saving,
    error,
    success,
    setError,
    setSuccess,
    createGroup,
    updateGroup,
    deleteGroup,
  } = useGroups();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("due-desc");
  const [showForm, setShowForm] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [swipedGroupId, setSwipedGroupId] = useState(null);
  const touchStartRef = useRef(null);

  const filterCounts = useMemo(() => {
    return groups.reduce(
      (acc, group) => {
        const due = Number(group.totalDue || 0);
        const adv = Number(group.advance || 0);
        const cust = Number(group.customerCount || 0);

        acc.all += 1;
        if (due > 0) acc.due += 1;
        if (adv < 0 || adv > 0) acc.advance += 1;
        if (due === 0) acc["no-due"] += 1;
        if (cust === 0) acc.empty += 1;
        return acc;
      },
      { all: 0, due: 0, advance: 0, "no-due": 0, empty: 0 }
    );
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLowerCase();

    return groups
      .filter((group) => {
        const name = String(group.name || "").toLowerCase();
        const matchesSearch = !term || name.includes(term);

        let matchesFilter = true;
        if (filter === "due") {
          matchesFilter = Number(group.totalDue || 0) > 0;
        } else if (filter === "advance") {
          matchesFilter = Number(group.advance || 0) !== 0;
        } else if (filter === "no-due") {
          matchesFilter = Number(group.totalDue || 0) === 0;
        } else if (filter === "empty") {
          matchesFilter = Number(group.customerCount || 0) === 0;
        }

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (sortBy === "customers-desc") {
          return Number(b.customerCount || 0) - Number(a.customerCount || 0);
        }
        if (sortBy === "jars-desc") {
          return Number(b.balanceJar || 0) - Number(a.balanceJar || 0);
        }
        if (sortBy === "name-asc") {
          return String(a.name || "").localeCompare(String(b.name || ""));
        }
        return Number(b.totalDue || 0) - Number(a.totalDue || 0);
      });
  }, [groups, search, filter, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) || filter !== "all" || sortBy !== "due-desc";

  function openCreate() {
    setEditingGroup(null);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEdit(group) {
    setEditingGroup(group);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(values) {
    const result = editingGroup
      ? await updateGroup(editingGroup.id, values)
      : await createGroup(values);

    if (result) {
      setShowForm(false);
      setEditingGroup(null);
    }

    return result;
  }

  async function confirmDelete() {
    if (!deleteTarget?.id || saving) return;
    await deleteGroup(deleteTarget.id);
    setDeleteTarget(null);
  }

  function closeForm() {
    setShowForm(false);
    setEditingGroup(null);
  }

  function clearFilters() {
    setSearch("");
    setFilter("all");
    setSortBy("due-desc");
  }

  function exportCsv() {
    if (!filteredGroups.length) return;

    const headers = [
      "Group Name",
      "Customers",
      "Balance Jar",
      "Past Due",
      "Current Due",
      "Total Due",
      "Advance",
    ];

    const rows = filteredGroups.map((group) => [
      group.name || "",
      Number(group.customerCount || 0),
      Number(group.balanceJar || 0),
      Number(group.pastDue ?? group.past_due ?? 0),
      Number(group.currentDue ?? group.current_due ?? 0),
      Number(group.totalDue || 0),
      Number(group.advance || 0),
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
    link.download = "customer-groups.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.content;
    const previousRobots = robotsMeta?.content;

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = "Customer Groups | JalVyapar";
    description.name = "description";
    description.content =
      "Manage customer groups, delivery areas, customer assignments, jar balances, outstanding dues and advances in JalVyapar.";
    robots.name = "robots";
    robots.content = "noindex, nofollow";

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (descriptionMeta) description.content = previousDescription || "";
      else description.remove();
      if (robotsMeta) robots.content = previousRobots || "";
      else robots.remove();
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3 pb-24 pt-3.5 font-sans text-[#20223A] sm:px-5 sm:pb-24 sm:pt-5 lg:px-7">
      <div className="mx-auto w-full max-w-[1500px] space-y-4 sm:space-y-5">
        {/* FEEDBACK BANNERS */}
        {success && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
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

        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-rose-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="text-rose-600" />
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

        {/* CREATE / EDIT GROUP MODAL */}
        {showForm && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) closeForm();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[24px] border border-[#E6E4DD] bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-[24px]"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white sm:px-6 sm:py-4">
                <div>
                  <h2 className="text-sm font-extrabold text-white sm:text-base">
                    {editingGroup ? amritStaticT("Edit Customer Group") : amritStaticT("Create New Group")}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-slate-300 sm:text-xs">
                    {editingGroup
                      ? "Update route or group details."
                      : "Add a new customer group or delivery area."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  aria-label={amritStaticT("Close form")}
                  className="flex size-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 transition hover:bg-white/20 disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-4 sm:p-6">
                <GroupForm
                  initialData={editingGroup}
                  onSubmit={handleSubmit}
                  onCancel={closeForm}
                  saving={saving}
                />
              </div>
            </section>
          </div>
        )}

        {/* DELETE CONFIRMATION MODAL */}
        {deleteTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#20223A]/60 p-4 backdrop-blur-xs"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                setDeleteTarget(null);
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
                  <h3 className="text-base font-extrabold text-[#20223A]">
                    Delete "{deleteTarget.name}"?
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Customers in this group will become unassigned. Their
                    delivery and payment records will remain safe.
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 bg-white p-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDeleteTarget(null)}
                  className="h-10 flex-1 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-xs sm:text-sm font-bold text-[#20223A] hover:bg-slate-100 disabled:opacity-50"
                >{amritStaticT("Cancel")}</button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmDelete}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  <span>{saving ? amritStaticT("Deleting...") : amritStaticT("Delete Group")}</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* SEARCH, FILTER PILLS & SORT TOOLBAR */}
        <section data-aj-mobile-toolbar className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Pill Filter Tabs */}
            <div
              role="group"
              aria-label={amritStaticT("Filter customer groups")}
              className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {FILTERS.map((item) => {
                const selected = filter === item.id;
                const count = filterCounts[item.id] ?? 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    aria-pressed={selected}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                      selected
                        ? "bg-[#20223A] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#20223A]"
                    }`}
                  >
                    <span>{amritStaticT(item.label)}</span>
                    <span
                      className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                        selected
                          ? "bg-white/20 text-white"
                          : "border border-[#ECEAE2] bg-white text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1 sm:w-56">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search group name...")}
                  aria-label={amritStaticT("Search groups")}
                  className="h-10 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-9 pr-8 text-xs sm:text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label={amritStaticT("Clear search")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="relative sm:w-44">
                <ArrowUpDown
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  aria-label={amritStaticT("Sort groups")}
                  className="h-10 w-full appearance-none rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] pl-8 pr-3 text-xs font-bold text-[#20223A] outline-none focus:border-indigo-500 focus:bg-white"
                >
                  <option value="due-desc">Highest Due</option>
                  <option value="customers-desc">Most Customers</option>
                  <option value="jars-desc">Most Balance Jars</option>
                  <option value="name-asc">Group Name (A–Z)</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50"
                >{amritStaticT("Reset")}</button>
              )}
            </div>
          </div>
        </section>

        {/* GROUPS REGISTER */}
        <section className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#20223A]">{amritStaticT("Group Directory")}</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Click any group to manage assigned customers & route ledger
              </p>
            </div>
            <div className="flex items-center gap-2">
              {filteredGroups.length > 0 && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <ArrowDownToLine size={13} aria-hidden="true" />
                  <span>{amritStaticT("Export CSV")}</span>
                </button>
              )}

              <span className="rounded-full border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                {filteredGroups.length}{" " + amritStaticT("of") + " "}{groups.length}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center px-5 py-14 text-center sm:py-16">
              <LoaderCircle size={26} className="animate-spin text-indigo-600" />
              <p className="mt-3 text-sm font-extrabold text-[#20223A]">{amritStaticT("Loading groups...")}</p>
              <p className="mt-1 text-xs text-slate-500">{amritStaticT("Fetching customer groups & balances.")}</p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="px-5 py-12 text-center sm:py-16">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <UsersRound size={24} />
              </span>
              <h3 className="mt-3 text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("No groups found")}</h3>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500 sm:text-sm">
                {hasActiveFilters
                  ? "Try another search or clear the active filters."
                  : "Create your first group to organise customers by route or area."}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 inline-flex h-10 items-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
                >{amritStaticT("Clear filters")}</button>
              ) : (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
                >
                  <Plus size={15} />
                  <span>Create Group</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile swipeable executive cards */}
              <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-2.5 sm:hidden">
                {filteredGroups.map((group) => {
                  const pastDue = Number(group.pastDue ?? group.past_due ?? 0);
                  const currentDue = Number(
                    group.currentDue ?? group.current_due ?? 0
                  );

                  return (
                    <div
                      key={group.id}
                      className="relative overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs"
                    >
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => {
                          setSwipedGroupId(null);
                          setDeleteTarget(group);
                        }}
                        aria-label={`Delete ${group.name}`}
                        className="absolute inset-y-0 right-0 flex w-[76px] flex-col items-center justify-center gap-1 bg-rose-600 text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                      >
                        <Trash2 size={18} />
                        <span className="text-[11px] font-bold">{amritStaticT("Delete")}</span>
                      </button>

                      <article
                        className={`relative bg-white p-3 transition-transform duration-200 ease-out ${
                          swipedGroupId === group.id
                            ? "-translate-x-[76px]"
                            : "translate-x-0"
                        }`}
                        style={{ touchAction: "pan-y" }}
                        onTouchStart={(event) => {
                          const touch = event.touches[0];
                          touchStartRef.current = {
                            x: touch.clientX,
                            y: touch.clientY,
                          };
                        }}
                        onTouchEnd={(event) => {
                          if (!touchStartRef.current) return;
                          const touch = event.changedTouches[0];
                          const deltaX =
                            touch.clientX - touchStartRef.current.x;
                          const deltaY =
                            touch.clientY - touchStartRef.current.y;

                          if (
                            Math.abs(deltaX) > 45 &&
                            Math.abs(deltaX) > Math.abs(deltaY) * 1.2
                          ) {
                            setSwipedGroupId(deltaX < 0 ? group.id : null);
                          }
                          touchStartRef.current = null;
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/groups/${group.id}`)}
                            aria-label={`View ${group.name}`}
                            className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700"
                          >
                            <UsersRound size={22} strokeWidth={2.1} />
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate(`/groups/${group.id}`)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block truncate text-sm font-extrabold text-[#20223A]">
                              {group.name}
                            </span>
                            <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                              Total Due:{" "}
                              <strong className="font-bold text-rose-600 tabular-nums">
                                {formatCurrency(group.totalDue)}
                              </strong>
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(group)}
                              aria-label={`Edit ${group.name}`}
                              className="flex size-8 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <Pencil size={13} />
                            </button>

                            <div className="flex min-w-[54px] flex-col items-center justify-center rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-1">
                              <span className="text-xs font-extrabold text-[#20223A] tabular-nums">
                                {Number(group.customerCount) || 0}
                              </span>
                              <span className="text-[9px] font-semibold text-slate-400">
                                Members
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 grid grid-cols-4 divide-x divide-[#ECEAE2] rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] py-2 text-center">
                          <div className="min-w-0 px-1">
                            <p className="truncate text-xs font-extrabold text-indigo-700 tabular-nums">
                              {Number(group.balanceJar) || 0}
                            </p>
                            <p className="mt-0.5 text-[9px] font-semibold text-slate-500">{amritStaticT("Balance Jar")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p className="truncate text-xs font-extrabold text-rose-600 tabular-nums">
                              {formatMetric(pastDue)}
                            </p>
                            <p className="mt-0.5 text-[9px] font-semibold text-slate-500">{amritStaticT("Past Due")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p className="truncate text-xs font-extrabold text-amber-700 tabular-nums">
                              {formatMetric(currentDue)}
                            </p>
                            <p className="mt-0.5 text-[9px] font-semibold text-slate-500">{amritStaticT("Current Due")}</p>
                          </div>
                          <div className="min-w-0 px-1">
                            <p className="truncate text-xs font-extrabold text-emerald-700 tabular-nums">
                              {formatMetric(group.advance)}
                            </p>
                            <p className="mt-0.5 text-[9px] font-semibold text-slate-500">{amritStaticT("Advance")}</p>
                          </div>
                        </div>
                      </article>
                    </div>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* Desktop data table */}
              <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">{amritStaticT("Group")}</th>
                      <th className="px-4 py-3.5 text-center">{amritStaticT("Balance Jar")}</th>
                      <th className="px-4 py-3.5 text-center">{amritStaticT("Customers")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Past Due")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Current Due")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Total Due")}</th>
                      <th className="px-4 py-3.5 text-right">{amritStaticT("Advance")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFEA]">
                    {filteredGroups.map((group) => {
                      const pastDue = Number(
                        group.pastDue ?? group.past_due ?? 0
                      );
                      const currentDue = Number(
                        group.currentDue ?? group.current_due ?? 0
                      );

                      return (
                        <tr
                          key={group.id}
                          className="group transition-colors hover:bg-[#FAF9F5]"
                        >
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/groups/${group.id}`)}
                              className="flex items-center gap-3 text-left"
                            >
                              <span className="flex size-10 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                                <Users size={18} />
                              </span>
                              <span className="text-[13px] font-extrabold text-[#20223A] group-hover:text-indigo-700">
                                {group.name}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-center text-xs font-extrabold text-indigo-700 tabular-nums">
                            {group.balanceJar || 0}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <span className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-xs font-extrabold text-[#20223A] tabular-nums">
                              {group.customerCount || 0}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-600 tabular-nums">
                            {pastDue > 0 ? formatCurrency(pastDue) : "—"}
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-semibold text-slate-600 tabular-nums">
                            {currentDue > 0 ? formatCurrency(currentDue) : "—"}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span className="inline-flex rounded-full border border-rose-200/80 bg-rose-50 px-2.5 py-0.5 text-xs font-extrabold text-rose-700 tabular-nums">
                              {formatCurrency(group.totalDue)}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right text-xs font-extrabold text-emerald-700 tabular-nums">
                            {formatCurrency(group.advance)}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                title={amritStaticT("View group")}
                                aria-label={`View ${group.name}`}
                                onClick={() => navigate(`/groups/${group.id}`)}
                                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-[#20223A]"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                type="button"
                                title={amritStaticT("Edit group")}
                                aria-label={`Edit ${group.name}`}
                                onClick={() => openEdit(group)}
                                className="rounded-xl p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                type="button"
                                title={amritStaticT("Delete group")}
                                aria-label={`Delete ${group.name}`}
                                disabled={saving}
                                onClick={() => setDeleteTarget(group)}
                                className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          )}

          <div className="border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-3 text-[11px] leading-4 text-slate-500 sm:px-5">
            Total outstanding is calculated from opening balance, deliveries,
            and payments. Past Due / Current Due reflect active billing-period
            balances.
          </div>
        </section>
      </div>

      {!showForm && (
        <button
          type="button"
          onClick={openCreate}
          aria-label={amritStaticT("Create group")}
          className="fixed bottom-5 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-[#20223A] px-5 text-sm font-extrabold text-white shadow-lg shadow-[#20223A]/25 transition hover:bg-indigo-600 active:scale-95 sm:bottom-7 sm:right-7"
        >
          <Plus size={18} />
          <span>Create Group</span>
        </button>
      )}
    </main>
  );
}

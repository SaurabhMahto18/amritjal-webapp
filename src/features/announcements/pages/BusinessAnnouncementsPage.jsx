import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ChevronRight,
  Clock3,
  Info,
  Megaphone,
  RefreshCw,
  Search,
  X,
  Wrench,
  CreditCard,
  CalendarDays,
  Inbox,
  RotateCcw,
} from "lucide-react";

import {
  getActiveBusinessId,
  getBusinessAnnouncements,
  markBusinessAnnouncementRead,
} from "../services/businessAnnouncementService";

// ========================================
// SEO CONFIGURATION
// ========================================

function useAnnouncementSEO() {
  useEffect(() => {
    const previousTitle = document.title;
    const description =
      "View important platform announcements, billing updates, maintenance notices and business updates from JalVyapar.";

    document.title = "Announcements | JalVyapar";

    const updateMeta = (name, content) => {
      let element = document.querySelector(`meta[name="${name}"]`);
      const existed = Boolean(element);
      const previousContent = element?.getAttribute("content");

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);

      return () => {
        if (!existed) {
          element.remove();
        } else {
          element.setAttribute("content", previousContent ?? "");
        }
      };
    };

    const restoreDescription = updateMeta("description", description);
    const restoreRobots = updateMeta("robots", "noindex, nofollow");

    return () => {
      document.title = previousTitle;
      restoreDescription();
      restoreRobots();
    };
  }, []);
}

// ========================================
// CONFIG & HELPERS
// ========================================

const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
];

const TYPE_CONFIG = {
  general: {
    label: "General",
    icon: Info,
    classes: "bg-slate-100 text-slate-700 border-slate-200/70",
  },
  important: {
    label: "Important",
    icon: AlertCircle,
    classes: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    classes: "bg-rose-50 text-rose-700 border-rose-200/80",
  },
  billing: {
    label: "Billing",
    icon: CreditCard,
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  },
};

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getAnnouncementImage(item) {
  return (
    item?.image_url ||
    item?.imageUrl ||
    item?.banner_url ||
    item?.bannerUrl ||
    ""
  );
}

// ========================================
// SUB-COMPONENTS
// ========================================

function AnnouncementTypeBadge({ type }) {
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.general;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:text-[11px] ${config.classes}`}
    >
      <Icon size={11} />
      <span>{config.label}</span>
    </span>
  );
}

function AnnouncementRow({ announcement, onOpen }) {
  const unread = !announcement.is_read;
  const bannerUrl = getAnnouncementImage(announcement);

  return (
    <button
      type="button"
      onClick={() => onOpen(announcement)}
      aria-label={`Open announcement: ${announcement.title}`}
      className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] border text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
        unread
          ? "border-indigo-300/90 bg-white shadow-[0_10px_28px_rgba(79,70,229,0.10)]"
          : "border-slate-200/90 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.04)] hover:border-indigo-200"
      }`}
    >
      {/* Left Unread Accent Strip */}
      {unread && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 z-20 w-1 bg-gradient-to-b from-indigo-500 via-sky-400 to-emerald-400"
        />
      )}

      <div>
        {/* IMAGE WITH TITLE OVERLAY (FULL UNCROPPED VIEW) */}
        {bannerUrl ? (
          <div className="relative w-full overflow-hidden bg-[#121524]">
            <img
              src={bannerUrl}
              alt={announcement.title || "Announcement banner"}
              loading="lazy"
              className="mx-auto block h-auto max-h-[270px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
            />

            {/* Top Floating Pills */}
            <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <AnnouncementTypeBadge type={announcement.announcement_type} />
                {unread && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/95 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs backdrop-blur-xs">
                    <span className="size-1.5 animate-pulse rounded-full bg-amber-300" />
                    NEW
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#0F111A]/80 px-2.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur-xs">
                <Clock3 size={10} className="text-indigo-300" />
                {formatDate(announcement.publish_at).split(",")[0]}
              </span>
            </div>

            {/* Bottom Dark Gradient Overlay with Title Directly Over Image */}
            <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0D101B]/95 via-[#0D101B]/70 to-transparent px-4 pb-3 pt-10">
              <h2 className="line-clamp-2 text-[14.5px] font-extrabold leading-snug tracking-tight text-white drop-shadow-xs transition-colors group-hover:text-indigo-200 sm:text-[16px]">
                {announcement.title}
              </h2>
            </div>
          </div>
        ) : (
          /* Styled Dark Slate Title Header When No Image Is Uploaded */
          <div className="relative bg-gradient-to-br from-[#161822] via-[#1E2235] to-[#141724] p-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <AnnouncementTypeBadge type={announcement.announcement_type} />
                {unread && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    <span className="size-1.5 animate-pulse rounded-full bg-amber-300" />
                    NEW
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-300">
                <Clock3 size={10} className="text-indigo-300" />
                {formatDate(announcement.publish_at).split(",")[0]}
              </span>
            </div>

            <h2 className="mt-2.5 line-clamp-2 text-[14.5px] font-extrabold leading-snug tracking-tight text-white transition-colors group-hover:text-indigo-200 sm:text-[16px]">
              {announcement.title}
            </h2>
          </div>
        )}

        {/* Short Message Excerpt */}
        <div className="px-4 py-3">
          <p className="line-clamp-2 whitespace-pre-line text-xs leading-relaxed text-slate-600">
            {announcement.message}
          </p>
        </div>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-[#FAF8F5]/70 px-4 py-2.5">
        <span className="text-[10.5px] font-semibold text-slate-400">
          {announcement.expires_at
            ? `Valid till ${formatDate(announcement.expires_at).split(",")[0]}`
            : formatDate(announcement.publish_at)}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
          <span>View popup</span>
          <ChevronRight
            size={13}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </button>
  );
}

function AnnouncementDetails({ announcement, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  useEffect(() => {
    if (!announcement) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [announcement, onClose]);

  if (!announcement) return null;

  const bannerUrl = getAnnouncementImage(announcement);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#161822]/65 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="announcement-title"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center bg-[#161822] pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Dark Slate Modal Header */}
        <header className="flex items-center justify-between gap-3 bg-[#161822] px-4 py-3 text-white sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300">
              <Megaphone size={16} />
            </span>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white sm:text-sm">{amritStaticT("Announcement Notice")}</h3>
              <p className="text-[10px] text-slate-400">
                JalVyapar Communication Centre
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close announcement")}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white"
          >
            <X size={16} />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            {bannerUrl && (
              <div className="relative w-full overflow-hidden border-b border-slate-100 bg-[#121524]">
                <img
                  src={bannerUrl}
                  alt={announcement.title || "Announcement banner"}
                  className="mx-auto block h-auto max-h-[380px] w-full object-contain"
                />
              </div>
            )}

            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AnnouncementTypeBadge type={announcement.announcement_type} />
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <CalendarDays size={12} />
                  {formatDate(announcement.publish_at)}
                </span>
              </div>

              <h2
                id="announcement-title"
                className="mt-3 text-base font-extrabold leading-snug text-slate-900 sm:text-lg"
              >
                {announcement.title}
              </h2>

              <div className="my-3.5 h-px bg-slate-100" />

              <div className="whitespace-pre-wrap break-words text-xs leading-6 text-slate-700 sm:text-sm">
                {announcement.message}
              </div>
            </div>
          </div>

          {announcement.expires_at && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
              <Clock3 size={14} className="shrink-0 text-amber-600" />
              <p>
                Valid until{" "}
                <strong>{formatDate(announcement.expires_at)}</strong>
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="flex justify-end border-t border-slate-200/80 bg-white px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-full rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 sm:w-auto"
          >{amritStaticT("Done")}</button>
        </footer>
      </section>
    </div>
  );
}

function EmptyState({ hasFilters, activeFilter, onClear }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  let title = "No announcements yet";
  let description = "New updates from the JalVyapar team will appear here.";

  if (hasFilters) {
    title = "No matching announcements";
    description = "Try adjusting your search or filter selection.";
  } else if (activeFilter === "unread") {
    title = "You're all caught up!";
    description = "You have read all available announcements.";
  } else if (activeFilter === "read") {
    title = "No read announcements";
    description = "Announcements you open will appear here.";
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center shadow-2xs">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
        <Inbox size={21} />
      </span>

      <h2 className="mt-3 text-xs font-bold text-slate-800 sm:text-sm">
        {title}
      </h2>

      <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-500">
        {description}
      </p>

      {(hasFilters || activeFilter !== "all") && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3.5 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
        >
          <X size={12} />
          <span>{amritStaticT("Clear filters")}</span>
        </button>
      )}
    </div>
  );
}

// ========================================
// MAIN BUSINESS ANNOUNCEMENT PAGE
// ========================================

export default function BusinessAnnouncementsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  useAnnouncementSEO();

  const [businessId, setBusinessId] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  const [activeFilter, setActiveFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [readError, setReadError] = useState("");

  const loadAnnouncements = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError("");
      const currentBusinessId = await getActiveBusinessId();
      setBusinessId(currentBusinessId);

      const result = await getBusinessAnnouncements(currentBusinessId);
      setAnnouncements(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Unable to load announcements:", err);
      setError(
        err?.message || "Unable to load announcements. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements(true);
  }, [loadAnnouncements]);

  const unreadCount = useMemo(
    () => announcements.filter((item) => !item.is_read).length,
    [announcements]
  );

  const readCount = announcements.length - unreadCount;

  const filteredAnnouncements = useMemo(() => {
    const query = search.trim().toLowerCase();

    return announcements.filter((item) => {
      if (activeFilter === "unread" && item.is_read) return false;
      if (activeFilter === "read" && !item.is_read) return false;
      if (
        typeFilter !== "all" &&
        (item.announcement_type || "general") !== typeFilter
      ) {
        return false;
      }

      if (!query) return true;

      return (
        String(item.title || "").toLowerCase().includes(query) ||
        String(item.message || "").toLowerCase().includes(query) ||
        String(item.announcement_type || "")
          .toLowerCase()
          .includes(query)
      );
    });
  }, [announcements, activeFilter, typeFilter, search]);

  const handleOpenAnnouncement = async (announcement) => {
    setReadError("");
    setSelectedAnnouncement(announcement);

    if (announcement.is_read || !businessId) return;

    try {
      await markBusinessAnnouncementRead(announcement.id, businessId);
      const readAt = new Date().toISOString();

      setAnnouncements((previous) =>
        previous.map((item) =>
          item.id === announcement.id
            ? { ...item, is_read: true, read_at: readAt }
            : item
        )
      );

      setSelectedAnnouncement((previous) =>
        previous?.id === announcement.id
          ? { ...previous, is_read: true, read_at: readAt }
          : previous
      );

      window.dispatchEvent(new Event("amrit-jal-announcements-updated"));
    } catch (err) {
      console.error("Unable to mark announcement as read:", err);
      setReadError(err?.message || "Unable to update read status.");
    }
  };

  const closeDetails = useCallback(() => {
    setSelectedAnnouncement(null);
    setReadError("");
  }, []);

  const hasFilters =
    search.trim() !== "" ||
    typeFilter !== "all" ||
    activeFilter !== "all";

  const clearAll = () => {
    setSearch("");
    setTypeFilter("all");
    setActiveFilter("all");
  };

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-6xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact 3-Card Summary Row */}
        <section data-aj-mobile-summary
          aria-label={amritStaticT("Announcement summary")}
          className="grid grid-cols-3 gap-2.5 sm:gap-3.5"
        >
          {/* Dark Slate Highlight Card: Unread */}
          <article className="flex items-start justify-between rounded-2xl bg-[#161822] p-3 text-white shadow-sm sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Unread
              </p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-amber-400 sm:text-2xl">
                {loading ? "—" : unreadCount}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                Needs attention
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300 sm:flex">
              <Bell size={15} />
            </span>
          </article>

          {/* Total Announcements */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Total")}</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900 sm:text-2xl">
                {loading ? "—" : announcements.length}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                All notices
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:flex">
              <Megaphone size={15} />
            </span>
          </article>

          {/* Read Announcements */}
          <article className="flex items-start justify-between rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Read")}</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-600 sm:text-2xl">
                {loading ? "—" : readCount}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
                Viewed notices
              </p>
            </div>
            <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 sm:flex">
              <CheckCheck size={15} />
            </span>
          </article>
        </section>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle size={15} className="shrink-0 text-rose-600" />
              <span className="truncate">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadAnnouncements(true)}
              className="shrink-0 font-bold text-rose-700 underline"
            >{amritStaticT("Retry")}</button>
          </div>
        )}

        {/* Filter Bar */}
        <section data-aj-mobile-toolbar
          aria-label={amritStaticT("Filter announcements")}
          className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-3.5"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            {/* Read Status Pills */}
            <div className="flex shrink-0 items-center gap-1">
              {FILTERS.map((filter) => {
                const count =
                  filter.id === "all"
                    ? announcements.length
                    : filter.id === "unread"
                      ? unreadCount
                      : readCount;
                const active = activeFilter === filter.id;

                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setActiveFilter(filter.id)}
                    aria-pressed={active}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{amritStaticT(filter.label)}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#faf8f5] text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Type Dropdown + Search Input */}
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label={amritStaticT("Filter by announcement type")}
                className="h-9 w-28 shrink-0 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:w-36"
              >
                <option value="all">All Types</option>
                {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>

              <div className="relative min-w-0 flex-1">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search notices...")}
                  aria-label={amritStaticT("Search announcements")}
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-8 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label={amritStaticT("Clear search")}
                    className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAll}
                  title={amritStaticT("Reset filters")}
                  aria-label={amritStaticT("Reset filters")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <RotateCcw size={13} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 2-Column Announcement Grid */}
        <section aria-label={amritStaticT("Announcement list")} className="space-y-2.5">
          {loading ? (
            <div
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-12 text-center shadow-2xs"
              aria-live="polite"
            >
              <RefreshCw size={20} className="animate-spin text-indigo-600" />
              <p className="text-xs font-semibold text-slate-600">{amritStaticT("Loading announcements...")}</p>
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <EmptyState
              hasFilters={search.trim() !== "" || typeFilter !== "all"}
              activeFilter={activeFilter}
              onClear={clearAll}
            />
          ) : (
            <>
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Latest Notices")}</h2>
                <span className="text-[11px] font-medium text-slate-400">
                  {filteredAnnouncements.length}{" "}
                  {filteredAnnouncements.length === 1 ? "result" : "results"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredAnnouncements.map((announcement) => (
                  <AnnouncementRow
                    key={announcement.id}
                    announcement={announcement}
                    onOpen={handleOpenAnnouncement}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modal / Bottom Sheet Details */}
      <AnnouncementDetails
        announcement={selectedAnnouncement}
        onClose={closeDetails}
      />

      {/* Read Status Error Toast */}
      {readError && selectedAnnouncement && (
        <div
          role="alert"
          className="fixed bottom-4 left-3 right-3 z-[110] flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-xs font-medium text-rose-700 shadow-xl sm:left-auto sm:right-5 sm:max-w-sm"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle size={15} className="shrink-0 text-rose-600" />
            <span className="truncate">{readError}</span>
          </div>
          <button
            type="button"
            onClick={() => setReadError("")}
            aria-label={amritStaticT("Dismiss")}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  );
}

import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Mail,
  CheckCircle2,
  XCircle,
  X,
  LockKeyhole,
  Wallet,
  Headset,
  Settings2,
  AlertCircle,
  RefreshCw,
  Edit3,
  Power,
  Check,
  Copy,
} from "lucide-react";

import {
  getAdminUsers,
  invitePlatformAdmin,
  updatePlatformAdminRole,
  updatePlatformAdminStatus,
} from "../services/adminUserService";

const ROLES = {
  super_admin: {
    label: "Super Admin",
    description: "Complete platform access & security controls",
    icon: ShieldCheck,
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    dot: "bg-indigo-500",
  },
  finance_admin: {
    label: "Finance Admin",
    description: "Revenue, payouts & payment verification",
    icon: Wallet,
    badge: "bg-sky-50 text-sky-700 ring-sky-200/80",
    dot: "bg-sky-500",
  },
  support_admin: {
    label: "Support Admin",
    description: "Business onboarding & support tickets",
    icon: Headset,
    badge: "bg-amber-50 text-amber-700 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  operations_admin: {
    label: "Operations Admin",
    description: "Subscriptions, limits & renewal workflows",
    icon: Settings2,
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
};

const ROLE_OPTIONS = Object.entries(ROLES).map(([value, role]) => ({
  value,
  label: role.label,
}));

const PERMISSION_LABELS = {
  "dashboard.view": "View dashboard",
  "businesses.view": "View businesses",
  "businesses.manage": "Manage businesses",
  "subscriptions.view": "View subscriptions",
  "subscriptions.manage": "Manage subscriptions",
  "plans.view": "View plans",
  "plans.manage": "Manage plans",
  "revenue.view": "View revenue",
  "payments.manage": "Manage payments",
  "renewals.view": "View renewals",
  "renewals.manage": "Manage renewals",
  "support.view": "View support tickets",
  "support.manage": "Manage support tickets",
  "activity_logs.view": "View activity logs",
  "admin_users.view": "View platform admins",
  "admin_users.manage": "Manage platform admins",
  "settings.manage": "Manage settings",
};

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function getInitials(email = "") {
  return (
    email
      .split("@")[0]
      .split(/[._-]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "HQ"
  );
}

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

function RoleBadge({ role }) {
  const config = ROLES[role] || ROLES.operations_admin;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${config.badge}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  );
}

function StatusBadge({ isActive }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return isActive ? (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{amritStaticT("Active")}</span>
  ) : (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />{amritStaticT("Inactive")}</span>
  );
}

// Bottom-Sheet Modal on mobile + Obsidian Header on desktop
function Modal({ tag = "HQ Console", title, description, onClose, children, size = "max-w-lg" }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`hq-sheet-up max-h-[92dvh] w-full ${size} flex flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl`}
      >
        <div className="shrink-0 bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                {tag}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-xs text-slate-400">{description}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/15 hover:text-white"
              aria-label={amritStaticT("Close modal")}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

// KPI Card: 1st card Obsidian hero, next 3 crisp white with contrast accents
function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "emerald",
  heroDark = false,
  active = false,
  onClick,
  delay = 0,
}) {
  const animatedVal = useAnimatedNumber(value);

  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/80",
    rose: "bg-rose-50 text-rose-600 ring-rose-200/80",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/80",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/80",
  };

  if (heroDark) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ animationDelay: `${delay}ms` }}
        aria-pressed={active}
        className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-[#090D16] p-4 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
          active
            ? "border-emerald-400 ring-2 ring-emerald-500/35"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/25 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
              {animatedVal.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 truncate text-[11px] text-emerald-400/90">
              {subtitle}
            </p>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 transition-transform group-hover:scale-105">
            <Icon size={17} />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      aria-pressed={active}
      className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
        active
          ? "border-emerald-500 ring-2 ring-emerald-500/25 shadow-sm"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {animatedVal.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 truncate text-[11px] text-slate-400">{subtitle}</p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            tones[tone] || tones.emerald
          }`}
        >
          <Icon size={17} />
        </span>
      </div>
    </button>
  );
}

export default function AdminUsers() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [admins, setAdmins] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("admins");

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("support_admin");

  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // SEO Protection: Prevent search engine indexing of internal admin routes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Admin Users & Permissions | JalVyapar HQ";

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

  // Load platform admins (supports silent background auto-sync)
  const loadAdmins = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setSyncing(true);
    } else {
      setLoading(true);
      setError("");
    }

    try {
      const result = await getAdminUsers();
      setAdmins(result.admins || []);
      setPermissions(result.permissions || []);
      setCurrentUserId(result.currentUserId || null);
    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load platform admins.");
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  // Initial fetch + 60s silent background auto-sync (replaces top refresh button)
  useEffect(() => {
    loadAdmins();
    const interval = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        !showInvite &&
        !selectedAdmin
      ) {
        loadAdmins({ silent: true });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [loadAdmins, showInvite, selectedAdmin]);

  // Escape key & scroll lock for active modals
  useEffect(() => {
    if (!showInvite && !selectedAdmin) return;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !saving) {
        setShowInvite(false);
        setSelectedAdmin(null);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [showInvite, selectedAdmin, saving]);

  const filteredAdmins = useMemo(() => {
    const query = search.trim().toLowerCase();

    return admins.filter((admin) => {
      const matchesSearch =
        !query ||
        admin.email?.toLowerCase().includes(query) ||
        admin.user_id?.toLowerCase().includes(query);

      const matchesRole = roleFilter === "all" || admin.role === roleFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && admin.is_active) ||
        (statusFilter === "inactive" && !admin.is_active);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [admins, search, roleFilter, statusFilter]);

  const stats = useMemo(
    () => ({
      total: admins.length,
      active: admins.filter((admin) => admin.is_active).length,
      inactive: admins.filter((admin) => !admin.is_active).length,
      superAdmins: admins.filter(
        (admin) => admin.role === "super_admin" && admin.is_active
      ).length,
    }),
    [admins]
  );

  async function handleInvite(event) {
    event.preventDefault();
    if (!inviteEmail.trim()) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await invitePlatformAdmin({
        email: inviteEmail,
        role: inviteRole,
      });

      setNotice(result.message || "Invitation sent successfully.");
      setShowInvite(false);
      setInviteEmail("");
      setInviteRole("support_admin");
      await loadAdmins({ silent: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(admin, role) {
    if (admin.role === role) return;

    if (
      admin.role === "super_admin" &&
      role !== "super_admin" &&
      !window.confirm("Are you sure you want to downgrade this Super Admin?")
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await updatePlatformAdminRole({
        userId: admin.user_id,
        role,
      });

      setNotice(result.message || "Role updated successfully.");
      setSelectedAdmin(null);
      await loadAdmins({ silent: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(admin) {
    const nextStatus = !admin.is_active;

    const message = nextStatus
      ? `Activate ${admin.email}?`
      : `Deactivate ${admin.email}? They will lose platform admin access.`;

    if (!window.confirm(message)) return;

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const result = await updatePlatformAdminStatus({
        userId: admin.user_id,
        isActive: nextStatus,
      });

      setNotice(result.message || "Admin status updated.");
      setSelectedAdmin(null);
      await loadAdmins({ silent: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const groupedPermissions = useMemo(() => {
    const groups = {};
    permissions.forEach((item) => {
      if (!groups[item.role]) groups[item.role] = [];
      groups[item.role].push(item.permission);
    });
    return groups;
  }, [permissions]);

  const hasActiveFilter =
    search.trim() !== "" || roleFilter !== "all" || statusFilter !== "all";

  return (
    <section
      aria-label={amritStaticT("Admin users and permissions")}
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

      {/* FEEDBACK BANNERS */}
      {error && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <AlertCircle size={17} className="shrink-0 text-rose-600" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label={amritStaticT("Dismiss error")}
            className="rounded-lg p-1 text-rose-700/70 hover:bg-rose-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 sm:text-sm"
        >
          <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label={amritStaticT("Dismiss message")}
            className="rounded-lg p-1 text-emerald-700/70 hover:bg-emerald-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* TOP 4 KPI ROW (1st Card Obsidian Hero + 3 Crisp White Cards) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          title={amritStaticT("Total Administrators")}
          value={stats.total}
          subtitle={amritStaticT("Registered HQ operators")}
          icon={Users}
          heroDark
          active={
            activeTab === "admins" &&
            roleFilter === "all" &&
            statusFilter === "all"
          }
          onClick={() => {
            setActiveTab("admins");
            setRoleFilter("all");
            setStatusFilter("all");
          }}
          delay={0}
        />

        <StatCard
          title={amritStaticT("Active Admins")}
          value={stats.active}
          subtitle={amritStaticT("Currently enabled accounts")}
          icon={CheckCircle2}
          tone="emerald"
          active={activeTab === "admins" && statusFilter === "active"}
          onClick={() => {
            setActiveTab("admins");
            setStatusFilter((prev) =>
              activeTab === "admins" && prev === "active" ? "all" : "active"
            );
          }}
          delay={45}
        />

        <StatCard
          title={amritStaticT("Inactive Admins")}
          value={stats.inactive}
          subtitle={amritStaticT("Access disabled")}
          icon={XCircle}
          tone="rose"
          active={activeTab === "admins" && statusFilter === "inactive"}
          onClick={() => {
            setActiveTab("admins");
            setStatusFilter((prev) =>
              activeTab === "admins" && prev === "inactive" ? "all" : "inactive"
            );
          }}
          delay={90}
        />

        <StatCard
          title={amritStaticT("Super Admins")}
          value={stats.superAdmins}
          subtitle={amritStaticT("Full-clearance operators")}
          icon={ShieldCheck}
          tone="indigo"
          active={activeTab === "admins" && roleFilter === "super_admin"}
          onClick={() => {
            setActiveTab("admins");
            setRoleFilter((prev) =>
              activeTab === "admins" && prev === "super_admin"
                ? "all"
                : "super_admin"
            );
          }}
          delay={135}
        />
      </div>

      {/* VIEW SWITCHER, FILTERS & INVITE BAR (No duplicate page header or refresh button) */}
      <div
        style={{ animationDelay: "160ms" }}
        className="hq-fade-up space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Clean 2-Tab Switcher */}
          <div
            role="tablist"
            aria-label={amritStaticT("Admin user views")}
            className="grid grid-cols-2 gap-1.5 sm:flex"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "admins"}
              onClick={() => setActiveTab("admins")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeTab === "admins"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <Users size={15} />
              <span>Admin Directory</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  activeTab === "admins"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-white text-slate-600"
                }`}
              >
                {admins.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "permissions"}
              onClick={() => setActiveTab("permissions")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeTab === "permissions"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <LockKeyhole size={15} />
              <span>Permission Matrix</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowInvite(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-[0.99] sm:text-sm"
          >
            <UserPlus size={15} />
            <span>Invite Admin</span>
          </button>
        </div>

        {/* Search & Dropdown Filters (Shown on Admin Directory tab) */}
        {activeTab === "admins" && (
          <>
            <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={amritStaticT("Search administrator email or UUID…")}
                  aria-label={amritStaticT("Search platform administrators")}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  aria-label={amritStaticT("Filter by role")}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
                >
                  <option value="all">All Roles</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label={amritStaticT("Filter by status")}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
                >
                  <option value="all">{amritStaticT("All Statuses")}</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <p>{amritStaticT("Showing")}{" "}
                <strong className="font-bold text-slate-900">
                  {filteredAdmins.length}
                </strong>{" "}
                matching administrator(s)
              </p>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("all");
                    setStatusFilter("all");
                  }}
                  className="font-bold text-emerald-700 transition hover:text-emerald-800"
                >{amritStaticT("Reset filters")}</button>
              )}
            </div>
          </>
        )}
      </div>

      {/* TAB 1: ADMIN DIRECTORY */}
      {activeTab === "admins" && (
        <section
          style={{ animationDelay: "200ms" }}
          className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
        >
          {/* Directory Header Bar */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Administrator Directory")}</h2>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                {filteredAdmins.length}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <RefreshCw
                size={12}
                className={syncing ? "animate-spin text-emerald-600" : ""}
              />
              <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
                <Users size={22} />
              </div>
              <h3 className="mt-3.5 text-sm font-bold text-slate-900">{amritStaticT("No administrators found")}</h3>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Adjust your search query or clear active role/status filters.
              </p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setRoleFilter("all");
                    setStatusFilter("all");
                  }}
                  className="mt-3.5 rounded-xl bg-[#090D16] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >{amritStaticT("Reset filters")}</button>
              )}
            </div>
          ) : (
            <>
              {/* MOBILE COMPACT ADMIN CARDS (< lg) */}
              <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
                {filteredAdmins.map((admin) => {
                  const isSelf = admin.user_id === currentUserId;

                  return (
                    <article key={admin.user_id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-extrabold text-emerald-400">
                            {getInitials(admin.email)}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-sm font-bold text-slate-900">
                                {admin.email}
                              </h3>
                              {isSelf && (
                                <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 ring-1 ring-emerald-200">{amritStaticT("You")}</span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                              {admin.user_id}
                            </p>
                          </div>
                        </div>

                        <StatusBadge isActive={admin.is_active} />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <RoleBadge role={admin.role} />
                        <span className="text-[11px] text-slate-400">{amritStaticT("Added") + " "}{formatDate(admin.created_at)}
                        </span>
                      </div>

                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedAdmin(admin)}
                          className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                        >
                          <Edit3 size={13} className="text-emerald-400" />{amritStaticT("Manage Access")}</button>
                      </div>
                    </article>
                  );
                })}
              </div>)}</ResponsiveOnly>

              {/* DESKTOP TABLE (lg+) */}
              <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5">{amritStaticT("Administrator")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Role")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                      <th className="px-4 py-3.5">{amritStaticT("Added On")}</th>
                      <th className="px-5 py-3.5 text-right">{amritStaticT("Action")}</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredAdmins.map((admin) => {
                      const isSelf = admin.user_id === currentUserId;

                      return (
                        <tr
                          key={admin.user_id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-extrabold text-emerald-400">
                                {getInitials(admin.email)}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate font-bold text-slate-900">
                                    {admin.email}
                                  </p>
                                  {isSelf && (
                                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700 ring-1 ring-emerald-200">{amritStaticT("You")}</span>
                                  )}
                                </div>
                                <p className="mt-0.5 max-w-[240px] truncate font-mono text-[11px] text-slate-400">
                                  {admin.user_id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <RoleBadge role={admin.role} />
                          </td>

                          <td className="px-4 py-3.5">
                            <StatusBadge isActive={admin.is_active} />
                          </td>

                          <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                            {formatDate(admin.created_at)}
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedAdmin(admin)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-slate-800"
                            >
                              <ShieldCheck
                                size={13}
                                className="text-emerald-400"
                              />{amritStaticT("Manage Access")}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>)}</ResponsiveOnly>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-400 sm:px-5">
            <span>{amritStaticT("Showing")}{" "}
              <strong className="font-semibold text-slate-700">
                {filteredAdmins.length}
              </strong>{" "}{amritStaticT("of") + " "}{admins.length} administrators
            </span>
            <span>Access is enforced via role-based permissions.</span>
          </div>
        </section>
      )}

      {/* TAB 2: PERMISSION MATRIX */}
      {activeTab === "permissions" && (
        <section
          style={{ animationDelay: "180ms" }}
          className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Role Permission Matrix")}</h2>
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-500">
              Read-Only
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="px-5 py-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Capability / Permission")}</th>
                  {Object.entries(ROLES).map(([role, config]) => (
                    <th key={role} className="px-4 py-3.5 text-center">
                      <RoleBadge role={role} />
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {Object.entries(PERMISSION_LABELS).map(([permission, label]) => (
                  <tr
                    key={permission}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3">
                      <p className="text-xs font-bold text-slate-900 sm:text-sm">
                        {label}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                        {permission}
                      </p>
                    </td>

                    {Object.keys(ROLES).map((role) => {
                      const granted =
                        role === "super_admin" ||
                        (groupedPermissions[role] || []).includes(permission);

                      return (
                        <td key={role} className="px-4 py-3 text-center">
                          {granted ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
                              <Check size={13} strokeWidth={2.5} />
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-300">
                              —
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
            Permission policies are enforced server-side across all HQ endpoints.
          </div>
        </section>
      )}

      {/* INVITE ADMIN MODAL */}
      {showInvite && (
        <Modal
          tag="Team Provisioning"
          title="Invite Platform Administrator"
          description="Send a secure invitation link to onboard a new HQ operator."
          onClose={() => !saving && setShowInvite(false)}
        >
          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{amritStaticT("Email Address") + " "}<span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  placeholder="operator@amritjal.in"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{amritStaticT("Assign Clearance Role")}</label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {Object.entries(ROLES).map(([roleKey, cfg]) => {
                  const Icon = cfg.icon;
                  const active = inviteRole === roleKey;

                  return (
                    <button
                      key={roleKey}
                      type="button"
                      onClick={() => setInviteRole(roleKey)}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-[#090D16] bg-[#090D16] text-white shadow-sm"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-white text-slate-600 ring-1 ring-slate-200"
                        }`}
                      >
                        <Icon size={14} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold">{cfg.label}</p>
                        <p
                          className={`mt-0.5 text-[10px] leading-snug ${
                            active ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {cfg.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900 sm:text-xs">
              The invited operator must accept their email invitation before
              signing into the HQ console.
            </div>

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                disabled={saving}
                className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
              >{amritStaticT("Cancel")}</button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-50 sm:text-sm"
              >
                <Mail size={15} />
                {saving ? amritStaticT("Sending Invite…") : amritStaticT("Send Invitation")}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MANAGE ADMIN ACCESS MODAL */}
      {selectedAdmin && (
        <Modal
          tag="Operator Controls"
          title="Manage Administrator"
          description="Update clearance role or toggle console access."
          onClose={() => !saving && setSelectedAdmin(null)}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-sm font-extrabold text-emerald-400">
                  {getInitials(selectedAdmin.email)}
                </div>
                <div className="min-w-0">
                  <p className="break-all text-xs font-bold text-slate-900 sm:text-sm">
                    {selectedAdmin.email}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{amritStaticT("Added") + " "}{formatDate(selectedAdmin.created_at)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(selectedAdmin.user_id);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 1500);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[10px] font-bold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
              >
                {copiedId ? (
                  <>
                    <Check size={12} className="text-emerald-600" />{amritStaticT("Copied")}</>
                ) : (
                  <>
                    <Copy size={12} />
                    UUID
                  </>
                )}
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">{amritStaticT("Platform Role")}</label>
              <select
                value={selectedAdmin.role}
                disabled={saving || selectedAdmin.user_id === currentUserId}
                onChange={(event) =>
                  handleRoleChange(selectedAdmin, event.target.value)
                }
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white disabled:opacity-50 sm:text-sm"
              >
                {ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
              {selectedAdmin.user_id === currentUserId && (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  You cannot modify your own Super Admin role from this dialog.
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-slate-900 sm:text-sm">
                    Console Access Status
                  </p>
                  <StatusBadge isActive={selectedAdmin.is_active} />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {selectedAdmin.is_active
                    ? "Operator can sign in and perform role actions."
                    : "Operator is blocked from signing into HQ."}
                </p>
              </div>

              <button
                type="button"
                disabled={saving || selectedAdmin.user_id === currentUserId}
                onClick={() => handleStatusChange(selectedAdmin)}
                className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  selectedAdmin.is_active
                    ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                <Power size={13} />
                {selectedAdmin.is_active ? amritStaticT("Deactivate") : amritStaticT("Activate")}
              </button>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedAdmin(null)}
                className="min-h-10 rounded-xl bg-[#090D16] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:text-sm"
              >{amritStaticT("Done")}</button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

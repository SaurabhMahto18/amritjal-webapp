import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import LanguageToggle from "../../../components/common/LanguageToggle";
import ThemeToggle from "../../../components/common/ThemeToggle";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../../../lib/supabase";
import AdminPageHeader from "./AdminPageHeader";

import {
  LayoutDashboard,
  Building2,
  Gem,
  Settings,
  CreditCard,
  Package,
  RefreshCw,
  Headset,
  History,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Users,
  SlidersHorizontal,
  Megaphone,
  ClipboardCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Terminal,
  Search,
  PlusCircle,
  UserPlus,
  BellRing,
  ArrowUpRight,
  CornerDownLeft,
} from "lucide-react";

const navGroups = [
  {
    title: "Command",
    items: [
      {
        label: "Command Dashboard",
        subtitle: "Platform-wide telemetry, revenue & growth",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
        keywords: "home overview stats kpi",
      },
      {
        label: "Registration Requests",
        subtitle: "Verify & approve incoming business onboardings",
        path: "/admin/registration-requests",
        icon: ClipboardCheck,
        keywords: "signup onboarding approval pending",
      },
      {
        label: "Registered Businesses",
        subtitle: "Directory, status controls & account limits",
        path: "/admin/businesses",
        icon: Building2,
        keywords: "companies tenants accounts suspend",
      },
    ],
  },
  {
    title: "Monetization",
    items: [
      {
        label: "Subscriptions",
        subtitle: "Active plans, trials & override grants",
        path: "/admin/subscriptions",
        icon: Gem,
        keywords: "billing trial complimentary override",
      },
      {
        label: "Revenue & Payments",
        subtitle: "Platform collections & payment ledger",
        path: "/admin/revenue",
        icon: CreditCard,
        keywords: "money transactions utr upi csv",
      },
      {
        label: "Subscription Plans",
        subtitle: "Pricing tiers, billing cycles & customer caps",
        path: "/admin/plans",
        icon: Package,
        keywords: "pricing tiers monthly yearly",
      },
      {
        label: "Renewals Queue",
        subtitle: "Upcoming expirations & renewal activations",
        path: "/admin/renewals",
        icon: RefreshCw,
        keywords: "expiring soon due dates",
      },
    ],
  },
  {
    title: "Governance",
    items: [
      {
        label: "Support Desk",
        subtitle: "Business escalations & ticket resolution",
        path: "/admin/support-tickets",
        icon: Headset,
        keywords: "help issues tickets",
      },
      {
        label: "Audit & Activity Logs",
        subtitle: "Immutable admin actions & database trail",
        path: "/admin/activity-logs",
        icon: History,
        keywords: "history events trail",
      },
      {
        label: "Platform Operators",
        subtitle: "Administrator accounts & access roles",
        path: "/admin/users",
        icon: Users,
        keywords: "team roles permissions invite",
      },
      {
        label: "System Configuration",
        subtitle: "Global platform rules, GST & maintenance",
        path: "/admin/configuration",
        icon: SlidersHorizontal,
        keywords: "config tax maintenance mode",
      },
      {
        label: "Broadcast Centre",
        subtitle: "Publish announcements across businesses",
        path: "/admin/announcements",
        icon: Megaphone,
        keywords: "notice alert banner message",
      },
      {
        label: "Console Settings",
        subtitle: "Security & administrator preferences",
        path: "/admin/settings",
        icon: Settings,
        keywords: "password profile security session",
      },
    ],
  },
];

const quickActions = [
  {
    id: "act-record-payment",
    label: "Record Manual Payment",
    subtitle: "Log a verified UPI, cash, or bank transfer",
    path: "/admin/revenue/new",
    icon: PlusCircle,
    badge: "Action",
    keywords: "add payment manual entry receipt utr",
  },
  {
    id: "act-pending-requests",
    label: "Review Pending Registrations",
    subtitle: "Inspect new business onboarding applications",
    path: "/admin/registration-requests",
    icon: ClipboardCheck,
    badge: "Queue",
    keywords: "approve reject business signup",
  },
  {
    id: "act-invite-admin",
    label: "Manage & Invite Operators",
    subtitle: "Provision a new platform administrator",
    path: "/admin/users",
    icon: UserPlus,
    badge: "Team",
    keywords: "add admin role permissions",
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

const mobileQuickDock = [
  { label: "Command", path: "/admin/dashboard", icon: LayoutDashboard },
  {
    label: "Requests",
    path: "/admin/registration-requests",
    icon: ClipboardCheck,
  },
  { label: "Businesses", path: "/admin/businesses", icon: Building2 },
  { label: "Audit", path: "/admin/activity-logs", icon: History },
];

// ======================================
// GLOBAL CTRL+K COMMAND PALETTE MODAL
// ======================================

function CommandPaletteModal({ open, onClose, onSelectPath }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const combinedItems = useMemo(() => {
    const q = query.trim().toLowerCase();

    const actionEntries = quickActions.map((act) => ({
      ...act,
      group: "Quick Actions",
    }));

    const routeEntries = navGroups.flatMap((grp) =>
      grp.items.map((item) => ({
        id: item.path,
        label: item.label,
        subtitle: item.subtitle,
        path: item.path,
        icon: item.icon,
        badge: grp.title,
        keywords: item.keywords || "",
      }))
    );

    const all = [...actionEntries, ...routeEntries];
    if (!q) return all;

    return all.filter((entry) =>
      [entry.label, entry.subtitle, entry.badge, entry.keywords, entry.path]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        combinedItems.length ? (prev + 1) % combinedItems.length : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        combinedItems.length
          ? (prev - 1 + combinedItems.length) % combinedItems.length
          : 0
      );
    } else if (event.key === "Enter" && combinedItems[activeIndex]) {
      event.preventDefault();
      onSelectPath(combinedItems[activeIndex].path);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-[#090D16]/75 p-0 backdrop-blur-xs sm:items-start sm:p-4 sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={amritStaticT("HQ Command Palette")}
        onKeyDown={handleKeyDown}
        className="flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-[#090D16] text-white shadow-2xl sm:rounded-2xl"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
          <Search size={17} className="shrink-0 text-emerald-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={amritStaticT("Jump to page, action, or module…")}
            aria-label={amritStaticT("Search commands")}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 font-mono text-[10px] font-bold text-slate-400 transition hover:bg-white/15 hover:text-white"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.12)_transparent]">
          {combinedItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-slate-400">
              No matching HQ routes or actions for "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {combinedItems.map((item, idx) => {
                const Icon = item.icon;
                const isHighlighted = idx === activeIndex;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => onSelectPath(item.path)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      isHighlighted
                        ? "bg-emerald-500 text-slate-950 shadow-sm"
                        : "text-slate-200 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          isHighlighted
                            ? "bg-slate-950/15 text-slate-950"
                            : "bg-white/[0.06] text-emerald-400"
                        }`}
                      >
                        <Icon size={16} />
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold sm:text-sm">
                          {t(item.label)}
                        </p>
                        <p
                          className={`truncate text-[11px] ${
                            isHighlighted
                              ? "text-slate-950/75 font-medium"
                              : "text-slate-400"
                          }`}
                        >
                          {t(item.subtitle)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          isHighlighted
                            ? "bg-slate-950/15 text-slate-950"
                            : "bg-white/[0.06] text-slate-400"
                        }`}
                      >
                        {item.badge}
                      </span>
                      {isHighlighted && (
                        <CornerDownLeft size={13} className="hidden sm:block" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="hidden items-center justify-between border-t border-slate-800 bg-black/30 px-4 py-2 font-mono text-[10px] text-slate-500 sm:flex">
          <span>↑↓ Navigate · ↵ Open</span>
          <span>JALVYAPAR HQ · QUICK JUMP</span>
        </div>
      </div>
    </div>
  );
}

// ======================================
// MAIN LAYOUT
// ======================================

export default function AdminLayout() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [liveAlert, setLiveAlert] = useState(null);

  const activeItem = useMemo(() => {
    if (location.pathname.startsWith("/admin/businesses/")) {
      return {
        label: "Business Inspector",
        subtitle: "Account profile, subscription & usage limits",
        icon: Building2,
      };
    }

    if (location.pathname === "/admin/revenue/new") {
      return {
        label: "Record Payment",
        subtitle: "Log manual subscription collection",
        icon: CreditCard,
      };
    }

    return (
      allNavItems.find(
        (item) =>
          location.pathname === item.path ||
          location.pathname.startsWith(`${item.path}/`)
      ) || allNavItems[0]
    );
  }, [location.pathname]);

  // SEO Protection
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${activeItem?.label || "Super Admin"} | JalVyapar HQ`;

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existingRobotsMeta = Boolean(robotsMeta);

    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }

    const previousRobotsContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = previousTitle;

      if (existingRobotsMeta) {
        if (previousRobotsContent !== null) {
          robotsMeta.setAttribute("content", previousRobotsContent);
        } else {
          robotsMeta.removeAttribute("content");
        }
      } else {
        robotsMeta.remove();
      }
    };
  }, [activeItem?.label]);

  // Global Ctrl+K / Cmd+K shortcut listener
  useEffect(() => {
    const handleGlobalShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleGlobalShortcut);
    return () => window.removeEventListener("keydown", handleGlobalShortcut);
  }, []);

  // Realtime HQ Event Listener (New Business Registration or Subscription Payment)
  useEffect(() => {
    const channel = supabase
      .channel("hq-live-activity")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "business_registration_requests",
        },
        (payload) => {
          const businessName =
            payload.new?.business_name || "New business applicant";
          setLiveAlert({
            title: "New Registration Request",
            description: `${businessName} submitted an onboarding request.`,
            path: "/admin/registration-requests",
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "subscription_payments",
        },
        (payload) => {
          const amount = Number(payload.new?.amount || 0).toLocaleString("en-IN");
          setLiveAlert({
            title: "New Payment Submitted",
            description: `₹${amount} subscription payment logged for review.`,
            path: "/admin/subscriptions",
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Auto-dismiss realtime toast after 12 seconds
  useEffect(() => {
    if (!liveAlert) return undefined;
    const timer = setTimeout(() => setLiveAlert(null), 12000);
    return () => clearTimeout(timer);
  }, [liveAlert]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleSelectCommandPath = useCallback(
    (path) => {
      setCommandOpen(false);
      setMobileMenuOpen(false);
      navigate(path);
    },
    [navigate]
  );

  async function handleLogout() {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/admin/login", { replace: true });
    } catch (error) {
      console.error("Admin logout failed:", error);
      setLoggingOut(false);
    }
  }

  return (
    <div className="amrit-admin-workspace min-h-screen bg-[#EEF2F6] text-slate-900" style={{ "--amrit-admin-sidebar-width": sidebarCollapsed ? "74px" : "248px" }}>
      {/* MOBILE DRAWER BACKDROP */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 z-40 bg-[#090D16]/75 backdrop-blur-xs transition-opacity duration-300 lg:hidden ${
          mobileMenuOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* ======================================
          OBSIDIAN (#090D16) SUPER-ADMIN SIDEBAR
      ====================================== */}
      <aside
        aria-label={amritStaticT("Super admin sidebar")}
        className={`amrit-admin-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800/90 bg-[#090D16] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileMenuOpen
            ? "w-[264px] max-w-[84vw] translate-x-0 shadow-2xl"
            : "-translate-x-full lg:translate-x-0"
        } ${sidebarCollapsed ? "lg:w-[74px]" : "lg:w-62"}`}
      >
        {/* HQ BRAND HEADER */}
        <div
          className={`flex h-15 shrink-0 items-center border-b border-slate-800/90 px-3.5 ${
            sidebarCollapsed ? "lg:justify-center" : "justify-between"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/25">
              <img src="/jalvyapar-mark.svg" alt="" width="34" height="34" className="size-[34px] object-contain"/>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090D16] bg-emerald-400" />
            </div>

            <div className={`min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                <div className="flex items-center gap-1.5">
                  <h1 className="truncate text-sm font-extrabold tracking-tight text-white">
                    JalVyapar
                  </h1>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300">
                    HQ
                  </span>
                </div>
                <p className="truncate text-[10px] font-medium uppercase tracking-widest text-slate-400">
                  {t("Super Admin")}
                </p>
              </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95 lg:hidden"
            aria-label={amritStaticT("Close sidebar")}
          >
            <X size={18} />
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title={amritStaticT("Collapse sidebar")}
              aria-label={amritStaticT("Collapse sidebar")}
              className="hidden h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:flex"
            >
              <PanelLeftClose size={15} />
            </button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="hidden justify-center border-b border-slate-800/90 py-2 lg:flex">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title={amritStaticT("Expand sidebar")}
              aria-label={amritStaticT("Expand sidebar")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <PanelLeftOpen size={15} />
            </button>
          </div>
        )}

        {/* NAVIGATION GROUPS */}
        <div className="flex-1 space-y-4 overflow-y-auto px-2.5 py-3.5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.12)_transparent]">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className={`mb-1.5 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                {t(group.title)}
              </p>
              {sidebarCollapsed && <div className="mx-auto mb-2 hidden h-px w-6 bg-slate-800 lg:block" />}

              <nav aria-label={t(group.title)} className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/admin/dashboard"}
                      title={sidebarCollapsed ? t(item.label) : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex items-center rounded-xl py-2 text-xs font-semibold transition-all duration-200 sm:text-[13px] ${
                          sidebarCollapsed
                            ? "lg:justify-center lg:px-0 px-3"
                            : "justify-between px-3"
                        } ${
                          isActive
                            ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 font-bold shadow-md shadow-emerald-950/50"
                            : "text-slate-300 hover:bg-white/[0.06] hover:text-white active:scale-[0.98]"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              size={17}
                              strokeWidth={isActive ? 2.4 : 2}
                              className={`shrink-0 transition-transform duration-200 ${
                                isActive
                                  ? "scale-105 text-slate-950"
                                  : "text-slate-400 group-hover:text-emerald-400"
                              }`}
                            />
                            <span
                              className={`truncate ${
                                sidebarCollapsed ? "lg:hidden" : ""
                              }`}
                            >
                              {t(item.label)}
                            </span>
                          </span>

                          {!sidebarCollapsed && isActive && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-950" />
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* SIDEBAR FOOTER */}
        <div className="shrink-0 border-t border-slate-800/90 bg-black/30 p-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 md:hidden"><LanguageToggle dark /><ThemeToggle compact /></div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title={sidebarCollapsed ? amritStaticT("Exit Admin") : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={15} />
            <span className={sidebarCollapsed ? "lg:hidden" : ""}>
              {loggingOut ? t("Signing out...") : t("Exit HQ Console")}
            </span>
          </button>

          {!sidebarCollapsed && (
            <div className="mt-2 flex items-center justify-center gap-1.5 font-mono text-[10px] text-slate-500">
              <ShieldCheck size={12} className="text-emerald-400" />
              <span>ROOT ACCESS · VERIFIED</span>
            </div>
          )}
        </div>
      </aside>

      {/* ======================================
          MAIN CONTENT SHELL
      ====================================== */}
      <div
        className={`amrit-admin-content flex min-h-screen min-w-0 flex-col pb-16 lg:pb-0 ${
          sidebarCollapsed ? "lg:pl-[74px]" : "lg:pl-62"
        }`}
      >
        {/* OBSIDIAN COMMAND HEADER */}
        <div className="amrit-admin-header-wrap sticky top-0 z-30 bg-[#EEF2F6]/85 px-2.5 pt-2 backdrop-blur-md sm:px-5 sm:pt-3 lg:px-7">
          <div className="mx-auto max-w-[1440px]">
            <AdminPageHeader
              title={t(activeItem?.label)}
              subtitle={t(activeItem?.subtitle)}
              icon={activeItem?.icon}
              onOpenMenu={() => setMobileMenuOpen(true)}
              actions={
                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-2 md:flex">
                    <LanguageToggle compact dark className="w-[112px]" />
                    <ThemeToggle compact />
                  </div>
                  {/* Quick Command Trigger (Ctrl+K) */}
                  <button
                    type="button"
                    onClick={() => setCommandOpen(true)}
                    title={amritStaticT("Quick Jump (Ctrl+K)")}
                    aria-label={t("Open quick command palette")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-slate-200 transition hover:border-emerald-400/50 hover:bg-white/15 hover:text-white active:scale-95"
                  >
                    <Search size={12} className="text-emerald-400" />
                    <span className="hidden font-mono text-[10px] font-bold sm:inline">
                      {t("Quick Jump")}
                    </span>
                    <kbd className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-300">
                      ⌘K
                    </kbd>
                  </button>

                  {/* Live Status Pill */}
                  <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      <span className="sm:hidden">HQ</span>
                      <span className="hidden sm:inline">{t("Super Admin")}</span>
                    </span>
                  </div>
                </div>
              }
            />
          </div>
        </div>

        {/* PAGE CONTENT (<Outlet />) */}
        <main
          key={location.pathname} data-aj-mobile-page="admin" data-aj-mobile-theme="business"
          className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 animate-[fadeIn_240ms_ease-out] px-3 py-2 sm:px-5 sm:py-3 lg:px-7"
        >
          <Outlet />
        </main>

        {/* MOBILE OBSIDIAN QUICK-DOCK (< lg) */}
        <nav
          aria-label={amritStaticT("Mobile quick navigation")}
          className="amrit-admin-mobile-dock fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#090D16]/95 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
            {mobileQuickDock.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition active:scale-95 ${
                      isActive
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-2xs"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`
                  }
                >
                  <Icon size={15} strokeWidth={2.2} />
                  <span className="truncate">{t(item.label)}</span>
                </NavLink>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white active:scale-95"
            >
              <Menu size={15} strokeWidth={2.2} />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>

      {/* GLOBAL CTRL+K COMMAND PALETTE */}
      <CommandPaletteModal
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onSelectPath={handleSelectCommandPath}
      />

      {/* REALTIME HQ ACTIVITY TOAST */}
      {liveAlert && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 right-3 z-50 w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-2xl border border-emerald-500/40 bg-[#090D16] p-3.5 text-white shadow-2xl sm:bottom-5 sm:right-5"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35">
              <BellRing size={15} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Live HQ Event
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {liveAlert.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                {liveAlert.description}
              </p>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = liveAlert.path;
                    setLiveAlert(null);
                    navigate(target);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400"
                >
                  <span>Inspect</span>
                  <ArrowUpRight size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setLiveAlert(null)}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                >{amritStaticT("Dismiss")}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

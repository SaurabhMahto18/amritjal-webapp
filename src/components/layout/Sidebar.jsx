import { appVersion } from "../../pwa/pwa";
import { useLanguage } from "../../i18n/LanguageProvider";
import { Link, NavLink } from "react-router-dom";
import { memo, useCallback, useEffect, useState } from "react";

import {
  getActiveBusinessId,
  getUnreadAnnouncementCount,
} from "../../features/announcements/services/businessAnnouncementService";

import {
  BarChart3,
  BookOpen,
  Box,
  Package,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Droplets,
  FileSpreadsheet,
  FileText,
  LogOut,
  MessageSquare,
  Receipt,
  Truck,
  UserRound,
  UserRoundCog,
  Users,
  Wallet,
  X,
  Settings,
  Route,
  MessageCircle,
  Megaphone,
  Headphones,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  RotateCcw,
  PanelLeftClose,
} from "lucide-react";

const SIDEBAR_MOTION_CSS = `
.owner-layout { --sidebar-width:280px; --sidebar-duration:320ms; --sidebar-easing:cubic-bezier(.25,.8,.25,1); display:flex; width:100%; min-height:100dvh; }
.owner-layout[data-collapsed="true"] { --sidebar-width:76px; }
.owner-sidebar-shell { flex:0 0 var(--sidebar-width); width:var(--sidebar-width); min-width:0; overflow:hidden; transition:flex-basis var(--sidebar-duration) var(--sidebar-easing),width var(--sidebar-duration) var(--sidebar-easing); }
.owner-main-content { flex:1 1 0%; min-width:0; }
.amrit-owner-sidebar { --motion:320ms cubic-bezier(.25,.8,.25,1); --label-width:200px; --label-opacity:1; --label-x:0px; --menu-gap:10px; }
.amrit-owner-sidebar[data-collapsed="true"] { --label-width:0px; --label-opacity:0; --label-x:-8px; --menu-gap:0px; }
.amrit-owner-sidebar .amrit-sidebar-brand-header { justify-content:flex-start; gap:0; padding-inline:14px; transition:padding var(--motion); }
.amrit-owner-sidebar[data-collapsed="true"] .amrit-sidebar-brand-header { padding-inline:18px; }
.amrit-sidebar-wordmark { display:flex; align-items:center; gap:var(--menu-gap); min-width:0; transition:gap var(--motion); }
.amrit-owner-sidebar .amrit-sidebar-wordmark-text,.amrit-owner-sidebar .sidebar-motion-label { max-width:var(--label-width); opacity:var(--label-opacity); transform:translateX(var(--label-x)); white-space:nowrap; overflow:hidden; transition:max-width var(--motion),transform var(--motion),opacity 180ms ease; }
.amrit-owner-sidebar .amrit-sidebar-action-controls { max-width:80px; overflow:hidden; opacity:var(--label-opacity); transition:max-width var(--motion),opacity 180ms ease; }
.amrit-owner-sidebar[data-collapsed="true"] .amrit-sidebar-action-controls { max-width:0; pointer-events:none; }
.amrit-owner-sidebar .sidebar-menu-item { justify-content:flex-start; gap:var(--menu-gap); padding-inline:10px; overflow:hidden; transition:gap var(--motion),padding var(--motion),background-color 150ms,color 150ms; }
.amrit-owner-sidebar[data-collapsed="true"] .sidebar-menu-item { padding-inline:0; gap:0; }
.amrit-owner-sidebar .sidebar-menu-icon { width:34px; height:32px; margin-left:0; transition:margin-left var(--motion),background-color 150ms,color 150ms; }
.amrit-owner-sidebar[data-collapsed="true"] .sidebar-menu-icon { margin-left:12px; }
.amrit-owner-sidebar .sidebar-group-heading { position:relative; height:16px; overflow:hidden; }
.amrit-owner-sidebar .sidebar-group-heading h2 { opacity:var(--label-opacity); transition:opacity 180ms ease; }
.amrit-owner-sidebar .sidebar-group-heading::after { content:""; position:absolute; left:50%; top:50%; width:24px; height:1px; background:currentColor; opacity:0; transform:translateX(-50%); transition:opacity 180ms ease; }
.amrit-owner-sidebar[data-collapsed="true"] .sidebar-group-heading::after { opacity:.25; }
@media(prefers-reduced-motion:reduce){.owner-sidebar-shell,.amrit-owner-sidebar *{transition:none!important;animation:none!important;}}
`;

const COMPACT_LOGO_PATH = "/amrit-jal-logo-180.png";
const STORAGE_KEY = "amrit_jal_sidebar_order_v4";

const DEFAULT_GROUPS = [
  {
    id: "operations",
    title: "Daily Operations",
    items: [
      { label: "Deliveries", path: "/deliveries", icon: Truck, end: true },
      {
        label: "Bulk Delivery",
        path: "/deliveries/bulk",
        icon: ClipboardList,
        end: true,
      },
      { label: "Jar Management", path: "/jars", icon: Package },
      { label: "Routes", path: "/routes", icon: Route },
      { label: "Events", path: "/events", icon: CalendarDays },
      { label: "Products", path: "/products", icon: Box },
    ],
  },
  {
    id: "people",
    title: "Customers & Staff",
    items: [
      { label: "Customers", path: "/customers", icon: UserRound },
      { label: "Customer Groups", path: "/groups", icon: Users },
      { label: "Employees", path: "/employees", icon: UserRoundCog },
      { label: "Employee Payments", path: "/employee-payments", icon: Wallet },
    ],
  },
  {
    id: "billing",
    title: "Billing & Accounts",
    items: [
      { label: "Customer Payments", path: "/payments", icon: CreditCard },
      { label: "Ledger", path: "/ledger", icon: BookOpen },
      { label: "Invoices", path: "/invoices", icon: FileText },
      { label: "Expenses", path: "/expenses", icon: Receipt },
      {
        label: "Wallet Transactions",
        path: "/wallet-transactions",
        icon: Wallet,
      },
    ],
  },
  {
    id: "reports",
    title: "Reports & Plans",
    items: [
      { label: "Monthly Card", path: "/monthly-card", icon: FileSpreadsheet },
      { label: "Reports", path: "/reports", icon: BarChart3, end: true },
      {
        label: "Bulk Report",
        path: "/reports/bulk",
        icon: ClipboardList,
        end: true,
      },
      { label: "Subscription", path: "/subscription", icon: CreditCard },
    ],
  },
  {
    id: "communication",
    title: "Messages & Shop",
    items: [
      { label: "WhatsApp Center", path: "/whatsapp", icon: MessageCircle },
      { label: "SMS Center", path: "/sms", icon: MessageSquare },
      { label: "Support & Complaints", path: "/support", icon: Headphones },
      {
        label: "Announcement Centre",
        path: "/announcements",
        icon: Megaphone,
      },
      { label: "My Shop", path: "/settings", icon: Settings, end: true },
    ],
  },
];

function applySavedOrder(savedOrder) {
  if (!savedOrder || !Array.isArray(savedOrder.groupIds)) {
    return DEFAULT_GROUPS;
  }

  const groupMap = new Map(DEFAULT_GROUPS.map((g) => [g.id, g]));

  const orderedGroupIds = [
    ...savedOrder.groupIds.filter((id) => groupMap.has(id)),
    ...DEFAULT_GROUPS.map((g) => g.id).filter(
      (id) => !savedOrder.groupIds.includes(id)
    ),
  ];

  return orderedGroupIds.map((groupId) => {
    const group = groupMap.get(groupId);
    const savedPaths = savedOrder.itemsByGroup?.[groupId];

    if (!Array.isArray(savedPaths)) return group;

    const itemMap = new Map(group.items.map((item) => [item.path, item]));

    const orderedPaths = [
      ...savedPaths.filter((p) => itemMap.has(p)),
      ...group.items
        .map((item) => item.path)
        .filter((p) => !savedPaths.includes(p)),
    ];

    return {
      ...group,
      items: orderedPaths.map((p) => itemMap.get(p)),
    };
  });
}

function moveArrayItem(list, index, direction) {
  const target = index + direction;

  if (target < 0 || target >= list.length) return list;

  const copy = [...list];
  const [moved] = copy.splice(index, 1);

  copy.splice(target, 0, moved);

  return copy;
}

const Sidebar = memo(function Sidebar({ onNavigate, onLogout, collapsed = false, onToggleCollapsed, mobile = false }) {
  const { t } = useLanguage();
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [editOrder, setEditOrder] = useState(false);
  const [compactLogoError, setCompactLogoError] = useState(false);

  const toggleCollapsed = useCallback(() => {
    if (mobile) return;
    if (!collapsed) setEditOrder(false);
    onToggleCollapsed?.();
  }, [collapsed, mobile, onToggleCollapsed]);

  const [groups, setGroups] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      return raw ? applySavedOrder(JSON.parse(raw)) : DEFAULT_GROUPS;
    } catch {
      return DEFAULT_GROUPS;
    }
  });

  const persistOrder = useCallback((nextGroups) => {
    setGroups(nextGroups);

    try {
      const payload = {
        groupIds: nextGroups.map((g) => g.id),
        itemsByGroup: Object.fromEntries(
          nextGroups.map((g) => [g.id, g.items.map((i) => i.path)])
        ),
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const moveGroup = useCallback(
    (groupIndex, direction) => {
      persistOrder(moveArrayItem(groups, groupIndex, direction));
    },
    [groups, persistOrder]
  );

  const moveItem = useCallback(
    (groupIndex, itemIndex, direction) => {
      const nextGroups = groups.map((group, idx) =>
        idx === groupIndex
          ? {
              ...group,
              items: moveArrayItem(group.items, itemIndex, direction),
            }
          : group
      );

      persistOrder(nextGroups);
    },
    [groups, persistOrder]
  );

  const resetOrder = useCallback(() => {
    setGroups(DEFAULT_GROUPS);

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadUnreadCount = async () => {
      try {
        const businessId = await getActiveBusinessId();
        const count = await getUnreadAnnouncementCount(businessId);

        if (isMounted) {
          setUnreadAnnouncements(count);
        }
      } catch (error) {
        console.error("Unable to load announcement count:", error);
      }
    };

    loadUnreadCount();

    window.addEventListener(
      "amrit-jal-announcements-updated",
      loadUnreadCount
    );

    return () => {
      isMounted = false;

      window.removeEventListener(
        "amrit-jal-announcements-updated",
        loadUnreadCount
      );
    };
  }, []);

  return (
    <aside
      aria-label={t("Workspace sidebar")}
      data-collapsed={collapsed ? "true" : "false"}
      className="amrit-owner-sidebar relative flex h-full w-full min-h-0 max-w-full flex-col overflow-hidden border-r border-indigo-500/15 bg-gradient-to-b from-[#0E1019] via-[#131624] to-[#0B0D14] text-slate-300 antialiased"
    >
      <style>{SIDEBAR_MOTION_CSS}</style>

      {/* Subtle Ambient Top Glow */}
      <div className="pointer-events-none absolute -left-10 -top-12 size-40 rounded-full bg-indigo-500/15 blur-3xl" />

      {/* BRAND LOGO HEADER */}
      <div
        className={`amrit-sidebar-brand-header relative flex h-[84px] shrink-0 items-center border-b border-white/[0.07] bg-white/[0.015] ${
          collapsed
            ? "justify-center gap-0 px-2"
            : "justify-between gap-2 px-3.5"
        }`}
      >
        <Link
          to={collapsed ? "#" : "/dashboard"}
          onClick={(event) => { if (collapsed) { event.preventDefault(); toggleCollapsed(); } else onNavigate?.(); }}
          onKeyDown={(event) => { if (collapsed && event.key === " ") { event.preventDefault(); toggleCollapsed(); } }}
          role={collapsed ? "button" : undefined}
          aria-expanded={collapsed ? false : undefined}
          aria-label={t(collapsed ? "Expand sidebar" : "Go to Dashboard")}
          title={collapsed ? t("Expand sidebar") : "Amrit Jal Dashboard"}
          className={`group flex items-center rounded-xl transition-[opacity,background-color] duration-150 hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 ${
            "min-w-0 flex-1 py-1 sidebar-brand-link"
          }`}
        >
          <span className="amrit-sidebar-wordmark">
            <span className="flex size-9.5 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-transform duration-200 group-hover:scale-105">
              {!compactLogoError ? (
                <img src={COMPACT_LOGO_PATH} alt="" width="38" height="38" decoding="async" onError={() => setCompactLogoError(true)} className="size-full object-contain" />
              ) : (
                <span className="flex size-full items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white">
                  <Droplets size={19} strokeWidth={2.2} />
                </span>
              )}
            </span>
            <span className="amrit-sidebar-wordmark-text min-w-0" aria-hidden={collapsed ? true : undefined}>
              <strong className="block whitespace-nowrap text-lg font-black text-[#20223A]">Amrit <span className="text-cyan-700">Jal</span></strong>
              <small className="block whitespace-nowrap text-[7px] font-bold tracking-wide text-slate-500">WATER DELIVERY SOFTWARE</small>
            </span>
          </span>
        </Link>

        {/* ACTION CONTROLS */}
        <div className="amrit-sidebar-action-controls flex shrink-0 items-center gap-1.5">
          {(
            <button
              type="button"
              onClick={() => setEditOrder((prev) => !prev)}
              tabIndex={collapsed ? -1 : 0}
              title={editOrder ? t("Done reordering") : t("Reorder menu")}
              aria-label={editOrder ? t("Done reordering") : t("Reorder menu")}
              aria-pressed={editOrder}
              className={`flex size-8 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 ${
                editOrder
                  ? "border-indigo-400/60 bg-indigo-600 text-white shadow-[0_4px_12px_rgba(79,70,229,0.4)]"
                  : "border-white/10 bg-white/[0.04] text-slate-400 hover:border-indigo-400/30 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <ArrowUpDown size={14} aria-hidden="true" />
            </button>
          )}

          {/* Only expanded desktop sidebars show the squeeze control. */}
          {!mobile && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title={t("Squeeze sidebar (icons only)")}
              aria-label={t("Squeeze sidebar")}
              aria-expanded={!collapsed}
              tabIndex={collapsed ? -1 : 0}
              className="hidden size-7.5 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition-all duration-200 hover:border-indigo-400/40 hover:bg-indigo-600 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 lg:flex"
            >
              <PanelLeftClose size={14} aria-hidden="true" />
            </button>
          )}

          {/* MOBILE CLOSE */}
          <button
            type="button"
            onClick={onNavigate}
            aria-label={t("Close navigation")}
            className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-slate-300 transition-all duration-200 hover:bg-rose-500/20 hover:text-rose-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 lg:hidden"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* REORDER HELPER BAR */}
      {editOrder && !collapsed && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-indigo-400/20 bg-indigo-500/10 px-3.5 py-2 text-[11px] backdrop-blur-xs">
          <span className="truncate font-semibold text-indigo-200">
            {t("Arrange sections & links")}
          </span>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={resetOrder}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw size={11} aria-hidden="true" />
              {t("Reset")}
            </button>

            <button
              type="button"
              onClick={() => setEditOrder(false)}
              className="rounded-lg bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs transition hover:bg-indigo-500"
            >
              {t("Done")}
            </button>
          </div>
        </div>
      )}

      {/* SCROLLABLE NAVIGATION */}
      <nav
        aria-label={t("Main navigation")}
        className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] [scrollbar-color:#262b3d_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#262b3d] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1 ${
          collapsed ? "space-y-3 px-2" : "space-y-4 px-3"
        }`}
      >
        {groups.map((group, groupIndex) => {
          const headingId = `sidebar-group-${group.id}`;

          return (
            <section key={group.id} aria-labelledby={headingId}>
                <div className="sidebar-group-heading mb-1.5 flex items-center gap-2 px-2">
                  <h2
                    id={headingId}
                    className="whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400/80"
                  >
                    {t(group.title)}
                  </h2>

                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-gradient-to-r from-white/[0.08] to-transparent"
                  />

                  {editOrder && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={groupIndex === 0}
                        onClick={() => moveGroup(groupIndex, -1)}
                        aria-label={`Move ${t(group.title)} section up`}
                        className="flex size-5 items-center justify-center rounded-md bg-white/10 text-slate-300 transition hover:bg-indigo-600 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                      >
                        <ArrowUp size={11} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={groupIndex === groups.length - 1}
                        onClick={() => moveGroup(groupIndex, 1)}
                        aria-label={`Move ${t(group.title)} section down`}
                        className="flex size-5 items-center justify-center rounded-md bg-white/10 text-slate-300 transition hover:bg-indigo-600 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                      >
                        <ArrowDown size={11} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

              <ul className="space-y-1">
                {group.items.map(
                  ({ label, path, icon: Icon, end }, itemIndex) => (
                    <li key={path}>
                      {editOrder && !collapsed ? (
                        <div className="flex min-h-[38px] items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12.5px] font-medium text-slate-200 transition-all">
                          <span
                            aria-hidden="true"
                            className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300"
                          >
                            <Icon size={15} strokeWidth={2} />
                          </span>

                          <span className="min-w-0 flex-1 truncate">
                            {t(label)}
                          </span>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              disabled={itemIndex === 0}
                              onClick={() =>
                                moveItem(groupIndex, itemIndex, -1)
                              }
                              aria-label={`Move ${t(label)} up`}
                              className="flex size-6 items-center justify-center rounded-lg bg-white/10 text-slate-300 transition hover:bg-indigo-600 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                            >
                              <ArrowUp size={12} aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              disabled={itemIndex === group.items.length - 1}
                              onClick={() =>
                                moveItem(groupIndex, itemIndex, 1)
                              }
                              aria-label={`Move ${t(label)} down`}
                              className="flex size-6 items-center justify-center rounded-lg bg-white/10 text-slate-300 transition hover:bg-indigo-600 hover:text-white disabled:pointer-events-none disabled:opacity-25"
                            >
                              <ArrowDown size={12} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <NavLink
                          to={path}
                          end={Boolean(end)}
                          onClick={onNavigate}
                          title={t(label)}
                          aria-label={t(label)}
                          className={({ isActive }) =>
                            `sidebar-menu-item group relative flex min-h-[38px] items-center rounded-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus:ring-2 focus:ring-indigo-400/40 ${
                              "py-1.5 text-[12.5px] font-semibold"
                            } ${
                              isActive
                                ? "bg-gradient-to-r from-indigo-600 to-indigo-500/90 text-white shadow-[0_6px_18px_-4px_rgba(79,70,229,0.55)] ring-1 ring-white/15"
                                : "text-slate-300/85 hover:translate-x-0.5 hover:bg-white/[0.06] hover:text-white"
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && !collapsed && (
                                <span
                                  aria-hidden="true"
                                  className="absolute left-1 h-4 w-1 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]"
                                />
                              )}

                              <span
                                aria-hidden="true"
                                className={`relative flex shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                                  "sidebar-menu-icon"
                                } ${
                                  isActive
                                    ? collapsed
                                      ? "scale-105 text-white"
                                      : "bg-white/15 text-white"
                                    : "text-slate-400 group-hover:scale-105 group-hover:bg-indigo-500/15 group-hover:text-indigo-300"
                                }`}
                              >
                                <Icon
                                  size={17}
                                  strokeWidth={2.1}
                                />

                                {collapsed &&
                                  path === "/announcements" &&
                                  unreadAnnouncements > 0 && (
                                    <span className="absolute right-0.5 top-0.5 size-2 animate-pulse rounded-full bg-rose-500 ring-2 ring-[#11131E]" />
                                  )}
                              </span>

                              {/* Smooth Text Fade & Width Collapse */}
                              <div
                                className={`sidebar-motion-label flex min-w-0 items-center overflow-hidden ${
                                  "flex-1"
                                }`}
                              >
                                <span className="min-w-0 flex-1 truncate">
                                  {t(label)}
                                </span>

                                {path === "/announcements" &&
                                  unreadAnnouncements > 0 && (
                                    <span
                                      aria-label={`${unreadAnnouncements} unread announcements`}
                                      className={`ml-1.5 flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-[9.5px] font-extrabold tabular-nums ${
                                        isActive
                                          ? "bg-amber-400 text-[#0F111A]"
                                          : "bg-rose-500 text-white"
                                      }`}
                                    >
                                      {unreadAnnouncements > 99
                                        ? "99+"
                                        : unreadAnnouncements}
                                    </span>
                                  )}

                                {isActive && (
                                  <ChevronRight
                                    size={13}
                                    aria-hidden="true"
                                    className="ml-1 shrink-0 text-indigo-100"
                                  />
                                )}
                              </div>
                            </>
                          )}
                        </NavLink>
                      )}
                    </li>
                  )
                )}
              </ul>
            </section>
          );
        })}
      </nav>

      {/* COMPACT DARK FOOTER */}
      <div
        className={`shrink-0 border-t border-white/[0.07] bg-black/25 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          collapsed ? "p-2" : "p-3"
        }`}
      >
        <button
          type="button"
          onClick={onLogout}
          title={t("Sign out")}
          aria-label={t("Sign out")}
          className={`sidebar-menu-item group flex h-9.5 w-full items-center rounded-xl text-xs font-semibold text-slate-300 transition-all duration-200 hover:bg-rose-500/15 hover:text-rose-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-500/40 ${
            ""
          }`}
        >
          <span
            aria-hidden="true"
            className="sidebar-menu-icon flex shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-slate-400 transition-colors group-hover:bg-rose-500/20 group-hover:text-rose-300"
          >
            <LogOut size={14} />
          </span>

          <div
            className={`sidebar-motion-label flex min-w-0 items-center overflow-hidden ${
              "flex-1"
            }`}
          >
            <span className="flex-1 truncate text-left">{t("Sign out")}</span>
            <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[9.5px] font-bold text-slate-400">
              v{appVersion}
            </span>
          </div>
        </button>
      </div>
    </aside>
  );
});

export default Sidebar;

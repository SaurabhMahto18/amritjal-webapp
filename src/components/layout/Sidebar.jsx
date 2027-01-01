import { useFeatureAccess } from "../../features/subscription/services/FeatureAccessBoundary";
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
  LayoutDashboard,
  BookOpen,
  Box,
  Package,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  LogOut,
  LockKeyhole,
  MessageSquare,
  Receipt,
  Truck,
  UserRound,
  UserRoundCog,
  Users,
  Wallet,
  X,
  Settings,
  ShieldCheck,
  Route,
  MessageCircle,
  Megaphone,
  Headphones,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  RotateCcw,
} from "lucide-react";

const SIDEBAR_DESIGN_CSS = `
.amrit-owner-sidebar.jv-owner-sidebar {
  --rail-bg:#fbfcfe;--rail-ink:#26354b;--rail-muted:#53647a;--rail-line:#dce5ef;--rail-card:#eef3f9;--rail-hover:#eef3f9;--rail-selected:#e4e7fc;--rail-selected-ink:#3535a4;
  background:var(--rail-bg);color:var(--rail-ink);border-color:var(--rail-line);
}
html[data-theme="dark"]:not([data-theme-document]) .amrit-owner-sidebar.jv-owner-sidebar {
  --rail-bg:#10151e;--rail-ink:#e2e9f5;--rail-muted:#a6b1c4;--rail-line:#293344;--rail-card:#192331;--rail-hover:#202a3a;--rail-selected:#29314c;--rail-selected-ink:#d5dbff;
  background:var(--rail-bg);color:var(--rail-ink);border-color:var(--rail-line);
}
html[data-theme="light"] .amrit-owner-sidebar.jv-owner-sidebar {background:var(--rail-bg);color:var(--rail-ink);border-color:var(--rail-line);}
.jv-owner-sidebar .jv-owner-header {display:flex;flex-direction:column;gap:8px;padding:15px 15px 9px;border-bottom:1px solid var(--rail-line);background:var(--rail-bg);}
.jv-owner-sidebar .jv-owner-identity-link {display:block;min-width:0;width:100%;padding:3px 2px;border-radius:6px;background:transparent;color:var(--rail-ink);}
.jv-owner-sidebar .jv-owner-name {display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--rail-ink);font-size:18px;line-height:1.25;font-weight:800;letter-spacing:-.035em;}
.jv-owner-sidebar .jv-owner-role {display:flex;align-items:center;gap:6px;color:var(--rail-muted);font-size:11px;line-height:1.35;font-weight:600;margin-top:5px;}
.jv-owner-sidebar .jv-owner-role::before {content:"";width:7px;height:7px;background:#0f9f89;border-radius:50%;flex:none;}
.jv-owner-sidebar .jv-owner-header .amrit-sidebar-action-controls {justify-content:flex-end;width:100%;gap:5px;min-height:26px;}
.jv-owner-sidebar .jv-owner-header .amrit-sidebar-action-controls button {width:27px;height:27px;border-radius:7px;}
.jv-owner-sidebar .jv-owner-nav-caption {margin-right:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--rail-muted);}
.jv-owner-sidebar .jv-owner-navigation {padding:8px 11px 12px;scrollbar-color:var(--rail-line) transparent;}
.jv-owner-sidebar .jv-owner-group {--group-accent:#087e8b;}
.jv-owner-sidebar .jv-owner-group[data-group="people"]{--group-accent:#5755c8;}
.jv-owner-sidebar .jv-owner-group[data-group="billing"]{--group-accent:#197c52;}
.jv-owner-sidebar .jv-owner-group[data-group="reports"]{--group-accent:#946514;}
.jv-owner-sidebar .jv-owner-group[data-group="communication"]{--group-accent:#8456b4;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-group {--group-accent:#72d7dc;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-group[data-group="people"]{--group-accent:#b6b9ff;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-group[data-group="billing"]{--group-accent:#79d6a8;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-group[data-group="reports"]{--group-accent:#edca85;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-group[data-group="communication"]{--group-accent:#d4b4fa;}
.jv-owner-sidebar .sidebar-group-heading {height:20px;margin-bottom:4px;padding-inline:6px;gap:7px;}
.jv-owner-sidebar .sidebar-group-heading h2 {color:var(--rail-muted);font-size:10px;letter-spacing:.055em;text-overflow:ellipsis;min-width:0;overflow:hidden;}
.jv-owner-sidebar .sidebar-group-heading::before {content:"";width:3px;height:12px;border-radius:1px;flex:none;background:var(--group-accent);}
.jv-owner-sidebar .sidebar-group-heading > span {background:var(--rail-line);}
.jv-owner-sidebar .sidebar-menu-item {min-height:36px;padding:3px 8px;gap:7px;border-radius:8px;transform:none;box-shadow:none;transition:background-color 140ms,color 140ms;}
.jv-owner-sidebar .sidebar-menu-icon {width:28px;height:28px;border-radius:7px;color:var(--group-accent);background:transparent;}
.jv-owner-sidebar .jv-owner-group .sidebar-menu-item:not([aria-current="page"]):hover {background:var(--rail-hover);transform:none;}
html[data-theme="light"] .jv-owner-sidebar .jv-owner-group .sidebar-menu-item:not([aria-current="page"]) .sidebar-menu-icon svg {color:var(--group-accent)!important;}
.jv-owner-sidebar .sidebar-menu-item[aria-current="page"] {background:var(--rail-selected);color:var(--rail-selected-ink);box-shadow:inset 3px 0 var(--rail-selected-ink);font-weight:750;}
html[data-theme="light"] .jv-owner-sidebar .sidebar-menu-item[aria-current="page"],html[data-theme="light"] .jv-owner-sidebar .sidebar-menu-item[aria-current="page"] svg {color:var(--rail-selected-ink)!important;}
.jv-owner-sidebar .sidebar-menu-item[aria-current="page"] .sidebar-menu-icon {color:var(--rail-selected-ink);background:transparent;}
.jv-owner-sidebar .sidebar-menu-item[aria-current="page"] .jv-owner-chevron {color:var(--rail-selected-ink);}
.jv-owner-sidebar .jv-owner-footer {border-color:var(--rail-line);background:var(--rail-bg);}
.jv-owner-sidebar .jv-owner-footer .sidebar-menu-item {color:var(--rail-ink);}


/* Fixed owner rail with grouped full-width navigation. */
.jv-owner-sidebar .jv-owner-header {padding:0 0 8px;gap:8px;background:var(--rail-bg);}
.jv-owner-sidebar .jv-owner-identity-link {border:0;border-radius:0;padding:18px 15px 17px;background:linear-gradient(115deg,#12344c,#185362);color:white;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-identity-link {background:linear-gradient(115deg,#132b40,#174955);border:0;}
.jv-owner-sidebar .jv-owner-identity-link:hover {background:linear-gradient(115deg,#174359,#216779)!important;}
.jv-owner-sidebar .jv-owner-identity-link .jv-owner-name {color:#fff!important;font-size:18px;letter-spacing:-.025em;}
.jv-owner-sidebar .jv-owner-identity-link .jv-owner-role {color:#d1edf2!important;}
.jv-owner-sidebar .jv-owner-role::before {background:#68dec2;}
.jv-owner-sidebar .jv-owner-brand-link {display:flex;align-items:center;justify-content:flex-start;min-height:78px;padding:8px 15px;}
.jv-owner-sidebar .jv-owner-brand-logo {display:block;width:206px;max-width:100%;height:62px;object-fit:contain;object-position:left center;}
/* Desktop: logo and reorder control share one header; mobile layout is unchanged. */
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header {flex-direction:row;align-items:center;gap:2px;padding:0 12px 0 0;background:linear-gradient(115deg,#12344c,#185362);margin-bottom:7px;}
html[data-theme="dark"] .jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header {background:linear-gradient(115deg,#132b40,#174955);}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-brand-link {flex:1;min-width:0;width:auto;padding:7px 5px 7px 12px;background:transparent!important;}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-brand-link:hover {background:transparent!important;opacity:.9;}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-brand-logo {width:100%;height:59px;}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header .amrit-sidebar-action-controls {width:auto;padding:0;flex:none;min-height:32px;justify-content:center;}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header .amrit-sidebar-action-controls button {width:30px;height:30px;color:#e3f5fa!important;border-color:#b6eff34a;background:#ffffff12;}
.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header .amrit-sidebar-action-controls button[aria-pressed="true"],.jv-owner-sidebar[data-sidebar-variant="desktop"] .jv-owner-header .amrit-sidebar-action-controls button:hover {background:#ffffff26;}
.jv-owner-sidebar .jv-owner-header .amrit-sidebar-action-controls {padding:0 12px;}
.jv-owner-sidebar .jv-owner-navigation {padding:2px 10px 10px;}
.jv-owner-sidebar .jv-owner-group {padding:0 0 9px;border:0;border-bottom:1px solid var(--rail-line);border-radius:0;background:transparent;}
.jv-owner-sidebar .jv-owner-group:last-child {border-bottom:0;}
.jv-owner-sidebar .jv-owner-group .sidebar-group-heading {height:23px;margin-bottom:5px;padding:0 1px;}
.jv-owner-sidebar .jv-owner-group .sidebar-group-heading h2 {font-size:10px;letter-spacing:.08em;}

/* Consistent dashboard-style full-width navigation buttons. */
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] ul {display:flex;flex-direction:column;gap:5px;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] ul > li {margin:0!important;min-width:0;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item {
  display:flex;flex-direction:row;justify-content:flex-start;align-items:center;gap:9px;
  min-height:42px;width:100%;padding:9px 11px;background:var(--rail-card);
  border:1px solid var(--rail-line);border-radius:10px;color:var(--rail-ink);font-size:13px;font-weight:700;text-align:left;
}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item:not([aria-current="page"]):hover {background:var(--rail-hover);border-color:var(--group-accent);}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item[aria-current="page"] {background:linear-gradient(105deg,#4338ca,#5d57d8);color:#fff!important;border-color:transparent;box-shadow:none;}
html[data-theme="light"] .jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item[aria-current="page"],html[data-theme="dark"] .jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item[aria-current="page"] {color:#fff!important;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item[aria-current="page"] svg {color:#fff!important;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-icon {width:18px;height:18px;flex:none;color:var(--group-accent);}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-motion-label {flex:1;display:flex;align-items:center;min-width:0;white-space:nowrap;overflow:hidden;font-size:13px;line-height:1.25;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-motion-label > span:first-child {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .jv-owner-chevron {display:block;color:var(--rail-muted);}
.jv-owner-sidebar .jv-owner-navigation[data-editing="false"] .sidebar-menu-item[aria-current="page"] .jv-owner-chevron {color:#fff;}
.jv-owner-sidebar .jv-owner-footer {margin:5px 10px 8px;padding:3px 5px;border-radius:9px;}
html[data-theme="light"] .jv-owner-sidebar .jv-owner-footer .sidebar-menu-item {background:#fff1f2;color:#b91c1c!important;border:1px solid #fecdd3;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-footer .sidebar-menu-item {background:#341c28;color:#ffc3cb!important;border:1px solid #713144;}
.jv-owner-sidebar .jv-owner-footer .sidebar-menu-item .sidebar-menu-icon {background:transparent;color:inherit!important;}
.jv-owner-sidebar .jv-owner-footer .sidebar-menu-item svg {color:inherit!important;}
html[data-theme="light"] .jv-owner-sidebar .jv-owner-footer .sidebar-menu-item:hover {background:#ffe4e6;color:#991b1b!important;}
html[data-theme="dark"] .jv-owner-sidebar .jv-owner-footer .sidebar-menu-item:hover {background:#502331;color:#ffe4e6!important;}
.jv-owner-sidebar .jv-owner-dashboard-link {display:flex;align-items:center;gap:9px;width:100%;min-height:42px;padding:9px 11px;background:var(--rail-card);border:1px solid var(--rail-line);border-radius:10px;color:var(--rail-ink);font-size:13px;font-weight:800;}
.jv-owner-sidebar .jv-owner-dashboard-link > span {flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.jv-owner-sidebar .jv-owner-dashboard-link[aria-current="page"] {background:linear-gradient(105deg,#4338ca,#5d57d8);color:white;border-color:transparent;}
.jv-owner-sidebar .jv-owner-dashboard-link[aria-current="page"] svg {color:white!important;}
@media(prefers-reduced-motion:reduce){.jv-owner-sidebar *{animation:none!important;transition:none!important;}}
`;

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
      { label: "Security Deposits", path: "/security-deposits", icon: ShieldCheck },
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

const Sidebar = memo(function Sidebar({ onNavigate, onLogout, mobile = false, ownerName, ownerRole }) {
  const { t } = useLanguage();
  const featureAccess = useFeatureAccess();
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [editOrder, setEditOrder] = useState(false);
  const displayName = String(ownerName || "").trim() || t("Agency Owner");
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
      data-sidebar-variant={mobile ? "mobile" : "desktop"}
      className="amrit-owner-sidebar jv-owner-sidebar relative flex h-full w-full min-h-0 max-w-full flex-col overflow-hidden border-r border-indigo-500/15 bg-gradient-to-b from-[#0E1019] via-[#131624] to-[#0B0D14] text-slate-300 antialiased"
    >
      <style>{SIDEBAR_DESIGN_CSS}</style>

      {/* OWNER NAME AND NAVIGATION CONTROLS */}
      <div className="jv-owner-header relative shrink-0">
        {mobile ? (
          <Link
            to="/dashboard"
            onClick={onNavigate}
            aria-label={[displayName, t("Go to Dashboard")].join(" | ")}
            title={displayName}
            className="jv-owner-identity-link focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <strong className="jv-owner-name" title={displayName}>{displayName}</strong>
            <small className="jv-owner-role">{t(ownerRole || "Agency Owner")}</small>
          </Link>
        ) : (
          <Link to="/dashboard" onClick={onNavigate}
            aria-label={"JalVyapar by Amrit Jal | " + t("Go to Dashboard")}
            title="JalVyapar by Amrit Jal"
            className="jv-owner-identity-link jv-owner-brand-link focus-visible:outline-2 focus-visible:outline-indigo-500">
            <img src="/jalvyapar-logo-dark.svg" alt="JalVyapar by Amrit Jal" width="675" height="232" decoding="async" className="jv-owner-brand-logo"/>
          </Link>
        )}
        <div className="amrit-sidebar-action-controls flex shrink-0 items-center gap-1.5">
          {mobile && <span className="jv-owner-nav-caption">{t("Main navigation")}</span>}
          <button
            type="button"
            onClick={() => setEditOrder((prev) => !prev)}
            title={editOrder ? t("Done reordering") : t("Reorder menu")}
            aria-label={editOrder ? t("Done reordering") : t("Reorder menu")}
            aria-pressed={editOrder}
            className={`flex shrink-0 items-center justify-center rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-400/40 ${editOrder ? "border-indigo-400/60 bg-indigo-600 text-white" : "border-white/10 bg-white/[0.04] text-slate-400 hover:bg-white/[0.08]"}`}
          >
            <ArrowUpDown size={14} aria-hidden="true" />
          </button>
          {mobile && <button
            type="button"
            onClick={onNavigate}
            aria-label={t("Close navigation")}
            className="flex shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-slate-300 hover:bg-rose-500/20 hover:text-rose-300 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
          >
            <X size={16} aria-hidden="true" />
          </button>}
        </div>
      </div>

      {/* REORDER HELPER BAR */}
      {editOrder && (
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
        data-editing={editOrder ? "true" : "false"}
        className={`jv-owner-navigation min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-3.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] [scrollbar-color:#262b3d_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#262b3d] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1 ${
          "space-y-3 px-3"
        }`}
      >
        <NavLink
          to="/dashboard"
          end
          onClick={onNavigate}
          aria-label={t("Dashboard")}
          title={t("Dashboard")}
          className="jv-owner-dashboard-link focus-visible:outline-2 focus-visible:outline-indigo-500"
        >
          <LayoutDashboard size={18} aria-hidden="true"/>
          <span>{t("Dashboard")}</span>
          <ChevronRight size={14} aria-hidden="true"/>
        </NavLink>

        {groups.map((group, groupIndex) => {
          const headingId = `sidebar-group-${group.id}`;

          return (
            <section key={group.id} className="jv-owner-group" data-group={group.id} aria-labelledby={headingId}>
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
                      {editOrder ? (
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
                          aria-label={t(label)+(featureAccess.canAccess(path)?"":" · "+t("Premium plan required"))}
                          data-feature-locked={!featureAccess.canAccess(path)}
                          className={({ isActive }) =>
                            `sidebar-menu-item group relative flex min-h-[38px] items-center rounded-xl transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none focus:ring-2 focus:ring-indigo-400/40 ${
                              "py-1.5 text-[12.5px] font-semibold"
                            } ${
                              isActive
                                ? "jv-owner-active"
                                : "text-slate-300/85"
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>


                              <span
                                aria-hidden="true"
                                className={`relative flex shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${
                                  "sidebar-menu-icon"
                                } ${
                                  isActive ? "jv-owner-selected-icon" : "jv-owner-group-icon"
                                }`}
                              >
                                <Icon
                                  size={17}
                                  strokeWidth={2.1}
                                />


                              </span>

                              {/* Menu label and unread count */}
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

                                {featureAccess.canAccess(path) ? <ChevronRight size={14} aria-hidden="true" className="jv-owner-chevron ml-1 shrink-0"/> : <LockKeyhole size={14} aria-hidden="true" className="ml-1 shrink-0 text-amber-500"/>}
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
        className={`jv-owner-footer shrink-0 border-t border-white/[0.07] bg-black/25 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          "p-3"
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

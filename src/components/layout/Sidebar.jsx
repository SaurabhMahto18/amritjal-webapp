import { NavLink } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";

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
  LayoutDashboard,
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
} from "lucide-react";

const STORAGE_KEY = "amrit_jal_sidebar_order_v2";

// Consolidated into 4 high-priority groups
const DEFAULT_GROUPS = [
  {
    id: "operations",
    title: "Daily Operations",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, end: true },
      { label: "Deliveries", path: "/deliveries", icon: Truck, end: true },
      { label: "Bulk Delivery", path: "/deliveries/bulk", icon: ClipboardList, end: true },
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
    ],
  },
  {
    id: "finance",
    title: "Finance & Reports",
    items: [
      { label: "Customer Payments", path: "/payments", icon: CreditCard },
      { label: "Ledger", path: "/ledger", icon: BookOpen },
      { label: "Expenses", path: "/expenses", icon: Receipt },
      { label: "Invoices", path: "/invoices", icon: FileText },
      { label: "Wallet Transactions", path: "/wallet-transactions", icon: Wallet },
      { label: "Employee Payments", path: "/employee-payments", icon: Wallet },
      { label: "Monthly Card", path: "/monthly-card", icon: FileSpreadsheet },
      { label: "Reports", path: "/reports", icon: BarChart3, end: true },
      { label: "Bulk Report", path: "/reports/bulk", icon: ClipboardList, end: true },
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
      { label: "Announcement Centre", path: "/announcements", icon: Megaphone },
      { label: "My Shop", path: "/settings", icon: Settings, end: true },
    ],
  },
];

function applySavedOrder(savedOrder) {
  if (!savedOrder || !Array.isArray(savedOrder.groupIds)) return DEFAULT_GROUPS;

  const groupMap = new Map(DEFAULT_GROUPS.map((g) => [g.id, g]));
  const orderedGroupIds = [
    ...savedOrder.groupIds.filter((id) => groupMap.has(id)),
    ...DEFAULT_GROUPS.map((g) => g.id).filter((id) => !savedOrder.groupIds.includes(id)),
  ];

  return orderedGroupIds.map((groupId) => {
    const group = groupMap.get(groupId);
    const savedPaths = savedOrder.itemsByGroup?.[groupId];
    if (!Array.isArray(savedPaths)) return group;

    const itemMap = new Map(group.items.map((item) => [item.path, item]));
    const orderedPaths = [
      ...savedPaths.filter((p) => itemMap.has(p)),
      ...group.items.map((item) => item.path).filter((p) => !savedPaths.includes(p)),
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

function Sidebar({ onNavigate, onLogout }) {
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [editOrder, setEditOrder] = useState(false);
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

  const moveGroup = (groupIndex, direction) => {
    persistOrder(moveArrayItem(groups, groupIndex, direction));
  };

  const moveItem = (groupIndex, itemIndex, direction) => {
    const nextGroups = groups.map((group, idx) =>
      idx === groupIndex
        ? { ...group, items: moveArrayItem(group.items, itemIndex, direction) }
        : group
    );
    persistOrder(nextGroups);
  };

  const resetOrder = () => {
    setGroups(DEFAULT_GROUPS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const loadUnreadCount = useCallback(async () => {
    try {
      const businessId = await getActiveBusinessId();
      const count = await getUnreadAnnouncementCount(businessId);
      setUnreadAnnouncements(count);
    } catch (error) {
      console.error("Unable to load announcement count:", error);
    }
  }, []);

  useEffect(() => {
    loadUnreadCount();
    const handleAnnouncementUpdate = () => loadUnreadCount();
    window.addEventListener("amrit-jal-announcements-updated", handleAnnouncementUpdate);
    return () =>
      window.removeEventListener("amrit-jal-announcements-updated", handleAnnouncementUpdate);
  }, [loadUnreadCount]);

  return (
    <aside className="flex h-full min-h-0 w-[264px] max-w-full flex-col overflow-hidden border-r border-white/10 bg-[#161822] text-slate-300 antialiased">
      {/* BRAND HEADER */}
      <div className="flex shrink-0 items-center gap-2.5 border-b border-white/10 px-4 py-3.5">
        <div className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30 ring-1 ring-inset ring-indigo-400/30">
          <Droplets size={19} strokeWidth={2.2} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold tracking-tight text-white">
            Amrit Jal
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300/80">
            Business Suite
          </p>
        </div>

        {/* REORDER TOGGLE */}
        <button
          type="button"
          onClick={() => setEditOrder((prev) => !prev)}
          title={editOrder ? "Done reordering" : "Reorder menu"}
          aria-label={editOrder ? "Done reordering" : "Reorder menu"}
          className={`flex size-8 shrink-0 items-center justify-center rounded-lg border transition ${
            editOrder
              ? "border-indigo-400 bg-indigo-600 text-white"
              : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
          }`}
        >
          <ArrowUpDown size={14} />
        </button>

        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={16} />
        </button>
      </div>

      {/* REORDER HELPER BAR */}
      {editOrder && (
        <div className="flex shrink-0 items-center justify-between border-b border-indigo-500/20 bg-indigo-600/15 px-3.5 py-2 text-[11px]">
          <span className="font-semibold text-indigo-200">
            Move groups & items
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetOrder}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300 hover:text-white"
            >
              <RotateCcw size={11} />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setEditOrder(false)}
              className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-indigo-500"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* SCROLLABLE NAVIGATION */}
      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3.5 [scrollbar-color:#2e3244_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#2e3244] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar]:w-1"
      >
        {groups.map((group, groupIndex) => (
          <section key={group.id}>
            <div className="mb-1.5 flex items-center gap-2 px-2.5">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-slate-500">
                {group.title}
              </span>
              <span className="h-px flex-1 bg-white/[0.06]" />

              {editOrder && (
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={groupIndex === 0}
                    onClick={() => moveGroup(groupIndex, -1)}
                    aria-label={`Move ${group.title} section up`}
                    className="flex size-5 items-center justify-center rounded bg-white/10 text-slate-300 hover:bg-indigo-600 hover:text-white disabled:opacity-25"
                  >
                    <ArrowUp size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={groupIndex === groups.length - 1}
                    onClick={() => moveGroup(groupIndex, 1)}
                    aria-label={`Move ${group.title} section down`}
                    className="flex size-5 items-center justify-center rounded bg-white/10 text-slate-300 hover:bg-indigo-600 hover:text-white disabled:opacity-25"
                  >
                    <ArrowDown size={11} />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-0.5">
              {group.items.map(({ label, path, icon: Icon, end }, itemIndex) =>
                editOrder ? (
                  <div
                    key={path}
                    className="flex min-h-[38px] items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12.5px] font-medium text-slate-200"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/5 text-indigo-300">
                      <Icon size={15} strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={itemIndex === 0}
                        onClick={() => moveItem(groupIndex, itemIndex, -1)}
                        aria-label={`Move ${label} up`}
                        className="flex size-6 items-center justify-center rounded-md bg-white/10 text-slate-300 hover:bg-indigo-600 hover:text-white disabled:opacity-25"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={itemIndex === group.items.length - 1}
                        onClick={() => moveItem(groupIndex, itemIndex, 1)}
                        aria-label={`Move ${label} down`}
                        className="flex size-6 items-center justify-center rounded-md bg-white/10 text-slate-300 hover:bg-indigo-600 hover:text-white disabled:opacity-25"
                      >
                        <ArrowDown size={12} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <NavLink
                    key={path}
                    to={path}
                    end={Boolean(end)}
                    onClick={onNavigate}
                    title={label}
                    className={({ isActive }) =>
                      `group relative flex min-h-[38px] items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.5px] font-medium transition-all duration-150 ${
                        isActive
                          ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/25"
                          : "text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span
                          className={`flex size-7 shrink-0 items-center justify-center rounded-lg transition ${
                            isActive
                              ? "bg-white/15 text-white"
                              : "text-slate-500 group-hover:bg-white/[0.06] group-hover:text-indigo-300"
                          }`}
                        >
                          <Icon size={15} strokeWidth={2} />
                        </span>

                        <span className="min-w-0 flex-1 truncate">{label}</span>

                        {path === "/announcements" && unreadAnnouncements > 0 && (
                          <span
                            aria-label={`${unreadAnnouncements} unread announcements`}
                            className={`flex h-4.5 min-w-[18px] shrink-0 items-center justify-center rounded-full px-1 text-[9.5px] font-extrabold tabular-nums ${
                              isActive
                                ? "bg-amber-400 text-[#161822]"
                                : "bg-rose-500 text-white"
                            }`}
                          >
                            {unreadAnnouncements > 99 ? "99+" : unreadAnnouncements}
                          </span>
                        )}

                        {isActive && (
                          <ChevronRight size={13} className="shrink-0 text-indigo-200" />
                        )}
                      </>
                    )}
                  </NavLink>
                )
              )}
            </div>
          </section>
        ))}
      </nav>

      {/* COMPACT FOOTER */}
      <div className="shrink-0 border-t border-white/10 bg-black/20 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="group flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-xs font-semibold text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-white/5 text-slate-400 transition group-hover:bg-rose-500/20 group-hover:text-rose-300">
            <LogOut size={14} />
          </span>
          <span className="flex-1 text-left">Sign out</span>
          <span className="text-[9.5px] font-medium text-slate-600">v1.0</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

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
} from "lucide-react";

// Keep route definitions aligned with the existing application router.
const navigationGroups = [
  {
    title: "Workspace",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, end: true },
    ],
  },
  {
    title: "Customers",
    items: [
      { label: "Customers", path: "/customers", icon: UserRound },
      { label: "Customer Groups", path: "/groups", icon: Users },
    ],
  },
  {
    title: "Daily Operations",
    items: [
      { label: "Jar Management", path: "/jars", icon: Package },
      { label: "Products", path: "/products", icon: Box },
      { label: "Deliveries", path: "/deliveries", icon: Truck, end: true },
      { label: "Bulk Delivery", path: "/deliveries/bulk", icon: ClipboardList, end: true },
      { label: "Routes", path: "/routes", icon: Route },
      { label: "Events", path: "/events", icon: CalendarDays },
    ],
  },
  {
    title: "Finance",
    items: [
      { label: "Customer Payments", path: "/payments", icon: CreditCard },
      { label: "Ledger", path: "/ledger", icon: BookOpen },
      { label: "Invoices", path: "/invoices", icon: FileText },
      { label: "Expenses", path: "/expenses", icon: Receipt },
      { label: "Wallet Transactions", path: "/wallet-transactions", icon: Wallet },
      { label: "Employee Payments", path: "/employee-payments", icon: Wallet },
      { label: "Monthly Card", path: "/monthly-card", icon: FileSpreadsheet },
      { label: "Subscription", path: "/subscription", icon: CreditCard },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports", path: "/reports", icon: BarChart3, end: true },
      { label: "Bulk Report", path: "/reports/bulk", icon: ClipboardList, end: true },
    ],
  },
  {
    title: "People",
    items: [{ label: "Employees", path: "/employees", icon: UserRoundCog }],
  },
  {
    title: "Communication",
    items: [
      { label: "Support & Complaints", path: "/support", icon: Headphones },
      { label: "SMS Center", path: "/sms", icon: MessageSquare },
      { label: "WhatsApp Center", path: "/whatsapp", icon: MessageCircle },
      { label: "Announcement Centre", path: "/announcements", icon: Megaphone },
    ],
  },
  {
    title: "Preferences",
    items: [{ label: "My Shop", path: "/settings", icon: Settings, end: true }],
  },
];

function Sidebar({ onNavigate, onLogout }) {
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);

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
    return () => window.removeEventListener("amrit-jal-announcements-updated", handleAnnouncementUpdate);
  }, [loadUnreadCount]);

  return (
    <aside className="aj-sidebar flex h-full min-h-0 w-[264px] max-w-full flex-col overflow-hidden text-slate-200">
      <div className="relative flex shrink-0 items-center gap-3 px-5 pb-5 pt-6">
        <div className="absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-cyan-400/50 via-white/10 to-transparent" />
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 to-teal-500 text-[#062632] shadow-[0_8px_24px_rgba(20,184,166,0.22)]">
          <Droplets size={23} strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold tracking-[-0.035em] text-white">Amrit Jal</p>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-cyan-200/65">Business Suite</p>
        </div>
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="ml-auto rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={19} />
        </button>
      </div>

      <nav aria-label="Main navigation" className="aj-sidebar-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-3.5 py-5">
        {navigationGroups.map((group, groupIndex) => (
          <section key={group.title}>
            <div className="mb-2 flex items-center gap-2 px-2">
              <span className="text-[9px] font-bold uppercase tracking-[0.19em] text-slate-500">{group.title}</span>
              {groupIndex === 0 && <span className="h-px flex-1 bg-white/[0.07]" />}
            </div>
            <div className="space-y-1">
              {group.items.map(({ label, path, icon: Icon, end }) => (
                <NavLink
                  key={path}
                  to={path}
                  end={Boolean(end)}
                  onClick={onNavigate}
                  title={label}
                  className={({ isActive }) =>
                    `aj-nav-item group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-[12.5px] font-medium tracking-[-0.01em] transition-all duration-200 ${
                      isActive
                        ? "is-active bg-gradient-to-r from-[#123E4A] to-[#123441] text-white shadow-[inset_0_0_0_1px_rgba(94,234,212,0.13),0_5px_16px_rgba(0,0,0,0.12)]"
                        : "text-slate-400 hover:bg-white/[0.055] hover:text-slate-100"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className={`flex size-[30px] shrink-0 items-center justify-center rounded-[10px] transition ${isActive ? "bg-cyan-300/10 text-cyan-200" : "text-slate-500 group-hover:bg-white/[0.06] group-hover:text-cyan-200"}`}>
                        <Icon size={16} strokeWidth={1.85} />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {path === "/announcements" && unreadAnnouncements > 0 && (
                        <span className="flex h-[19px] min-w-[19px] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white shadow-sm" aria-label={`${unreadAnnouncements} unread announcements`}>
                          {unreadAnnouncements > 99 ? "99+" : unreadAnnouncements}
                        </span>
                      )}
                      {isActive && <ChevronRight size={14} className="shrink-0 text-cyan-200/70" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </section>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/[0.07] bg-[#071522]/80 p-3.5">
        <button
          type="button"
          onClick={onLogout}
          className="group flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-[12px] font-semibold text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
        >
          <span className="flex size-[30px] items-center justify-center rounded-[10px] text-slate-500 transition group-hover:bg-rose-500/10 group-hover:text-rose-300">
            <LogOut size={16} />
          </span>
          Sign out
        </button>
        <div className="mt-3 flex items-center justify-between px-3">
          <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-600">Amrit Jal</span>
          <span className="text-[9px] font-medium text-slate-600">v1.0</span>
        </div>
      </div>

      <style>{`
        .aj-sidebar {
          background: radial-gradient(ellipse at 8% 0%, rgba(19, 112, 126, .20), transparent 34%), linear-gradient(180deg, #0B1B2A 0%, #091725 54%, #071522 100%);
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          -webkit-font-smoothing: antialiased;
          text-rendering: optimizeLegibility;
        }
        .aj-sidebar-scroll { scrollbar-width: thin; scrollbar-color: #294353 transparent; }
        .aj-sidebar-scroll::-webkit-scrollbar { width: 4px; }
        .aj-sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
        .aj-sidebar-scroll::-webkit-scrollbar-thumb { background: #294353; border-radius: 20px; }
        .aj-sidebar-scroll::-webkit-scrollbar-thumb:hover { background: #3C6475; }
        .aj-nav-item.is-active::before { content: ""; position: absolute; left: -1px; top: 10px; bottom: 10px; width: 2px; border-radius: 0 4px 4px 0; background: #5EEAD4; }
      `}</style>
    </aside>
  );
}

export default Sidebar;

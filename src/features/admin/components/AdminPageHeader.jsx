import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardCheck,
  Building2,
  Gem,
  CreditCard,
  Package,
  RefreshCw,
  Headset,
  History,
  Users,
  SlidersHorizontal,
  Megaphone,
  Settings,
  ArrowLeft,
  ShieldCheck,
  Menu,
} from "lucide-react";

const ROUTE_META = [
  {
    match: "/admin/dashboard",
    title: "Command Dashboard",
    subtitle: "Platform-wide telemetry, revenue & growth",
    icon: LayoutDashboard,
  },
  {
    match: "/admin/registration-requests",
    title: "Registration Requests",
    subtitle: "Verify & approve incoming business onboardings",
    icon: ClipboardCheck,
  },
  {
    match: "/admin/businesses/",
    title: "Business Inspector",
    subtitle: "Account profile, subscription & usage limits",
    icon: Building2,
  },
  {
    match: "/admin/businesses",
    title: "Registered Businesses",
    subtitle: "Directory, status controls & account limits",
    icon: Building2,
  },
  {
    match: "/admin/subscriptions",
    title: "Subscriptions",
    subtitle: "Active plans, trials & override grants",
    icon: Gem,
  },
  {
    match: "/admin/revenue/new",
    title: "Record Payment",
    subtitle: "Log manual subscription collection",
    icon: CreditCard,
  },
  {
    match: "/admin/revenue",
    title: "Revenue & Payments",
    subtitle: "Platform collections & payment ledger",
    icon: CreditCard,
  },
  {
    match: "/admin/plans",
    title: "Subscription Plans",
    subtitle: "Pricing tiers, billing cycles & customer caps",
    icon: Package,
  },
  {
    match: "/admin/renewals",
    title: "Renewals Queue",
    subtitle: "Upcoming expirations & renewal activations",
    icon: RefreshCw,
  },
  {
    match: "/admin/support-tickets",
    title: "Support Desk",
    subtitle: "Business escalations & ticket resolution",
    icon: Headset,
  },
  {
    match: "/admin/activity-logs",
    title: "Audit & Activity Logs",
    subtitle: "Immutable admin actions & database trail",
    icon: History,
  },
  {
    match: "/admin/users",
    title: "Platform Operators",
    subtitle: "Administrator accounts & access roles",
    icon: Users,
  },
  {
    match: "/admin/configuration",
    title: "System Configuration",
    subtitle: "Global platform rules, GST & maintenance",
    icon: SlidersHorizontal,
  },
  {
    match: "/admin/announcements",
    title: "Broadcast Centre",
    subtitle: "Publish announcements across businesses",
    icon: Megaphone,
  },
  {
    match: "/admin/settings",
    title: "Console Settings",
    subtitle: "Security & administrator preferences",
    icon: Settings,
  },
];

export default function AdminPageHeader({
  title,
  subtitle,
  icon: CustomIcon,
  badge,
  showBack = false,
  backTo,
  onOpenMenu,
  actions,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const routeMeta = useMemo(() => {
    return (
      ROUTE_META.find(
        (item) =>
          location.pathname === item.match ||
          location.pathname.startsWith(item.match)
      ) || {
        title: "Super Admin",
        subtitle: "JalVyapar Platform Control",
        icon: ShieldCheck,
      }
    );
  }, [location.pathname]);

  const resolvedTitle = title || routeMeta.title;
  const resolvedSubtitle = subtitle ?? routeMeta.subtitle;
  const Icon = CustomIcon || routeMeta.icon;

  return (
    <header className="amrit-admin-page-header mb-2 flex items-center justify-between gap-2.5 rounded-2xl border border-slate-800 bg-[#090D16] px-3 py-2.5 text-white shadow-lg shadow-slate-950/15 transition-all sm:mb-3 sm:px-4 sm:py-3">
      {/* LEFT: MOBILE MENU + BACK + EMERALD ICON + DYNAMIC TITLE */}
      <div className="flex min-w-0 items-center gap-2.5">
        {onOpenMenu && (
          <button
            type="button"
            onClick={onOpenMenu}
            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 transition hover:border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-300 active:scale-95 lg:hidden"
            aria-label={amritStaticT("Open navigation")}
          >
            <Menu size={17} />
          </button>
        )}

        {showBack && (
          <button
            type="button"
            onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
            aria-label={amritStaticT("Go back")}
            className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
          >
            <ArrowLeft size={16} />
          </button>
        )}

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/25">
          <Icon size={17} strokeWidth={2.3} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
              {resolvedTitle}
            </h1>

            {badge && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
                {badge}
              </span>
            )}
          </div>

          {resolvedSubtitle && (
            <p className="hidden truncate text-[11px] text-slate-400 sm:block">
              {resolvedSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* RIGHT: STATUS / ACTIONS */}
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

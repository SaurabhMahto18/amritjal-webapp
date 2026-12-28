import LanguageToggle from "../common/LanguageToggle";
import ThemeToggle from "../common/ThemeToggle";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  LogOut,
  Menu,
  UserRound,
  ShieldCheck,
  Building2,
  ArrowUpRight,
  Sparkles,
  ArrowLeft,
  CalendarDays,
  CreditCard,
  Settings,
  ChevronRight,
} from "lucide-react";

function getInitials(value = "") {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "AJ";
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default function Topbar({
  pageTitle = "Dashboard",
  translatePageTitle = true,
  agencyName = "Amrit Jal Agency",
  userName = "User",
  userRole = "Agency Owner",
  businessLogo = "",
  profileLoading = false,
  showBack = false,
  onBack,
  onOpenMenu,
  onProfile,
  onLogout,
}) {
  const { t, locale, pageTitle: localizeTitle } = useLanguage();
  const localizedTitle = translatePageTitle ? localizeTitle(pageTitle) : pageTitle;
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const isNotDashboard =
    showBack || String(pageTitle).trim().toLowerCase() !== "dashboard";

  const formattedDate = new Date().toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleProfile = () => {
    setProfileOpen(false);
    onProfile?.();
  };

  const handleLogout = () => {
    setProfileOpen(false);
    onLogout?.();
  };

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  };

  return (
    <header className="amrit-owner-topbar sticky top-0 z-30 block w-full px-3 pt-2.5 sm:px-0 sm:pt-0 print:hidden">
      {/* MAIN WRAPPER: Mobile par All-Side Rounded Floating Card, Desktop par Sleek Frosted Bar */}
      <div className="amrit-owner-topbar-surface relative rounded-[24px] border border-white/10 bg-gradient-to-r from-[#151722] via-[#1D2032] to-[#151722] text-white shadow-[0_14px_32px_-8px_rgba(22,24,34,0.42),0_0_0_1px_rgba(255,255,255,0.05)_inset] backdrop-blur-xl sm:rounded-none sm:border-x-0 sm:border-t-0 sm:border-b sm:border-slate-200/80 sm:bg-white/90 sm:bg-none sm:text-slate-900 sm:shadow-[0_4px_20px_-4px_rgba(15,23,42,0.05)]">
        {/* Subtle Mobile Top Inner Glow */}
        <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent sm:hidden" />

        <div className="flex min-h-[64px] items-center justify-between gap-2 px-3 py-2 sm:min-h-[70px] sm:gap-4 sm:px-6 sm:py-2.5 lg:px-8">
          {/* LEFT: BACK BTN + MENU BTN + BREADCRUMB / TITLE */}
          <div className="flex min-w-0 flex-1 items-center">
            {/* SMOOTH SLIDE-IN BACK BUTTON */}
            <div
              className={`shrink-0 transition-all duration-200 ease-out ${
                isNotDashboard
                  ? "mr-2 w-9.5 scale-100 opacity-100 sm:mr-3 sm:w-9.5"
                  : "pointer-events-none mr-0 w-0 scale-90 overflow-hidden opacity-0"
              }`}
            >
              <button
                type="button"
                onClick={handleBackClick}
                aria-label={t("Go back")}
                title={t("Go back")}
                tabIndex={isNotDashboard ? 0 : -1}
                className="amrit-owner-topbar-control flex size-9.5 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-slate-100 transition hover:bg-white/15 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 sm:rounded-xl sm:border-slate-200/90 sm:bg-[#FAF8F5] sm:text-slate-700 sm:hover:border-indigo-300 sm:hover:bg-indigo-50 sm:hover:text-indigo-600"
              >
                <ArrowLeft size={17} strokeWidth={2.2} />
              </button>
            </div>

            {/* THREE-BAR MENU BUTTON (MOBILE / TABLET) */}
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label={t("Open navigation")}
              className="amrit-owner-topbar-control mr-2.5 flex size-9.5 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] text-slate-100 transition hover:bg-white/15 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 sm:mr-3 sm:rounded-xl sm:border-slate-200/90 sm:bg-[#FAF8F5] sm:text-slate-700 sm:hover:border-indigo-300 sm:hover:bg-indigo-50 sm:hover:text-indigo-600 lg:hidden"
            >
              <Menu size={18} strokeWidth={2.1} />
            </button>

            {/* REDESIGNED DESKTOP SECTION ICON BADGE */}
            <div className="mr-3.5 hidden size-10 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-[#FAF8F5] text-indigo-600 shadow-2xs md:flex">
              <Building2 size={18} strokeWidth={2.1} />
            </div>

            {/* MOBILE FLOATING TITLE & PILL SUBTITLE */}
            <div className="min-w-0 flex-1 pr-1 sm:hidden">
              <div className="flex items-center gap-1.5">
                <h1 className="amrit-owner-topbar-title truncate text-[14px] font-extrabold tracking-tight text-white">
                  {isNotDashboard ? localizedTitle : agencyName}
                </h1>
                <span className="relative flex size-2 shrink-0">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                </span>
              </div>

              <div className="amrit-owner-topbar-meta mt-0.5 flex items-center gap-1.5 text-[10.5px] font-medium text-slate-300/80">
                {isNotDashboard ? (
                  <span className="amrit-owner-topbar-business truncate text-indigo-300/90">{agencyName}</span>
                ) : (
                  <span className="inline-flex items-center gap-1 truncate">
                    <CalendarDays size={10} className="shrink-0 text-indigo-400" />
                    <span>{formattedDate}</span>
                  </span>
                )}
              </div>
            </div>

            {/* REDESIGNED DESKTOP BREADCRUMB & PAGE TITLE */}
            <div className="hidden min-w-0 flex-1 sm:block">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
                <span className="max-w-[240px] truncate font-bold text-indigo-600">
                  {agencyName}
                </span>
                <ChevronRight size={12} className="shrink-0 text-slate-300" />
                <span className="rounded-md bg-[#FAF8F5] px-1.5 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200/70">
                  {t("Workspace")}
                </span>
              </div>

              <h1 className="mt-0.5 truncate text-[20px] font-black leading-tight tracking-tight text-[#161822] lg:text-[22px]">
                {localizedTitle}
              </h1>
            </div>
          </div>

          {/* RIGHT: DATE + STATUS PILL + ACCOUNT TRIGGER */}
          <div className="flex shrink-0 items-center gap-2.5">
            {/* DESKTOP DATE & ONLINE CAPSULE */}
            <div className="hidden items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#FAF8F5] px-3 py-1.5 xl:flex">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <CalendarDays size={13} className="text-indigo-600" />
                {formattedDate}
              </span>
              <span className="h-3.5 w-px bg-slate-200" />
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                </span>
                {t("Live")}
              </span>
            </div>

            {/* ACCOUNT TRIGGER */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-label={t("Open account menu")}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className={`amrit-owner-topbar-control amrit-owner-account-trigger group flex items-center text-left transition active:scale-95 sm:active:scale-100 ${
                  profileOpen
                    ? "rounded-2xl border border-indigo-500 bg-indigo-600 p-0 text-white shadow-sm sm:gap-2.5 sm:py-1.5 sm:pl-1.5 sm:pr-3"
                    : "rounded-2xl border border-white/15 bg-white/[0.08] p-0 text-slate-100 hover:bg-white/15 sm:gap-2.5 sm:border-slate-200/90 sm:bg-[#FAF8F5] sm:py-1.5 sm:pl-1.5 sm:pr-3 sm:text-slate-900 sm:hover:border-indigo-300 sm:hover:bg-white sm:hover:shadow-2xs"
                }`}
              >
                {/* Mobile Avatar / Logo */}
                <span className="flex size-9.5 items-center justify-center overflow-hidden rounded-full text-xs font-extrabold sm:hidden">
                  {profileLoading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  ) : businessLogo ? (
                    <img
                      src={businessLogo}
                      alt=""
                      className="amrit-business-logo size-full rounded-full bg-white object-contain"
                    />
                  ) : (
                    <UserRound size={17} strokeWidth={2.1} />
                  )}
                </span>

                {/* Desktop Avatar / Logo */}
                <span
                  className={`hidden size-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-extrabold tracking-wide ring-1 transition sm:flex ${
                    profileOpen
                      ? "bg-white text-indigo-600 ring-white/40"
                      : "bg-white text-indigo-700 ring-slate-200/80"
                  }`}
                >
                  {profileLoading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  ) : businessLogo ? (
                    <img
                      src={businessLogo}
                      alt={`${agencyName} logo`}
                      className="amrit-business-logo size-full rounded-full bg-white object-contain"
                    />
                  ) : (
                    getInitials(userName)
                  )}
                </span>

                {/* Desktop Name & Role */}
                <span className="hidden min-w-0 sm:block">
                  <span
                    className={`block max-w-[140px] truncate text-xs font-extrabold leading-tight ${
                      profileOpen ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {userName}
                  </span>
                  <span
                    className={`mt-0.5 block max-w-[140px] truncate text-[10px] font-semibold ${
                      profileOpen ? "text-indigo-100" : "text-slate-500"
                    }`}
                  >
                    {t(userRole)}
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden transition duration-200 sm:block ${
                    profileOpen
                      ? "rotate-180 text-white"
                      : "text-slate-400 group-hover:text-indigo-600"
                  }`}
                />
              </button>

              {/* REDESIGNED ACCOUNT DROPDOWN POPOVER */}
              {profileOpen && (
                <div
                  role="menu"
                  className="amrit-owner-account-menu absolute right-0 top-full z-50 mt-2.5 w-[min(315px,calc(100vw-24px))] overflow-hidden rounded-[26px] border border-slate-200/90 bg-white text-slate-900 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.24)]"
                >
                  {/* SOFT GRADIENT HEADER CARD */}
                  <div className="relative border-b border-slate-100 bg-gradient-to-br from-indigo-50/90 via-[#FAF8F5] to-white px-4 pb-4 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-full border border-indigo-100 bg-white text-sm font-black text-indigo-700 shadow-sm">
                        {businessLogo ? (
                          <img
                            src={businessLogo}
                            alt=""
                            className="amrit-business-logo size-full rounded-full bg-white object-contain"
                          />
                        ) : (
                          getInitials(userName)
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[9.5px] font-extrabold text-emerald-700 ring-1 ring-emerald-200/70">
                            <ShieldCheck size={10} /> {t("Verified")}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[15px] font-black tracking-tight text-[#161822]">
                          {userName}
                        </p>
                        <p className="truncate text-[11px] font-medium text-slate-500">
                          {agencyName}
                        </p>
                      </div>
                    </div>

                    {/* ROLE & WORKSPACE PILL STRIP */}
                    <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/90 px-3 py-1.5 text-[10.5px]">
                      <span className="font-semibold text-slate-400">{t("Account Role")}</span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-indigo-600">
                        <Sparkles size={11} />
                        {t(userRole)}
                      </span>
                    </div>
                  </div>

                  {/* ACTION MENU ITEMS */}
                  <div className="space-y-1.5 p-2.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <LanguageToggle compact className="min-w-0 flex-1" />
                      <ThemeToggle compact />
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleProfile}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200/70 bg-[#FAF8F5]/70 p-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/60"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80 transition group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600">
                        <UserRound size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-slate-900">
                          {t("My Profile & Shop")}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {t("Manage agency details & preferences")}
                        </p>
                      </div>

                      <ArrowUpRight
                        size={15}
                        className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-600"
                      />
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="group flex w-full items-center gap-3 rounded-2xl border border-transparent p-2.5 text-left transition hover:border-rose-200/80 hover:bg-rose-50/80"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition group-hover:bg-rose-600 group-hover:text-white">
                        <LogOut size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-rose-600">
                          {t("Sign Out")}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {t("Close active workspace session")}
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SUBTLE ACCENT LINE (DESKTOP ONLY) */}
      <div className="hidden h-[1.5px] bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent sm:block" />
    </header>
  );
}

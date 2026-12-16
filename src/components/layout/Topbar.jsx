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
  agencyName = "Amrit Jal Agency",
  userName = "User",
  userRole = "Agency Owner",
  businessLogo = "",
  profileLoading = false,
  onOpenMenu,
  onProfile,
  onLogout,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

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

  return (
    <header className="sticky top-0 z-30 hidden shadow-[0_8px_24px_-6px_rgba(22,24,34,0.10)] print:hidden sm:block">
      <div className="bg-white/95 backdrop-blur-xl">
        <div className="flex min-h-[72px] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
          {/* LEFT: EMBLEM + STACKED AGENCY & SECTION HEADER */}
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#faf8f5] text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 lg:hidden"
            >
              <Menu size={19} strokeWidth={2.1} />
            </button>

            {/* DECORATIVE SECTION ICON BADGE (DESKTOP) */}
            <div className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#161822] text-indigo-400 shadow-2xs ring-1 ring-inset ring-white/10 md:flex">
              <Building2 size={18} strokeWidth={2} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="max-w-[220px] truncate text-[11px] font-bold uppercase leading-normal tracking-wider text-indigo-600 sm:max-w-[300px]">
                  {agencyName}
                </span>
                <span className="hidden rounded bg-[#faf8f5] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500 ring-1 ring-inset ring-slate-200/80 sm:inline">
                  Workspace
                </span>
              </div>

              <h1 className="truncate pb-0.5 text-xl font-black leading-snug tracking-tight text-slate-900 sm:text-[23px]">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* RIGHT: STATUS INDICATOR + PILL ACCOUNT TRIGGER */}
          <div className="flex shrink-0 items-center gap-3">
            {/* LIVE BADGE */}
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-[#faf8f5] px-3 py-1.5 md:flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                Online
              </span>
            </div>

            {/* ACCOUNT PILL TRIGGER */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-label="Open account menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className={`group flex items-center gap-2.5 rounded-2xl border py-1.5 pl-1.5 pr-3 text-left transition ${
                  profileOpen
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                    : "border-slate-200/90 bg-[#faf8f5] text-slate-900 hover:border-indigo-300 hover:bg-white"
                }`}
              >
                <span
                  className={`flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xs font-extrabold tracking-wide transition ${
                    profileOpen
                      ? "bg-white text-indigo-600"
                      : "bg-[#161822] text-indigo-300"
                  }`}
                >
                  {profileLoading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  ) : businessLogo ? (
                    <img
                      src={businessLogo}
                      alt={`${agencyName} logo`}
                      className="size-full bg-white object-contain"
                    />
                  ) : (
                    getInitials(userName)
                  )}
                </span>

                <span className="hidden min-w-0 sm:block">
                  <span
                    className={`block max-w-[140px] truncate text-xs font-bold leading-tight ${
                      profileOpen ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {userName}
                  </span>
                  <span
                    className={`mt-0.5 block max-w-[140px] truncate text-[10px] font-medium ${
                      profileOpen ? "text-indigo-100" : "text-slate-500"
                    }`}
                  >
                    {userRole}
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`transition duration-200 ${
                    profileOpen
                      ? "rotate-180 text-white"
                      : "text-slate-400 group-hover:text-indigo-600"
                  }`}
                />
              </button>

              {/* REDESIGNED ACCOUNT DROPDOWN */}
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2.5 w-[min(300px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_60px_-15px_rgba(22,24,34,0.28)]"
                >
                  {/* CENTERED DARK SLATE IDENTITY BANNER */}
                  <div className="relative bg-[#161822] px-4 pb-4 pt-5 text-center text-white">
                    <div className="mx-auto flex size-13 items-center justify-center overflow-hidden rounded-2xl bg-indigo-600 text-sm font-black text-white shadow-md shadow-indigo-600/30 ring-2 ring-white/15">
                      {businessLogo ? (
                        <img
                          src={businessLogo}
                          alt=""
                          className="size-full bg-white object-contain"
                        />
                      ) : (
                        getInitials(userName)
                      )}
                    </div>

                    <p className="mt-2.5 truncate text-sm font-extrabold text-white">
                      {userName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {agencyName}
                    </p>
                  </div>

                  {/* 2-COLUMN ROLE & STATUS META GRID */}
                  <div className="grid grid-cols-2 divide-x divide-slate-200/80 border-b border-slate-200/80 bg-[#faf8f5]">
                    <div className="px-3 py-2.5 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        Role
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 truncate text-[11px] font-bold text-indigo-600">
                        <Sparkles size={11} className="shrink-0" />
                        <span className="truncate">{userRole}</span>
                      </p>
                    </div>

                    <div className="px-3 py-2.5 text-center">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        Security
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                        <ShieldCheck size={12} className="shrink-0" />
                        <span>Verified</span>
                      </p>
                    </div>
                  </div>

                  {/* ACTION CARDS */}
                  <div className="space-y-1.5 p-2.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleProfile}
                      className="group flex w-full items-center gap-3 rounded-xl border border-slate-200/70 bg-[#faf8f5]/60 p-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/70"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-inset ring-slate-200/80 transition group-hover:bg-indigo-600 group-hover:text-white group-hover:ring-indigo-600">
                        <UserRound size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900">
                          My Profile & Shop
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Manage account & agency details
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
                      className="group flex w-full items-center gap-3 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-rose-200/80 hover:bg-rose-50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition group-hover:bg-rose-600 group-hover:text-white">
                        <LogOut size={16} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-rose-600">
                          Sign Out
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Close active workspace session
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

      {/* COLORED INDIGO BOTTOM UNDERLINE */}
      <div className="h-[2px] bg-gradient-to-r from-indigo-600/20 via-indigo-600 to-indigo-600/20" />
    </header>
  );
}

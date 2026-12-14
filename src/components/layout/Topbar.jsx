
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  LogOut,
  Menu,
  Settings2,
  UserRound,
  ShieldCheck,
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
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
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
    <header className="sticky top-0 z-30 hidden print:hidden sm:block">
      <div className="border-b border-slate-200/80 bg-white/95 shadow-[0_4px_18px_rgba(15,23,42,0.025)] backdrop-blur-xl">
        <div className="flex min-h-[72px] items-center justify-between gap-3 px-3.5 sm:px-6 lg:px-8">
          {/* Left Section */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-100 lg:hidden"
            >
              <Menu size={19} strokeWidth={2} />
            </button>

            <div className="min-w-0">
              <div className="mb-1 flex min-w-0 items-center gap-2">
                <span className="hidden rounded-md bg-teal-50 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-teal-700 sm:inline-flex">
                  Workspace
                </span>

                <span className="hidden size-1 rounded-full bg-slate-300 sm:block" />

                <span className="max-w-[48vw] truncate text-[11px] font-medium text-slate-500 sm:max-w-[260px]">
                  {agencyName}
                </span>
              </div>

              <h1 className="truncate text-[18px] font-bold leading-tight tracking-[-0.04em] text-slate-900 sm:text-[21px]">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-4">
            {/* Active Status */}
            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/80 px-3 py-1.5 md:flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-40" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>

              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-emerald-700">
                Active
              </span>
            </div>

            <span className="hidden h-8 w-px bg-slate-200 sm:block" />

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                aria-label="Open account menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-2 rounded-xl p-1.5 text-left transition ${
                  profileOpen
                    ? "bg-teal-50 ring-1 ring-teal-100"
                    : "hover:bg-slate-50"
                }`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#DDF7F2] to-[#BDEAE3] text-[11px] font-extrabold tracking-wide text-[#087C78] ring-1 ring-teal-700/10 sm:size-10">
                  {profileLoading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-teal-700/20 border-t-teal-700" />
                  ) : businessLogo ? (
                    <img
                      src={businessLogo}
                      alt={`${agencyName} logo`}
                      className="size-full object-contain"
                    />
                  ) : (
                    getInitials(userName)
                  )}
                </span>

                <span className="hidden min-w-0 sm:block">
                  <span className="block max-w-[145px] truncate text-[12px] font-bold leading-4 text-slate-800">
                    {userName}
                  </span>

                  <span className="mt-0.5 block max-w-[145px] truncate text-[10px] font-medium text-slate-500">
                    {userRole}
                  </span>
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden text-slate-400 transition duration-200 sm:block ${
                    profileOpen ? "rotate-180 text-teal-700" : ""
                  }`}
                />
              </button>

              {/* Dropdown */}
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-3 w-[min(292px,calc(100vw-24px))] overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_24px_65px_-22px_rgba(15,23,42,0.32)]"
                >
                  {/* Profile Header */}
                  <div className="relative overflow-hidden bg-[#0B1B2D] px-4 pb-4 pt-4 text-white">
                    <div className="pointer-events-none absolute -right-8 -top-10 size-32 rounded-full border-[18px] border-teal-300/10" />

                    <div className="pointer-events-none absolute -bottom-12 right-14 size-28 rounded-full bg-teal-400/10 blur-2xl" />

                    <div className="relative flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-white/10 text-xs font-bold text-teal-100">
                        {businessLogo ? (
                          <img
                            src={businessLogo}
                            alt=""
                            className="size-full object-contain"
                          />
                        ) : (
                          getInitials(userName)
                        )}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-white">
                          {userName}
                        </span>

                        <span className="mt-1 block truncate text-[11px] text-slate-300">
                          {agencyName}
                        </span>
                      </span>

                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
                        <ShieldCheck size={15} />
                      </span>
                    </div>

                    <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-[10px] font-medium text-slate-300">
                        Account role
                      </span>

                      <span className="rounded-full border border-teal-300/20 bg-teal-300/10 px-2.5 py-1 text-[10px] font-semibold text-teal-100">
                        {userRole}
                      </span>
                    </div>
                  </div>

                  {/* Dropdown Actions */}
                  <div className="p-2">
                    <p className="px-3 pb-1.5 pt-1 text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">
                      Account
                    </p>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleProfile}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal-50"
                    >
                      <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-teal-100 group-hover:text-teal-700">
                        <UserRound size={16} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-semibold text-slate-800">
                          My profile
                        </span>

                        <span className="mt-0.5 block text-[10px] text-slate-500">
                          Personal and business settings
                        </span>
                      </span>

                      <Settings2
                        size={15}
                        className="text-slate-300 transition group-hover:text-teal-600"
                      />
                    </button>

                    <div className="my-2 h-px bg-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-rose-50"
                    >
                      <span className="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500 transition group-hover:bg-rose-100">
                        <LogOut size={16} />
                      </span>

                      <span className="flex-1">
                        <span className="block text-[12px] font-semibold text-rose-600">
                          Sign out
                        </span>

                        <span className="mt-0.5 block text-[10px] text-slate-400">
                          Securely end your session
                        </span>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-teal-400/70 to-transparent" />
    </header>
  );
}

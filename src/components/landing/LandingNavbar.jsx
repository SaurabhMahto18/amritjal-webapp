
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Droplets,
  Menu,
  X,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  UserRound,
  Sparkles,
  BookOpen,
  Layers3,
  MessageCircle,
} from "lucide-react";

const navigation = [
  { label: "Features", href: "/#features" },
  { label: "Solutions", href: "/#who-its-for" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Blogs", href: "/blog" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

const mobileLinks = [
  ...navigation,
  { label: "Tools & Resources", href: "/tools" },
];

function BrandLogo({ onClick }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="Amrit Jal homepage"
      className="group flex shrink-0 items-center gap-2.5"
    >
      <span className="flex size-10 items-center justify-center rounded-xl bg-[#087E80] text-white shadow-sm transition-transform duration-300 group-hover:scale-105 sm:size-11">
        <Droplets size={25} strokeWidth={2.2} />
      </span>

      <span className="leading-tight">
        <span className="block whitespace-nowrap text-[20px] font-extrabold tracking-tight text-[#172D32] sm:text-[22px]">
          AMRIT <span className="text-[#087E80]">JAL</span>
        </span>

        <span className="mt-0.5 block text-[8px] font-bold tracking-[0.12em] text-[#84918D] sm:text-[9px]">
          WATER BUSINESS MANAGEMENT
        </span>
      </span>
    </Link>
  );
}

function TrialButton({ mobile = false, onClick }) {
  return (
    <Link
      to="/signup"
      onClick={onClick}
      className={`
        group inline-flex shrink-0 items-center justify-center gap-2
        rounded-xl bg-[#087E80] font-bold text-white
        transition-all duration-200
        hover:-translate-y-0.5 hover:bg-[#06696B]
        focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/20
        active:scale-[0.98]
        ${
          mobile
            ? "min-h-10 px-3 text-[11px] sm:px-4 sm:text-xs"
            : "min-h-11 px-5 text-sm"
        }
      `}
    >
      {mobile ? "Start Free" : "Start Free Trial"}

      <ArrowRight
        size={mobile ? 14 : 16}
        className="transition-transform group-hover:translate-x-1"
      />
    </Link>
  );
}

export default function LandingHeader() {
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const location = useLocation();
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  const closeMenu = () => {
    setOpen(false);
    setAccountOpen(false);
  };

  // Close menu on route changes
  useEffect(() => {
    closeMenu();
  }, [location.pathname, location.hash]);

  // Lock body scroll and handle Escape
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        closeMenu();
        buttonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        closeMenu();
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E9EFEC] bg-white/95 shadow-[0_3px_18px_rgba(20,50,45,0.035)] backdrop-blur-xl">

      {/* Main Navbar */}
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-[66px] w-full max-w-[1500px] items-center justify-between gap-3 px-4 sm:h-[74px] sm:px-6 lg:px-8 xl:px-10"
      >

        {/* Logo */}
        <BrandLogo onClick={closeMenu} />

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-0.5 xl:flex">

          {navigation.map((item) => (
            <Link
              key={item.label}
              to={item.href}
              className="whitespace-nowrap rounded-lg px-3 py-2.5 text-[12px] font-semibold text-[#596965] transition-all duration-200 hover:bg-[#EDF6F3] hover:text-[#087E80] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087E80]/30"
            >
              {item.label}
            </Link>
          ))}

        </div>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-2 xl:flex">

          <Link
            to="/tools"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#DDE9E5] bg-[#F3F8F5] px-4 text-xs font-bold text-[#087E80] transition hover:border-[#B8D9CF] hover:bg-[#EAF4EF]"
          >
            <Layers3 size={15} />
            Tools
          </Link>

          <Link
            to="/login"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E4ECE8] bg-white px-4 text-xs font-bold text-[#354B46] transition hover:border-[#B8D9CF] hover:bg-[#F5F9F7] hover:text-[#087E80]"
          >
            <UserRound size={16} />
            Login
          </Link>

          <TrialButton />

        </div>

        {/* Mobile / Tablet Actions */}
        <div className="flex shrink-0 items-center gap-2 xl:hidden">

          <Link
            to="/tools"
            aria-label="Explore tools"
            onClick={closeMenu}
            className="hidden min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#DDE9E5] bg-[#F3F8F5] px-3 text-[11px] font-bold text-[#087E80] transition hover:border-[#B8D9CF] hover:bg-[#EAF4EF] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/15 sm:inline-flex"
          >
            <Layers3 size={14} />
            Tools
          </Link>

          <TrialButton mobile />

          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="amrit-jal-mobile-menu"
            className="flex size-10 items-center justify-center rounded-xl border border-[#E4ECE8] bg-white text-[#263D3D] transition hover:border-[#A8D3C8] hover:bg-[#F3F8F5] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/15 sm:size-11"
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>

        </div>

      </nav>

      {/* Mobile Backdrop */}
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={closeMenu}
          className="fixed inset-0 z-40 bg-[#172D32]/35 backdrop-blur-[2px] xl:hidden"
        />
      )}

      {/* Mobile Navigation */}
      <div
        ref={menuRef}
        id="amrit-jal-mobile-menu"
        hidden={!open}
        className="absolute left-0 right-0 top-full z-50 max-h-[calc(100dvh-66px)] overflow-y-auto border-t border-[#E8EFEB] bg-white px-4 pb-6 pt-4 shadow-[0_20px_40px_rgba(20,50,45,0.12)] sm:px-6 xl:hidden"
      >

        <div className="mx-auto max-w-2xl">

          {/* Menu Intro */}
          <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#E2ECE7] bg-[#F1F7F4] p-4">

            <div>
              <p className="text-sm font-extrabold text-[#263D3D]">
                Explore Amrit Jal
              </p>

              <p className="mt-1 text-xs leading-5 text-[#788781]">
                Everything you need to manage your water business.
              </p>
            </div>

            <span className="flex size-11 items-center justify-center rounded-xl bg-[#087E80] text-white">
              <Droplets size={23} />
            </span>

          </div>

          {/* Navigation */}
          <div className="mb-3 flex items-center justify-between px-1">

            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#929E98]">
              Navigation
            </p>

            <span className="text-[10px] font-semibold text-[#087E80]">
              Explore pages
            </span>

          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">

            {mobileLinks.map((item, index) => (
              <Link
                key={item.label}
                to={item.href}
                onClick={closeMenu}
                className="group flex min-h-[68px] items-center justify-between gap-2 rounded-xl border border-[#E9EFEB] bg-white px-3 py-3 transition hover:border-[#B9D8CE] hover:bg-[#F5F9F7] active:scale-[0.98]"
              >

                <span className="min-w-0">

                  <span className="block text-[9px] font-extrabold tracking-wider text-[#A2AAA5]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="mt-1 block truncate text-[12px] font-bold text-[#40534D] transition-colors group-hover:text-[#087E80] sm:text-[13px]">
                    {item.label}
                  </span>

                </span>

                <ChevronRight
                  size={15}
                  className="shrink-0 text-[#A4B1AA] transition-transform group-hover:translate-x-1 group-hover:text-[#087E80]"
                />

              </Link>
            ))}

          </div>

          {/* Account Access */}
          <div className="mt-5">

            <button
              type="button"
              onClick={() => setAccountOpen((value) => !value)}
              aria-expanded={accountOpen}
              aria-controls="amrit-jal-account-links"
              className="flex min-h-12 w-full items-center justify-between rounded-xl border border-[#E7EEEA] bg-white px-4 text-sm font-bold text-[#40534D] transition hover:bg-[#F7FAF8]"
            >

              <span className="flex items-center gap-2.5">
                <UserRound size={17} className="text-[#087E80]" />
                Account Access
              </span>

              <ChevronDown
                size={17}
                className={`text-[#87958E] transition-transform ${
                  accountOpen ? "rotate-180" : ""
                }`}
              />

            </button>

            {accountOpen && (
              <div
                id="amrit-jal-account-links"
                className="mt-2 grid grid-cols-2 gap-2"
              >

                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#EDF5F1] px-2 text-xs font-bold text-[#40534D] transition hover:bg-[#E1EFE8]"
                >
                  <LayoutDashboard size={15} className="text-[#087E80]" />
                  Business Login
                </Link>

                <Link
                  to="/customer-login"
                  onClick={closeMenu}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#EDF5F1] px-2 text-xs font-bold text-[#40534D] transition hover:bg-[#E1EFE8]"
                >
                  <UserRound size={15} className="text-[#087E80]" />
                  Customer Login
                </Link>

              </div>
            )}

          </div>

          {/* Tools Shortcut */}
          <Link
            to="/tools"
            onClick={closeMenu}
            className="group mt-4 flex min-h-12 items-center justify-between rounded-xl border border-[#CFE3DB] bg-[#F1F7F4] px-4 text-sm font-bold text-[#087E80] transition hover:border-[#A8D3C8] hover:bg-[#EAF4EF] active:scale-[0.98]"
          >
            <span className="flex items-center gap-2.5">
              <Layers3 size={17} />
              Explore Free Tools
            </span>
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>

          {/* Free Trial CTA */}
          <Link
            to="/signup"
            onClick={closeMenu}
            className="group mt-5 flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#087E80] px-4 text-sm font-extrabold text-white transition hover:bg-[#06696B] active:scale-[0.98]"
          >
            <Sparkles size={17} />
            Start Your Free Trial
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>

          {/* Bottom Links */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-[#E9EFEB] pt-5">

            <Link
              to="/blog"
              onClick={closeMenu}
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#85928B] hover:text-[#087E80]"
            >
              <BookOpen size={13} />
              Resources
            </Link>

            <Link
              to="/tools"
              onClick={closeMenu}
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#85928B] hover:text-[#087E80]"
            >
              <Layers3 size={13} />
              Business Tools
            </Link>

            <Link
              to="/#contact"
              onClick={closeMenu}
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#85928B] hover:text-[#087E80]"
            >
              <MessageCircle size={13} />
              Contact Support
            </Link>

          </div>

          <p className="mt-5 text-center text-[9px] font-semibold tracking-wide text-[#A0AAA3]">
            AMRIT JAL · WATER BUSINESS MANAGEMENT
          </p>

        </div>
      </div>

    </header>
  );
}

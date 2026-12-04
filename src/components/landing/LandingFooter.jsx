
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Droplets,
  ArrowUp,
  ArrowRight,
  Mail,
  MapPin,
  ShieldCheck,
} from "lucide-react";

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Pricing & Plans", href: "/pricing" },
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Dashboard Preview", href: "/#product-preview" },
      { label: "Start Free Trial", href: "/signup" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Water Jar Suppliers", href: "/solutions" },
      { label: "Water Distribution", href: "/solutions" },
      { label: "Customer Management", href: "/features" },
      { label: "Delivery Management", href: "/features" },
      { label: "Billing & Invoices", href: "/features" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Tools & Resources", href: "/tools" },
      { label: "FAQs", href: "/#faq" },
      { label: "Contact Support", href: "/contact" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Amrit Jal", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "Business Login", href: "/login" },
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
];

function FooterLink({ item }) {
  const isExternal = item.href.startsWith("http");

  const className =
    "text-sm text-slate-400 transition-colors duration-200 hover:text-[#67E8E8]";

  if (isExternal) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noreferrer"
        className={className}
      >
        {item.label}
      </a>
    );
  }

  return (
    <Link to={item.href} className={className}>
      {item.label}
    </Link>
  );
}

export default function LandingFooter() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 350);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <>
      <footer className="relative overflow-hidden bg-[#071B2D] text-white">

        {/* SUBTLE BACKGROUND ACCENTS */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-40 size-[420px] rounded-full bg-[#087E80]/10 blur-[100px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -left-40 size-[400px] rounded-full bg-cyan-400/10 blur-[100px]"
        />

        <div className="relative mx-auto max-w-[1340px] px-4 pb-6 pt-14 sm:px-6 sm:pt-16 lg:px-8">

          {/* MAIN FOOTER */}
          <div className="grid grid-cols-1 gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.7fr_repeat(4,1fr)] lg:gap-8 lg:pb-12">

            {/* BRAND */}
            <div className="max-w-sm">
              <Link
                to="/"
                aria-label="Amrit Jal homepage"
                className="inline-flex items-center gap-3"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#16BFC0] to-[#087E80] text-white shadow-lg shadow-cyan-950/30">
                  <Droplets size={27} strokeWidth={2.1} />
                </span>

                <span>
                  <span className="block text-xl font-extrabold tracking-tight text-white">
                    AMRIT <span className="text-[#67E8E8]">JAL</span>
                  </span>

                  <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.13em] text-slate-400">
                    WATER BUSINESS MANAGEMENT
                  </span>
                </span>
              </Link>

              <p className="mt-5 text-sm leading-7 text-slate-400">
                Manage your water delivery business with one platform
                for customers, daily deliveries, inventory, invoices,
                payments and business operations.
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#67E8E8]/15 bg-[#67E8E8]/5 px-3 py-2 text-xs font-medium text-[#67E8E8]">
                <ShieldCheck size={15} />
                <span>Built for water businesses across India</span>
              </div>

              <div className="mt-6">
                <Link
                  to="/signup"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#13B8BA] px-5 py-2.5 text-sm font-bold text-[#06212E] shadow-lg shadow-cyan-950/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#67E8E8]"
                >
                  Start 30-Day Free Trial
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            {/* LINK GROUPS */}
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h2 className="text-sm font-bold text-white">
                  {group.title}
                </h2>

                <div className="mt-3 h-0.5 w-7 rounded-full bg-[#13B8BA]" />

                <ul className="mt-5 space-y-3.5">
                  {group.links.map((item) => (
                    <li key={item.label}>
                      <FooterLink item={item} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* CONTACT SECTION */}
          <div className="grid grid-cols-1 gap-4 border-b border-white/10 py-6 sm:grid-cols-2">

            <a
              href="mailto:care.amritjal@gmail.com"
              className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all duration-200 hover:border-[#13B8BA]/40 hover:bg-white/[0.07]"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#13B8BA]/10 text-[#67E8E8] transition-colors group-hover:bg-[#13B8BA]/20">
                <Mail size={19} />
              </span>

              <span className="min-w-0">
                <span className="block text-xs font-medium text-slate-500">
                  Email Support
                </span>
                <span className="mt-1 block break-all text-sm font-semibold text-slate-200">
                  care.amritjal@gmail.com
                </span>
              </span>
            </a>

            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#13B8BA]/10 text-[#67E8E8]">
                <MapPin size={19} />
              </span>

              <span>
                <span className="block text-xs font-medium text-slate-500">
                  Service Area
                </span>
                <span className="mt-1 block text-sm font-semibold text-slate-200">
                  Water businesses across India
                </span>
              </span>
            </div>
          </div>

          {/* BOTTOM BAR */}
          <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-xs leading-6 text-slate-500">
              © {new Date().getFullYear()} Amrit Jal. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                to="/privacy-policy"
                className="text-xs font-medium text-slate-400 transition hover:text-[#67E8E8]"
              >
                Privacy Policy
              </Link>

              <Link
                to="/terms"
                className="text-xs font-medium text-slate-400 transition hover:text-[#67E8E8]"
              >
                Terms & Conditions
              </Link>

              <Link
                to="/contact"
                className="text-xs font-medium text-slate-400 transition hover:text-[#67E8E8]"
              >
                Support
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* BACK TO TOP */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showScrollTop ? 0 : -1}
        className={`fixed bottom-5 right-4 z-40 flex size-11 items-center justify-center rounded-xl bg-[#13B8BA] text-[#06212E] shadow-lg shadow-slate-900/20 transition-all duration-300 hover:-translate-y-1 hover:bg-[#67E8E8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#13B8BA]/30 sm:bottom-7 sm:right-7 ${
          showScrollTop
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-90 opacity-0"
        }`}
      >
        <ArrowUp size={20} />
      </button>
    </>
  );
}

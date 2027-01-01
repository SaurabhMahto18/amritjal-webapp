
"use client";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";


import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Droplets,
  Play,
  Check,
} from "lucide-react";

export default function HeroSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <section
      id="home"
      className="relative isolate overflow-hidden bg-[#062D42] text-white"
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-cyan-500/20 blur-[130px]" />
        <div className="absolute -bottom-60 left-[15%] h-[550px] w-[550px] rounded-full bg-teal-500/20 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "radial-gradient(#fff 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      {/* Hero Content */}
      <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 pb-20 pt-14 sm:px-8 sm:pt-10 lg:min-h-[650px] lg:grid-cols-[0.9fr_1.1fr] lg:gap-8 lg:px-12 lg:py-12">

        {/* Left Content */}
        <div className="relative z-10 max-w-[570px]">

          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2">
            <Droplets size={15} className="text-cyan-300" />
            <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-cyan-100 sm:text-[11px]">{amritStaticT("Smart Water Business Platform")}</span>
          </div>

          <h1 className="text-[43px] font-bold leading-[1.08] tracking-[-0.055em] sm:text-[57px] lg:text-[66px] xl:text-[72px]">{amritStaticT("Manage Your")}<br />{amritStaticT("Water Business")}<br />
            <span className="text-[#25D5DE]">{amritStaticT("Effortlessly.")}</span>
          </h1>

          <p className="mt-6 max-w-[470px] text-[14px] leading-7 text-[#C2D9E0] sm:text-[17px] sm:leading-8">{amritStaticT("Manage customers, daily deliveries, jar inventory, billing, payments and expenses — all from one powerful business management platform.")}</p>

          {/* CTA */}
          <div className="mt-8 flex flex-col gap-3 min-[430px]:flex-row">
            <a
              href="/signup"
              className="group inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-white px-6 text-sm font-bold text-[#082F40] transition hover:-translate-y-0.5 hover:bg-cyan-50"
            >{amritStaticT("Start 30-Day Free Trial")}<ArrowRight size={18} className="transition group-hover:translate-x-1" />
            </a>

            <a
              href="#features"
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-white/30 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <Play size={16} />{amritStaticT("Explore Platform")}</a>
          </div>

          {/* Trust points */}
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
            {["No setup fee", "Cancel anytime", "All business sizes"].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5 text-xs text-white/75">
                <Check size={14} className="text-[#35DCC6]" />
                {item}
              </span>
            ))}
          </div>

          <div className="mt-10 border-l-2 border-[#20CAD5] pl-4">
            <p className="text-sm font-semibold text-white">{amritStaticT("Har delivery ka hisaab.")}</p>
            <p className="mt-1 text-xs text-white/55">{amritStaticT("Har jar par nazar. Har payment ka record.")}</p>
          </div>
        </div>

        {/* Right Dashboard Preview */}
        <div className="relative mx-auto w-full max-w-[720px] px-1 pb-8 pt-5 sm:px-4 sm:pb-12">

          {/* Background glow */}
          <div className="absolute inset-[12%] rounded-full bg-cyan-400/20 blur-[90px]" />

          {/* Desktop Dashboard */}
          <div className="relative z-10 overflow-hidden rounded-xl border-[5px] border-[#233E4C] bg-white shadow-[0_30px_90px_rgba(0,0,0,0.35)] sm:rounded-2xl sm:border-[8px]">

            <img
              src="/images/landing/dashboard-desktop.png"
              alt={amritStaticT("JalVyapar desktop dashboard (demo account)")}
              className="block h-auto w-full object-contain"
              loading="eager"
              fetchPriority="high"
            />

          </div>

          {/* Mobile Dashboard */}
          <div className="absolute -bottom-1 right-0 z-20 w-[25%] min-w-[95px] max-w-[165px] overflow-hidden rounded-[19px] border-[4px] border-[#203B48] bg-white shadow-[0_20px_45px_rgba(0,0,0,0.4)] sm:right-0 sm:w-[24%] sm:min-w-[130px] sm:rounded-[25px] sm:border-[6px]">

            <img
              src="/images/landing/dashboard-mobile.png"
              alt={amritStaticT("JalVyapar mobile dashboard (demo account)")}
              className="block h-auto w-full object-contain"
              loading="eager"
            />

          </div>

          {/* Floating label */}
          <div className="absolute -left-1 top-8 z-20 hidden items-center gap-3 rounded-xl border border-[#E7EEEE] bg-white px-4 py-3 shadow-xl sm:flex">
            <span className="flex size-10 items-center justify-center rounded-lg bg-[#E9F6F4] text-[#087E80]">
              <ArrowUpRight size={21} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#263E42]">{amritStaticT("Business Dashboard")}</p>
              <p className="mt-1 text-[10px] text-[#8A9997]">{amritStaticT("Everything in one place")}</p>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}

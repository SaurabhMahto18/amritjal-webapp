import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Droplet,
  Store,
  Truck,
  Building2,
  ArrowUpRight,
  Users,
  Package,
  Receipt,
  Sparkles,
} from "lucide-react";

const audiences = [
  {
    number: "01",
    icon: Droplet,
    title: "Water Jar Suppliers",
    subtitle: "Home & office water delivery",
    description:
      "Manage recurring jar deliveries, customer accounts and daily supply operations.",
    accent: "#087E80",
    background: "#E8F5F2",
    capabilities: [
      "Recurring customer deliveries",
      "Customer account records",
      "Daily supply management",
    ],
  },
  {
    number: "02",
    icon: Store,
    title: "Local Water Distributors",
    subtitle: "Local supply businesses",
    description:
      "Organise repeat orders, customer information, payments and delivery records.",
    accent: "#A87928",
    background: "#F8F1E3",
    capabilities: [
      "Repeat order organisation",
      "Customer information",
      "Payment and delivery records",
    ],
  },
  {
    number: "03",
    icon: Truck,
    title: "Delivery-led Businesses",
    subtitle: "Drivers & delivery teams",
    description:
      "Keep daily delivery activity, staff operations and collections organised.",
    accent: "#527DA5",
    background: "#EAF1F8",
    capabilities: [
      "Daily delivery activity",
      "Team operations",
      "Collection records",
    ],
  },
  {
    number: "04",
    icon: Building2,
    title: "Growing Water Businesses",
    subtitle: "Expanding distribution agencies",
    description:
      "Bring customer accounts, jar operations, invoices and business records together.",
    accent: "#7965A8",
    background: "#F0EDF8",
    capabilities: [
      "Customer account management",
      "Jar operations",
      "Invoices and business records",
    ],
  },
];

const capabilityIcons = [Users, Package, Receipt];

function AudienceCard({ audience, active, onSelect }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const Icon = audience.icon;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      aria-label={`Explore ${audience.title}`}
      className={[
        "group relative flex min-h-[194px] w-full flex-col overflow-hidden rounded-[18px] border p-4 text-left backdrop-blur-sm",
        "transition duration-300 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/15",
        "sm:min-h-[205px] sm:p-[18px]",
        active
          ? "border-[#25C6BB]/65 bg-gradient-to-br from-[#10343A] to-[#0D2932] shadow-[0_12px_30px_rgba(0,0,0,0.24)] ring-1 ring-inset ring-[#25C6BB]/10"
          : "border-white/[0.09] bg-gradient-to-br from-[#102631] to-[#0B202B] shadow-[0_5px_18px_rgba(0,0,0,0.14)] hover:-translate-y-1 hover:border-[#25C6BB]/40 hover:from-[#12313A] hover:to-[#0D2731] hover:shadow-[0_14px_30px_rgba(0,0,0,0.25)]",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-14 size-36 rounded-full opacity-70 transition-transform duration-500 group-hover:scale-125"
        style={{ backgroundColor: audience.background }}
      />

      <span className="relative flex items-center justify-between">
        <span
          className="flex size-11 items-center justify-center rounded-[14px] ring-1 ring-inset ring-white/[0.07] transition duration-300 group-hover:scale-105"
          style={{ backgroundColor: audience.background, color: audience.accent }}
        >
          <Icon size={21} strokeWidth={1.9} />
        </span>
        <span className="text-[10px] font-bold tracking-[0.16em] text-[#A0AAA4]">
          {audience.number}
        </span>
      </span>

      <span className="relative mt-4 flex-1">
        <span
          className="block text-[9px] font-extrabold uppercase tracking-[0.14em]"
          style={{ color: audience.accent }}
        >
          {audience.subtitle}
        </span>
        <span className="mt-2 block text-[16px] font-extrabold leading-snug tracking-tight text-[#F2F8F6] sm:text-[17px]">
          {audience.title}
        </span>
        <span className="mt-1.5 block text-[11px] leading-[1.65] text-[#A6BBB5]">
          {audience.description}
        </span>
      </span>

      <span className="relative mt-4 flex items-center justify-between border-t border-white/[0.09] pt-3">
        <span
          className="text-[10px] font-extrabold uppercase tracking-[0.12em]"
          style={{ color: active ? audience.accent : "#84918B" }}
        >
          {active ? amritStaticT("Currently selected") : amritStaticT("Explore business type")}
        </span>
        <span
          className={[
            "flex size-8 items-center justify-center rounded-full transition duration-300",
            active
              ? "text-white"
              : "bg-white/10 text-[#B6C9C3] group-hover:text-white",
          ].join(" ")}
          style={{ backgroundColor: active ? audience.accent : undefined }}
        >
          <ArrowUpRight
            size={16}
            className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </span>
      </span>
    </button>
  );
}

export default function TargetAudienceSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const activeAudience = audiences[activeIndex];
  const ActiveIcon = activeAudience.icon;

  return (
    <section
      id="who-its-for"
      aria-labelledby="audience-heading"
      className="relative isolate overflow-hidden bg-[#061722] px-4 py-9 sm:px-6 sm:py-11 lg:px-10 lg:py-12 xl:px-16"
    >
      {/* Soft background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 -z-10 size-96 rounded-full bg-[#0D777A]/[0.13] blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 -z-10 size-96 rounded-full bg-[#168D91]/[0.07] blur-[110px]"
      />

      <div className="mx-auto max-w-[1240px]">
        <header className="mx-auto max-w-[720px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">
            <span className="size-1.5 rounded-full bg-[#087E80]" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#087E80]">{amritStaticT("Who we serve")}</span>
          </div>

          <h2
            id="audience-heading"
            className="mt-4 text-balance text-[28px] font-black leading-[1.12] tracking-[-0.04em] text-[#F2F8F6] sm:text-[36px] lg:text-[42px]"
          >{amritStaticT("Built for the way")}<span className="block text-[#087E80]">{amritStaticT("your water business works.")}</span>
          </h2>

          <p className="mx-auto mt-3 max-w-[600px] text-[12px] leading-6 text-[#A6BBB5] sm:text-[14px]">{amritStaticT("From local water jar suppliers to expanding distribution agencies, Amrit Jal brings your everyday customer, delivery and business operations into one organised place.")}</p>
        </header>

        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-8 lg:grid-cols-4 lg:gap-3">
          {audiences.map((audience, index) => (
            <AudienceCard
              key={audience.number}
              audience={audience}
              active={activeIndex === index}
              onSelect={() => setActiveIndex(index)}
            />
          ))}
        </div>

        <section
          aria-label={`${activeAudience.title} details`}
          aria-live="polite"
          className="mt-4 overflow-hidden rounded-[18px] border border-white/[0.10] bg-gradient-to-br from-[#102B36] to-[#0A202B] shadow-[0_10px_30px_rgba(0,0,0,0.20)]"
        >
          <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[0.85fr_1.5fr] lg:items-center lg:gap-6 lg:p-5">
            <div className="flex items-start gap-3.5">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  color: activeAudience.accent,
                  backgroundColor: activeAudience.background,
                }}
              >
                <ActiveIcon size={23} strokeWidth={1.9} />
              </span>

              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#8FA9A1]">{amritStaticT("Selected business type")}</p>
                <h3 className="mt-1 text-base font-extrabold tracking-tight text-[#F2F8F6] sm:text-lg">
                  {activeAudience.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-[#A6BBB5]">
                  {activeAudience.subtitle}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#8FA9A1]">{amritStaticT("Workflows that matter")}</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {activeAudience.capabilities.map((item, index) => {
                  const CapabilityIcon = capabilityIcons[index];

                  return (
                    <div
                      key={item}
                      className="flex min-w-0 items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.045] px-3 py-2.5"
                    >
                      <span
                        className="mt-0.5 shrink-0"
                        style={{ color: activeAudience.accent }}
                      >
                        <CapabilityIcon size={15} strokeWidth={2} />
                      </span>
                      <span className="text-[11px] font-semibold leading-[1.55] text-[#C0D0CB]">
                        {item}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-7 flex flex-col items-start justify-between gap-3 border-t border-white/[0.09] pt-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#42C5B8]">
              <Sparkles size={18} />
            </span>
            <div>
              <p className="text-[13px] font-extrabold text-[#EAF3F0]">{amritStaticT("One platform. Different business needs.")}</p>
              <p className="mt-1 text-[11px] leading-5 text-[#9BB0A9]">{amritStaticT("Keep your water delivery business organised as it grows.")}</p>
            </div>
          </div>

          <a
            href="#contact"
            className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0D9F9B] px-5 text-xs font-bold text-white shadow-[0_6px_16px_rgba(8,126,128,0.16)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#0B8582] hover:shadow-[0_9px_22px_rgba(8,126,128,0.22)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/20 sm:w-auto"
          >{amritStaticT("Talk to our team")}<ArrowUpRight
              size={15}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </footer>
      </div>
    </section>
  );
}

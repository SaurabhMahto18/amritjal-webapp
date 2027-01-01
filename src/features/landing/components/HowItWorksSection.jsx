import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  UserPlus,
  ContactRound,
  Truck,
  FileCheck,
  ChartNoAxesCombined,
  ArrowRight,
  ArrowUpRight,
  Check,
  Droplets,
  CircleCheck,
  Sparkles,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: UserPlus,
    title: "Set up your business",
    subtitle: "Start with your workspace",
    description:
      "Access your JalVyapar business workspace and configure the essentials for managing your water delivery operations.",
    detail: "Business workspace",
    points: [
      "Get your business workspace ready.",
      "Set up the essentials for daily operations.",
      "Keep your business activity organised in one place.",
    ],
  },
  {
    number: "02",
    icon: ContactRound,
    title: "Add your customers",
    subtitle: "Build your customer database",
    description:
      "Create customer records and keep contact details and account information organised in one central place.",
    detail: "Customer management",
    points: [
      "Create and maintain customer profiles.",
      "Keep contact and account information together.",
      "Access customer records when you need them.",
    ],
  },
  {
    number: "03",
    icon: Truck,
    title: "Record daily deliveries",
    subtitle: "Stay on top of operations",
    description:
      "Maintain daily delivery records and review customer-wise delivery activity to keep routine operations organised.",
    detail: "Delivery tracking",
    points: [
      "Record daily customer deliveries.",
      "Review customer-wise delivery history.",
      "Keep delivery activity organised.",
    ],
  },
  {
    number: "04",
    icon: FileCheck,
    title: "Manage billing & payments",
    subtitle: "Keep finances organised",
    description:
      "Record customer payments, review ledger entries and manage invoices with a more organised billing workflow.",
    detail: "Billing & ledger",
    points: [
      "Maintain customer payment records.",
      "Review ledger entries and outstanding balances.",
      "Manage customer invoices in one workflow.",
    ],
  },
  {
    number: "05",
    icon: ChartNoAxesCombined,
    title: "Review your performance",
    subtitle: "Understand your business",
    description:
      "Use business reports to review activity, monitor trends and understand how your water delivery operations are performing.",
    detail: "Reports & analytics",
    points: [
      "Review business activity through reports.",
      "Understand operational trends.",
      "Use organised information to plan ahead.",
    ],
  },
];

export default function HowItWorksSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [activeStep, setActiveStep] = useState(0);
  const active = steps[activeStep];
  const ActiveIcon = active.icon;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative isolate overflow-hidden bg-[#061522] px-4 py-12 text-white sm:px-6 sm:py-14 lg:px-8 lg:py-16"
    >
      {/* Subtle background lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 -z-10 h-80 w-80 rounded-full bg-[#087E80]/20 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-80 w-80 rounded-full bg-[#13B8BA]/10 blur-[100px]"
      />

      <div className="mx-auto max-w-[1240px]">
        {/* Section intro */}
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-[1fr_0.8fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">
              <Droplets size={14} className="text-[#39D0CB]" />
              <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#A8DAD8]">{amritStaticT("How JalVyapar works")}</span>
            </div>

            <h2
              id="how-it-works-heading"
              className="mt-4 max-w-2xl text-[30px] font-extrabold leading-[1.12] tracking-[-0.04em] text-white sm:text-[38px] lg:text-[44px]"
            >{amritStaticT("Run your water delivery business")}<span className="block text-[#39D0CB]">{amritStaticT("in five simple steps.")}</span>
            </h2>
          </div>

          <div className="max-w-xl lg:justify-self-end">
            <p className="text-xs leading-6 text-slate-300 sm:text-sm sm:leading-7">{amritStaticT("JalVyapar brings customer management, daily delivery tracking, billing and business reports into one organised workspace. Follow a simple workflow to manage everyday operations.")}</p>
            <a
              href="/signup"
              className="group mt-3 inline-flex min-h-9 items-center gap-2 text-xs font-bold text-[#55D8D2] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39D0CB] focus-visible:ring-offset-4 focus-visible:ring-offset-[#061522]"
            >{amritStaticT("Get started with JalVyapar")}<ArrowUpRight
                size={15}
                className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </a>
          </div>
        </div>

        {/* Compact workflow steps */}
        <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:mt-9 lg:grid-cols-5">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const selected = activeStep === index;

            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(index)}
                aria-pressed={selected}
                aria-label={`View step ${step.number}: ${step.title}`}
                className={`group flex min-h-[76px] items-center gap-3 rounded-xl border p-3 text-left transition duration-200 sm:min-h-[88px] sm:p-3.5 lg:min-h-[142px] lg:flex-col lg:items-start lg:justify-between ${
                  selected
                    ? "border-[#159E9D] bg-[#0C343D] shadow-[0_8px_24px_rgba(0,0,0,0.18)]"
                    : "border-white/10 bg-white/[0.045] hover:border-white/20 hover:bg-white/[0.08]"
                }`}
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl transition ${
                    selected
                      ? "bg-[#13A5A4] text-white"
                      : "bg-white/[0.08] text-[#8FCBC8] group-hover:bg-white/[0.12]"
                  }`}
                >
                  <Icon size={19} strokeWidth={1.9} />
                </span>

                <span className="min-w-0 flex-1 lg:w-full">
                  <span
                    className={`block text-[9px] font-extrabold uppercase tracking-[0.14em] ${
                      selected ? "text-[#59D9D2]" : "text-slate-500"
                    }`}
                  >{amritStaticT("Step") + " "}{step.number}
                  </span>
                  <span className="mt-1 block text-xs font-bold leading-5 text-white sm:text-[13px]">
                    {step.title}
                  </span>
                  <span className="mt-0.5 hidden text-[10px] leading-4 text-slate-400 lg:block">
                    {step.subtitle}
                  </span>
                </span>

                <span
                  className={`ml-auto flex size-7 shrink-0 items-center justify-center rounded-full lg:absolute lg:ml-0 ${
                    selected
                      ? "bg-[#13A5A4]/15 text-[#59D9D2]"
                      : "text-slate-600 group-hover:text-slate-300"
                  }`}
                >
                  {selected ? <Check size={15} /> : <span className="text-xs">↗</span>}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected step detail card */}
        <div
          aria-live="polite"
          className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0B2232] shadow-[0_16px_45px_rgba(0,0,0,0.2)]"
        >
          <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-[0.9fr_1.1fr] md:items-center md:gap-8 lg:p-6">
            <div className="flex items-start gap-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#1D7779]/40 bg-[#0D4148] text-[#59D9D2]">
                <ActiveIcon size={21} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#59D9D2]">{amritStaticT("Step") + " "}{active.number}
                  </span>
                  <span className="rounded-full border border-[#1D7779]/40 bg-[#0D4148]/60 px-2 py-0.5 text-[9px] font-semibold text-[#A8DAD8]">
                    {active.detail}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {active.title}
                </h3>
                <p className="mt-1.5 max-w-xl text-xs leading-6 text-slate-300 sm:text-[13px]">
                  {active.description}
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {active.points.map((point) => (
                <div
                  key={point}
                  className="flex items-start gap-2 rounded-lg border border-white/[0.07] bg-white/[0.035] p-3"
                >
                  <CircleCheck
                    size={15}
                    className="mt-0.5 shrink-0 text-[#39D0CB]"
                  />
                  <p className="text-[11px] leading-5 text-slate-300">
                    {point}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 sm:px-5 lg:px-6">
            <p className="text-[10px] font-medium text-slate-500">{amritStaticT("Select any step above to explore the workflow.")}</p>
            <span className="text-[10px] font-bold tracking-wider text-[#59D9D2]">
              {active.number} / 05
            </span>
          </div>
        </div>

        {/* Compact CTA */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#1B7779]/30 bg-[#0A3038]/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#13A5A4]/15 text-[#59D9D2]">
              <Sparkles size={17} />
            </span>
            <div>
              <h3 className="text-xs font-extrabold text-white sm:text-sm">{amritStaticT("Ready to organise your water delivery business?")}</h3>
              <p className="mt-1 text-[10px] leading-5 text-slate-400">{amritStaticT("Bring your everyday business workflow together with JalVyapar.")}</p>
            </div>
          </div>

          <a
            href="/signup"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#13A5A4] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0F8D8E] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#39D0CB]/25"
          >{amritStaticT("Get Started")}<ArrowRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}

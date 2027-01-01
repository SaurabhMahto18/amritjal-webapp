import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Users,
  Building2,
  Headset,
  ShieldCheck,
  Droplets,
} from "lucide-react";

const plans = [
  {
    id: "free_start",
    name: "Free Start",
    customers: 25,
    monthly: 0,
    yearly: 0,
    description: "A simple starting point for small water businesses.",
  },
  {
    id: "growth_starter",
    name: "Growth Starter",
    customers: 50,
    monthly: 59,
    yearly: 590,
    description: "For businesses ready to organise daily operations.",
  },
  {
    id: "growth",
    name: "Growth",
    customers: 100,
    monthly: 109,
    yearly: 1090,
    description: "For growing businesses managing more customers.",
    popular: true,
  },
  {
    id: "growth_pro",
    name: "Growth Pro",
    customers: 250,
    monthly: 349,
    yearly: 3490,
    description: "More capacity for established delivery businesses.",
  },
  {
    id: "growth_business",
    name: "Growth Business",
    customers: 500,
    monthly: 699,
    yearly: 6990,
    description: "For larger operations with a growing customer base.",
  },
  {
    id: "growth_enterprise",
    name: "Growth Enterprise",
    customers: 1000,
    monthly: 1299,
    yearly: 12990,
    description: "For high-volume water distribution businesses.",
  },
  {
    id: "scale",
    name: "Scale",
    customers: "Custom",
    monthly: null,
    yearly: null,
    description: "Flexible pricing for large-scale operations.",
  },
];

const formatPrice = (price) => {
  if (price === null) return "Custom";
  return `₹${new Intl.NumberFormat("en-IN").format(price)}`;
};

function PricingCard({ plan, billingCycle, selected, onClick }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const isYearly = billingCycle === "yearly";
  const isCustom = plan.id === "scale";
  const isFree = plan.monthly === 0;
  const price = isYearly ? plan.yearly : plan.monthly;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group relative flex min-h-[455px] w-full flex-col overflow-visible rounded-[24px] border-2 p-5 text-left transition-all duration-300 sm:min-h-[485px] sm:p-6 ${
        selected
          ? "border-[#087E80] bg-white shadow-[0_24px_70px_rgba(8,126,128,0.16)]"
          : "border-[#E5EAE5] bg-white shadow-[0_10px_35px_rgba(24,54,48,0.06)] hover:-translate-y-1 hover:border-[#A9D0C5] hover:shadow-[0_20px_45px_rgba(24,54,48,0.10)]"
      }`}
    >
      {selected && (
        <span className="absolute -top-3 left-7 inline-flex items-center gap-1.5 rounded-full bg-[#087E80] px-4 py-1.5 text-[10px] font-extrabold tracking-[0.12em] text-white shadow-lg">
          <Sparkles size={12} />{" " + amritStaticT("SELECTED PLAN")}</span>
      )}

      {plan.popular && (
        <span className="absolute right-5 top-5 rounded-full border border-[#E9D98A] bg-[#FFF8D9] px-3 py-1.5 text-[10px] font-extrabold tracking-[0.08em] text-[#806B18]">{amritStaticT("MOST POPULAR")}</span>
      )}

      <div className="flex items-center gap-4 pr-2">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${
          selected ? "bg-[#E7F4EF] text-[#087E80]" : "bg-[#F1F6F3] text-[#55746B]"
        }`}>
          {isCustom ? <Building2 size={25} /> : <Users size={25} />}
        </span>
        <span className="min-w-0">
          <span className="block text-lg font-extrabold tracking-tight text-[#202B2A] sm:text-xl">
            {plan.name}
          </span>
          <span className="mt-1 block text-sm font-medium text-slate-500">
            {typeof plan.customers === "number"
              ? `${plan.customers.toLocaleString("en-IN")} customer limit`
              : amritStaticT("Flexible customer limit")}
          </span>
        </span>
      </div>

      <div className="mt-6 rounded-2xl bg-[#F7FAF8] px-4 py-5 sm:mt-7 sm:px-5 sm:py-5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[36px] font-black leading-none tracking-[-0.05em] text-[#172B29] sm:text-[42px]">
            {formatPrice(price)}
          </span>
          {!isCustom && !isFree && (
            <span className="text-sm font-medium text-slate-500">
              / {isYearly ? amritStaticT("year") : amritStaticT("month")}
            </span>
          )}
          {isFree && <span className="text-sm font-medium text-slate-500">{amritStaticT("/ forever")}</span>}
        </div>

        {isYearly && !isCustom && !isFree && (
          <p className="mt-3 inline-flex rounded-full bg-[#E5F3EC] px-3 py-1.5 text-xs font-bold text-[#087E80]">
            {formatPrice(Math.round(plan.yearly / 12))}{" " + amritStaticT("per month, billed yearly")}</p>
        )}
        <p className="mt-4 min-h-[48px] text-sm leading-6 text-slate-600">
          {plan.description}
        </p>
      </div>

      <div className="mt-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-400">{amritStaticT("What's included")}</p>
        <div className="mt-3 space-y-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E7F4EF] text-[#087E80]">
              <Check size={14} strokeWidth={3} />
            </span>
            <span className="text-sm font-semibold leading-6 text-[#344340]">
              {typeof plan.customers === "number"
                ? `Manage up to ${plan.customers.toLocaleString("en-IN")} customers`
                : amritStaticT("Custom customer capacity")}
            </span>
          </div>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E7F4EF] text-[#087E80]">
              <Check size={14} strokeWidth={3} />
            </span>
            <span className="text-sm font-semibold leading-6 text-[#344340]">{amritStaticT("Water delivery business management")}</span>
          </div>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E7F4EF] text-[#087E80]">
              <Check size={14} strokeWidth={3} />
            </span>
            <span className="text-sm font-semibold leading-6 text-[#344340]">
              {isCustom ? amritStaticT("Talk to our team about your requirements") : isFree ? amritStaticT("No subscription charge") : amritStaticT("Monthly or yearly billing options")}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-6">
        <span className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-extrabold transition ${
          selected
            ? "bg-[#087E80] text-white shadow-[0_8px_20px_rgba(8,126,128,0.18)]"
            : "bg-[#EAF2EE] text-[#1D4842] group-hover:bg-[#DDEDE6]"
        }`}>
          {isCustom ? amritStaticT("Contact Sales") : isFree ? amritStaticT("Start for Free") : amritStaticT("Choose Plan")}
          <ArrowRight size={17} />
        </span>
      </div>
    </button>
  );
}

export default function PricingSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [activeIndex, setActiveIndex] = useState(2);
  const trackRef = useRef(null);
  const cardRefs = useRef([]);

  const moveToPlan = (index) => {
    const safeIndex = Math.max(0, Math.min(index, plans.length - 1));
    setActiveIndex(safeIndex);
    const container = trackRef.current;
    const card = cardRefs.current[safeIndex];
    if (!container || !card) return;

    container.scrollTo({
      left: card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const container = trackRef.current;
    const card = cardRefs.current[activeIndex];
    if (!container || !card) return;
    container.scrollTo({
      left: card.offsetLeft - (container.clientWidth - card.offsetWidth) / 2,
      behavior: "auto",
    });
  }, []);

  useEffect(() => {
    const container = trackRef.current;
    if (!container) return;
    let frame;

    const handleScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const center = container.getBoundingClientRect().left + container.clientWidth / 2;
        let nearestIndex = 0;
        let nearestDistance = Infinity;

        cardRefs.current.forEach((card, index) => {
          if (!card) return;
          const rect = card.getBoundingClientRect();
          const distance = Math.abs(center - (rect.left + rect.width / 2));
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestIndex = index;
          }
        });

        setActiveIndex((previous) => previous === nearestIndex ? previous : nearestIndex);
      });
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      container.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const activePlan = plans[activeIndex];

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="overflow-hidden bg-[#F4F8F5] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px]">
        <header className="mx-auto max-w-3xl px-5 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D6E8DF] bg-white px-4 py-2 text-[10px] font-extrabold tracking-[0.15em] text-[#087E80] shadow-sm sm:text-xs">
            <Droplets size={15} />{" " + amritStaticT("PRICING FOR WATER BUSINESSES")}</span>
          <h2 id="pricing-heading" className="mt-5 text-3xl font-black tracking-tight text-[#202B2A] sm:text-4xl lg:text-5xl">{amritStaticT("Simple plans.") + " "}<span className="text-[#087E80]">{amritStaticT("Room to grow.")}</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">{amritStaticT("Choose an JalVyapar plan based on your customer base and the needs of your water delivery business.")}</p>
        </header>

        <div className="mt-6 flex justify-center px-4 sm:mt-10">
          <div role="group" aria-label={amritStaticT("Select billing cycle")} className="inline-flex items-center gap-1 rounded-2xl border border-[#E0E9E3] bg-white p-1.5 shadow-sm">
            <button
              type="button"
              aria-pressed={billingCycle === "monthly"}
              onClick={() => setBillingCycle("monthly")}
              className={`rounded-xl px-5 py-3 text-sm font-bold transition ${billingCycle === "monthly" ? "bg-[#087E80] text-white shadow-sm" : "text-slate-500 hover:text-[#202B2A]"}`}
            >{amritStaticT("Monthly")}</button>
            <button
              type="button"
              aria-pressed={billingCycle === "yearly"}
              onClick={() => setBillingCycle("yearly")}
              className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${billingCycle === "yearly" ? "bg-[#087E80] text-white shadow-sm" : "text-slate-500 hover:text-[#202B2A]"}`}
            >{amritStaticT("Yearly") + " "}<span className="rounded-full bg-[#E5F3EC] px-2 py-1 text-[10px] font-extrabold text-[#087E80]">{amritStaticT("Save 2 months")}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-6xl items-center justify-between px-5 sm:px-8">
          <div>
            <p className="text-sm font-extrabold text-[#202B2A]">{amritStaticT("Explore plans")}</p>
            <p className="mt-1 text-xs text-slate-500">{amritStaticT("Plan") + " "}{activeIndex + 1}{" " + amritStaticT("of") + " "}{plans.length}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => moveToPlan(activeIndex - 1)} disabled={activeIndex === 0} aria-label={amritStaticT("Previous plan")} className="flex size-11 items-center justify-center rounded-full border border-[#DCE7E0] bg-white text-[#24433E] transition hover:border-[#087E80] hover:text-[#087E80] disabled:opacity-30">
              <ArrowLeft size={18} />
            </button>
            <button type="button" onClick={() => moveToPlan(activeIndex + 1)} disabled={activeIndex === plans.length - 1} aria-label={amritStaticT("Next plan")} className="flex size-11 items-center justify-center rounded-full border border-[#DCE7E0] bg-white text-[#24433E] transition hover:border-[#087E80] hover:text-[#087E80] disabled:opacity-30">
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          aria-label={amritStaticT("Available pricing plans")}
          className="mt-7 flex snap-x snap-mandatory items-stretch gap-5 overflow-x-auto overflow-y-visible px-[max(20px,calc((100%-310px)/2))] pb-10 pt-5 sm:gap-7 sm:px-[max(32px,calc((100%-340px)/2))]"
          style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
        >
          {plans.map((plan, index) => (
            <div
              key={plan.id}
              ref={(element) => { cardRefs.current[index] = element; }}
              className={`w-[min(calc(100vw-48px), 310px)] shrink-0 snap-center transition-all duration-300 sm:w-[340px] ${
                activeIndex === index ? "scale-100 opacity-100" : "scale-[0.96] opacity-75"
              }`}
            >
              <PricingCard
                plan={plan}
                billingCycle={billingCycle}
                selected={activeIndex === index}
                onClick={() => moveToPlan(index)}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-center gap-2" aria-label={amritStaticT("Choose a pricing plan")}>
          {plans.map((plan, index) => (
            <button
              key={plan.id}
              type="button"
              aria-label={`Select ${plan.name}`}
              aria-current={activeIndex === index ? "true" : undefined}
              onClick={() => moveToPlan(index)}
              className={`h-2.5 rounded-full transition-all duration-300 ${activeIndex === index ? "w-9 bg-[#087E80]" : "w-2.5 bg-[#C8D8CE] hover:bg-[#8EB5A5]"}`}
            />
          ))}
        </div>

        <div className="mx-auto mt-9 max-w-2xl px-5">
          <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#DCE8E0] bg-white p-5 text-center shadow-sm sm:flex-row sm:p-6 sm:text-left">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{amritStaticT("Your selected plan")}</p>
              <h3 className="mt-1 text-xl font-extrabold text-[#202B2A]">{activePlan.name}</h3>
              <p className="mt-1 text-sm text-slate-500">
                {typeof activePlan.customers === "number"
                  ? `Up to ${activePlan.customers.toLocaleString("en-IN")} customers`
                  : amritStaticT("Custom customer capacity")}
              </p>
            </div>
            {activePlan.id === "scale" ? (
              <a href="#contact" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#087E80] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#06696B]">{amritStaticT("Contact Sales") + " "}<ArrowRight size={17} />
              </a>
            ) : (
              <Link to="/signup" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#087E80] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#06696B]">
                {activePlan.monthly === 0 ? amritStaticT("Start for Free") : amritStaticT("Choose Plan")} <ArrowRight size={17} />
              </Link>
            )}
          </div>
        </div>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-[#087E80]" />{" " + amritStaticT("Transparent pricing")}</span>
          <span className="inline-flex items-center gap-2"><Users size={16} className="text-[#087E80]" />{" " + amritStaticT("Customer-based plans")}</span>
          <span className="inline-flex items-center gap-2"><Headset size={16} className="text-[#087E80]" />{" " + amritStaticT("Custom business support")}</span>
        </div>
      </div>

      <style>{`
        #pricing { -webkit-tap-highlight-color: transparent; }
        #pricing ::-webkit-scrollbar { display: none; }
        @media (prefers-reduced-motion: reduce) {
          #pricing * { scroll-behavior: auto !important; transition-duration: 0.01ms !important; }
        }
      `}</style>
    </section>
  );
}

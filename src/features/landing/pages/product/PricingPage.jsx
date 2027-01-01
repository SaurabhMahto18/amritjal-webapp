import SubpageIllustration from "../../components/SubpageIllustration";
import "../../styles/pricing-cards.css";
import "../../styles/pricing-horizon.css";
import { PricingPreview, FAQArt } from "../../components/LandingIllustrations";
import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";

import { useEffect, useId, useState } from "react";
import { getActivePlans } from "../../../subscription/services/subscriptionService";
import { referencePlanCatalog, resolvePublicPlanCatalog } from "./publicPlanCatalog.js";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headset,
  ShieldCheck,
  Sparkles,
  Users,
  Building2,
  Droplets,
  Zap,
  HelpCircle,
  RefreshCw,
} from "lucide-react";

import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";

const faqs = [
  {
    question: "Which JalVyapar plan should I choose?",
    answer:
      "Choose a plan according to the current customer capacity listed in your account. Confirm the active price, billing cycle and feature access before choosing a subscription.",
  },
  {
    question: "What is the difference between monthly and yearly billing?",
    answer:
      "Monthly billing is charged according to the monthly plan price. Yearly billing uses the annual price displayed on the selected plan.",
  },
  {
    question: "Can I change my plan later?",
    answer:
      "Plan changes depend on the subscription options available in your account. Check your subscription settings or contact the JalVyapar team for assistance.",
  },
  {
    question: "What happens when I reach my customer limit?",
    answer:
      "Each plan has a defined customer capacity. Review your current plan and available upgrade options if your business needs more capacity.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "Look for a currently available plan with zero pricing. Confirm its customer capacity and eligibility in your account.",
  },
  {
    question: "How can I get custom pricing?",
    answer:
      "If a custom-price plan is available, contact the JalVyapar team to discuss your capacity and business requirements.",
  },
];

const formatPrice = (price) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(price);

function SectionLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#DCEBEF] bg-white px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#087E80] shadow-sm">
      <span className="size-1.5 rounded-full bg-[#13B8BA]" />
      {children}
    </span>
  );
}

/* Seven capacity-themed vector motifs. Decorative, never a claim about features. */
function PlanArtwork({ kind }) {
  const id = "price-art-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const van = (
    <g stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
      <rect x="20" y="35" width="43" height="29" rx="5" fill="var(--pa-fill)" />
      <path d="M63 44h10l9 11v9H63z" fill="var(--pa-bg)" />
      <path d="M69 46h4l6 9H69z" fill="var(--pa-light)" stroke="none" />
      <circle cx="32" cy="65" r="5.5" fill="var(--al-surface)" />
      <circle cx="72" cy="65" r="5.5" fill="var(--al-surface)" />
      <path d="M39 43c-4 5-7 8-7 12a7 7 0 0 0 14 0c0-4-3-7-7-12z" fill="var(--al-surface)" stroke="none" />
    </g>
  );
  return (
    <div className="ap-price-art" aria-hidden="true">
      <svg viewBox="0 0 96 96" className="ap-price-artwork" fill="none">
        <defs>
          <pattern id={`${id}-dots`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r=".75" fill="currentColor" opacity=".18" />
          </pattern>
        </defs>
        <circle cx="49" cy="49" r="37" fill="var(--pa-light)" opacity=".62" />
        <circle cx="49" cy="49" r="34" stroke="currentColor" opacity=".12" strokeDasharray="3 4" />
        <path d="M8 14h28v24H8zM63 61h25v24H63z" fill={`url(#${id}-dots)`} />
        {kind === "free_start" && <>
          <ellipse cx="48" cy="77" rx="30" ry="5" fill="currentColor" opacity=".12" />
          <path d="M20 44l27-22 27 22v30H20z" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M17 46l30-25 30 25" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="28" y="49" width="12" height="12" rx="2.5" fill="var(--pa-light)" stroke="currentColor" strokeWidth="1.2" />
          <rect x="44" y="51" width="15" height="23" rx="3" fill="var(--pa-fill)" />
          <path d="M62 9c-5 9-13 17-13 25a13 13 0 1 0 26 0c0-8-8-16-13-25z" fill="var(--pa-fill)" stroke="var(--al-surface)" strokeWidth="2.5" />
          <path d="M57 34a5 5 0 0 0 4 5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
        </>}
        {kind === "growth_starter" && <>
          <path d="M48 22L24 50 48 77 73 50 48 22Z" stroke="currentColor" strokeWidth="2" strokeDasharray="3.5 4" />
          {[[48,22],[24,50],[73,50],[48,77]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y})`}>
            <circle r="13" fill="var(--al-surface)" stroke="currentColor" opacity=".95" strokeWidth="1.3"/>
            <circle cy="-3.3" r="3.8" fill="var(--pa-fill)" />
            <path d="M-7 7q0-6 7-6t7 6" fill="var(--pa-light)" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </g>)}
          <circle cx="48" cy="50" r="8.5" fill="var(--pa-fill)" />
          <path d="M44 50h8m-4-4v8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"/>
        </>}
        {kind === "growth" && <>
          <path d="M12 68Q22 83 41 79c17-4 30-11 40-24M22 23h18q15 0 15 15" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 4" opacity=".62" />
          <path d="M21 9c-6 0-10 4-10 10 0 8 10 16 10 16s10-8 10-16c0-6-4-10-10-10z" fill="var(--pa-fill)" />
          <circle cx="21" cy="19" r="3.2" fill="white" />
          {van}
          <circle cx="81" cy="33" r="10" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.4" />
          <path d="m77 33 3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </>}
        {kind === "growth_pro" && <>
          <rect x="14" y="19" width="68" height="57" rx="9" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.5" />
          <path d="M23 29h31m-31 6h16" stroke="currentColor" opacity=".38" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M24 64h48" stroke="currentColor" opacity=".3" strokeWidth="1.4"/>
          {[13,22,33,24,39].map((height,i)=><rect key={i} x={25+i*10} y={64-height} width="6" height={height} rx="2" fill="var(--pa-fill)" opacity={.35+i*.13}/>)}
          <path d="m24 52 13-8 12 3 14-13 9-8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="m66 26 7-1-1 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
          <circle cx="72" cy="73" r="11" fill="var(--pa-bg)" stroke="currentColor" strokeWidth="1.6" />
          <path d="m68 72 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </>}
        {kind === "growth_business" && <>
          <rect x="15" y="13" width="66" height="71" rx="7" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15 50h66M24 21v56M72 21v56" stroke="currentColor" strokeWidth="1.6" opacity=".68"/>
          {[29,44,59].map((x,i)=><g key={i}>
            <rect x={x} y="28" width="10" height="16" rx="3" fill="var(--pa-light)" stroke="currentColor" strokeWidth="1.2" />
            <rect x={x+3} y="25" width="4" height="4" rx="1" fill="var(--pa-fill)" />
            <rect x={x} y="61" width="10" height="13" rx="2" fill="var(--pa-fill)" opacity={.4+i*.17}/>
            <path d={`M${x+5} 61v5`} stroke="var(--al-surface)" strokeWidth="1"/>
          </g>)}
          <path d="M20 45h56M20 75h56" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="76" cy="17" r="10" fill="var(--pa-fill)" stroke="var(--al-surface)" strokeWidth="1.8"/>
          <path d="M72 17h8m-4-4v8" stroke="#fff" strokeWidth="1.7" strokeLinecap="round"/>
        </>}
        {kind === "growth_enterprise" && <>
          <path d="M48 20v16M48 36 20 49m28-13 28 13M20 66v10h56V66" stroke="currentColor" strokeWidth="1.7" strokeDasharray="3.5 4" />
          <path d="M34 20l14-10 14 10v18H34z" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
          <path d="M38 24h7v8h-7zm13 0h7v8h-7z" fill="var(--pa-light)" stroke="currentColor" strokeWidth=".8"/>
          {[20,76].map(x=><g key={x} transform={`translate(${x} 55)`}>
            <path d="M-12-6 0-13 12-6v18h-24z" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M-7 5h14v7H-7z" fill="var(--pa-light)" stroke="currentColor" strokeWidth="1"/>
            <path d="M-7 7h14m-14 2.5h14" stroke="currentColor" strokeWidth=".7"/>
          </g>)}
          <circle cx="48" cy="76" r="8" fill="var(--pa-fill)" /><path d="m44 76 3 3 5-6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </>}
        {kind === "scale" && <>
          <path d="M30 37 11 18m0 0v15m0-15h15M66 37l19-19m0 0H70m15 0v15M30 60 11 79m0 0h15m-15 0V64M66 60l19 19m0 0V64m0 15H70" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" opacity=".55" />
          <rect x="26" y="25" width="44" height="44" rx="12" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.8" />
          <path d="M49 47c-7-14-19-8-19 1s12 15 19 1c7 14 18 8 18-1s-11-15-18-1z" stroke="var(--pa-fill)" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round"/>
          <circle cx="79" cy="48" r="4" fill="var(--pa-fill)" /><circle cx="17" cy="48" r="4" fill="var(--pa-fill)" />
        </>}
        {!["free_start","growth_starter","growth","growth_pro","growth_business","growth_enterprise","scale"].includes(kind) && <>
          <rect x="22" y="20" width="52" height="57" rx="9" fill="var(--al-surface)" stroke="currentColor" strokeWidth="1.6"/>
          <path d="M32 33h31M32 42h22M32 51h27" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" opacity=".55"/>
          <circle cx="64" cy="67" r="12" fill="var(--pa-fill)" stroke="var(--al-surface)" strokeWidth="2"/>
          <path d="m59 67 4 4 7-8" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </>}
      </svg>
    </div>
  );
}

function PricingCard({ plan, billingCycle }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const isYearly = billingCycle === "yearly";
  const isCustom = plan.isCustom;
  const price = isYearly ? plan.yearly : plan.monthly;
  const isFree = !isCustom && price === 0;
  const alternatePrice = isYearly ? plan.monthly : plan.yearly;
  const alternateLabel = isYearly ? "Monthly" : "Yearly";
  const alternateAmount = alternatePrice === null ? amritStaticT("Unavailable") : formatPrice(alternatePrice);
  const customerLabel = plan.customers !== null
    ? `Up to ${plan.customers.toLocaleString("en-IN")} customers`
    : amritStaticT(isCustom ? "Custom customer capacity" : "Customer capacity unavailable");

  return (
    <article className="ap-plan-card ap-price-plan-card" data-popular={Boolean(plan.popular)} data-plan={plan.id} data-reference={plan.reference}>
      <div className="ap-price-card-head">
        <div className="ap-price-head-copy">
          {plan.popular && <span className="ap-price-popular"><Sparkles size={12}/>{amritStaticT("Featured plan")}</span>}
          <h3>{plan.name}</h3>
          <p>{plan.description}</p>
        </div>
        <PlanArtwork kind={plan.id}/>
      </div>

      <div className="ap-price-billing">
        <p className="ap-price-label">{isCustom ? amritStaticT("Flexible pricing") : amritStaticT(plan.reference ? "Reference price" : "Plan price")}</p>
        <div className="ap-price-amount">
          <span className="ap-price-number">{isCustom ? amritStaticT("Custom") : price === null ? amritStaticT("Unavailable") : formatPrice(price)}</span>
          {!isCustom && price !== null && <span className="ap-price-period">/ {isYearly ? amritStaticT("year") : amritStaticT("month")}</span>}
        </div>
        {!isCustom && isYearly && !isFree && price !== null && <p className="ap-price-annual">{amritStaticT("Annual billing")}</p>}
        <div className="ap-price-customer-cap">
          <Users size={17} className="ap-price-cap-icon"/>
          <span>{customerLabel}</span>
        </div>
      </div>

      <div className="ap-price-feature-box">
        <p className="ap-price-label">{amritStaticT("Plan details")}</p>
        <ul>
          <li><span className="ap-price-check"><Check size={12}/></span><span>{isCustom ? amritStaticT("Custom pricing discussion") : `${amritStaticT(alternateLabel)}: ${alternateAmount}`}</span></li>
          <li><span className="ap-price-check"><ShieldCheck size={13}/></span><span>{amritStaticT("Feature access and eligibility depend on the selected subscription.")}</span></li>
          {plan.reference && <li><span className="ap-price-check"><HelpCircle size={13}/></span><span>{amritStaticT("Reference details only. Confirm availability in your account.")}</span></li>}
        </ul>
      </div>
      <div className="ap-price-cta">
        {isCustom ? (
          <a href="mailto:care.amritjal@gmail.com" className="ap-price-button">{amritStaticT("Contact Sales")}<ArrowUpRight size={16}/></a>
        ) : (
          <Link to="/signup" className="ap-price-button">{amritStaticT(plan.reference || price === null ? "Check plan availability" : isFree ? "Start for Free" : "Choose Plan")}<ArrowRight size={16}/></Link>
        )}
      </div>
    </article>
  );
}

function ComparisonTable() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const rows = [
    ["Customer management", true],
    ["Delivery management", true],
    ["Jar inventory records", true],
    ["Payment records", true],
    ["Billing records", true],
    ["Expense management", true],
    ["Business reports", true],
  ];

  return (
    <div className="overflow-hidden rounded-[22px] border border-[#E5EBEF] bg-white shadow-sm">
      <div className="border-b border-[#E5EBEF] px-5 py-5 sm:px-7">
        <h3 className="text-lg font-extrabold text-[#173451]">{amritStaticT("Plan features at a glance")}</h3>
        <p className="mt-1 text-xs text-[#718596]">{amritStaticT("These are workspace capabilities, not guaranteed access for a particular subscription.")}</p>
      </div>

      <div className="divide-y divide-[#EDF1F3]">
        {rows.map(([label, available]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7"
          >
            <span className="text-xs font-semibold text-[#526575]">
              {label}
            </span>

            {available && (
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-[#087E80]">
                <CheckCircle2 size={15} />{amritStaticT("Platform feature")}</span>
            )}
          </div>
        ))}
      </div>

      <p className="border-t border-[#EDF1F3] bg-[#F8FAF9] px-5 py-4 text-[10px] leading-5 text-[#8291A0] sm:px-7">{amritStaticT("Customer limits and plan-specific availability are determined by the selected subscription. Confirm the applicable feature access before purchasing.")}</p>
    </div>
  );
}

function FAQItem({ item, index }) {
  return (
    <details className="group rounded-2xl border border-[#E5EBEF] bg-white p-5 transition-colors open:border-[#B9DAD0] open:bg-[#F8FBF9] sm:p-6">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
        <span className="flex items-start gap-3 text-sm font-extrabold text-[#173451]">
          <span className="text-xs font-extrabold text-[#087E80]">
            {String(index + 1).padStart(2, "0")}
          </span>
          {item.question}
        </span>

        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EAF5F0] text-[#087E80] transition-transform group-open:rotate-180">
          <ChevronDown size={16} />
        </span>
      </summary>

      <p className="mt-4 pl-8 text-xs leading-7 text-[#718596] sm:text-sm">
        {item.answer}
      </p>
    </details>
  );
}

export default function PricingPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [catalog, setCatalog] = useState(() => ({ status: "loading", plans: referencePlanCatalog().plans }));
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let disposed = false;
    let finished = false;
    setCatalog({ status: "loading", plans: referencePlanCatalog().plans });
    const finish = (next) => {
      if (disposed || finished) return;
      finished = true;
      clearTimeout(timer);
      setCatalog(next);
    };
    const timer = setTimeout(() => finish(referencePlanCatalog()), 10000);
    Promise.resolve()
      .then(getActivePlans)
      .then((rows) => finish(resolvePublicPlanCatalog(rows)))
      .catch(() => finish(referencePlanCatalog()));
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [retry]);

  const visiblePlans = catalog.plans;

  return (
    <div className="al-home min-h-screen w-full ap-public ap-pricing-page jv-pricing-horizon">
      <LandingNavbar />

      <main className="relative min-w-0">
        {/* HERO */}
        <section className="ap-product-hero relative isolate overflow-hidden bg-[#071B2D] px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:px-14">
          <div className="pointer-events-none absolute -right-32 -top-40 size-[420px] rounded-full bg-[#087E80]/20 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 size-[350px] rounded-full bg-[#13B8BA]/10 blur-[100px]" />

          <div className="relative z-10 mx-auto max-w-[1240px]">
            <nav
              aria-label={amritStaticT("Breadcrumb")}
              className="mb-10 flex items-center gap-2 text-xs font-medium text-[#91A6B6]"
            >
              <Link to="/" className="transition hover:text-[#13B8BA]">{amritStaticT("Home")}</Link>
              <span>/</span>
              <span aria-current="page" className="text-white">{amritStaticT("Pricing")}</span>
            </nav>

            <div className="jv-price-hero-grid"><div className="jv-price-hero-copy">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#A8C5D1]">
                <Sparkles size={13} className="text-[#13B8BA]" />{amritStaticT("Review your subscription options")}</span>

              <h1 className="mt-6 text-[38px] font-black leading-[1.1] tracking-[-0.045em] text-white sm:text-5xl lg:text-[58px]">{amritStaticT("Choose the right plan")}<span className="block text-[#13B8BA]">{amritStaticT("for your business.")}</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#A7B8C5] sm:text-base sm:leading-8">{amritStaticT("Review subscription prices and customer capacities to find the option that fits your water delivery business.")}</p>

              <div className="mt-8 flex flex-wrap justify-center gap-5 text-xs font-medium text-[#A7B8C5]">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[#13B8BA]" />{amritStaticT("Transparent plan pricing")}</span>
                <span className="flex items-center gap-2">
                  <Users size={15} className="text-[#13B8BA]" />{amritStaticT("Customer-based plans")}</span>
                <span className="flex items-center gap-2">
                  <Headset size={15} className="text-[#13B8BA]" />{amritStaticT("Custom business support")}</span>
              </div>
            </div><div className="jv-price-hero-art" aria-hidden="true"><div className="jv-price-orbit"><img src="/jalvyapar-mark.svg" alt="" width="76" height="76"/><span/><span/><span/></div><PricingPreview/></div></div>
          </div>
        </section>

        {/* PRICING PLANS */}
        <section className="ap-content ap-pricing-plans bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="jv-price-toolbar"><div className="jv-price-toolbar-copy">
              <SectionLabel>{amritStaticT("Find your plan")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Plans for every business size")}</h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-[#718596]">{amritStaticT("Compare customer capacity and pricing to find the plan that fits your current business requirements.")}</p>

              </div>{/* BILLING TOGGLE */}
              <div
                role="group"
                aria-label={amritStaticT("Select billing cycle")}
                className="jv-billing-switch inline-flex items-center gap-1 rounded-xl border border-[#E0E8E9] bg-white p-1.5 shadow-sm"
              >
                <button
                  type="button"
                  aria-pressed={billingCycle === "monthly"}
                  onClick={() => setBillingCycle("monthly")}
                  className={`rounded-lg px-5 py-2.5 text-xs font-bold transition ${
                    billingCycle === "monthly"
                      ? "bg-[#087E80] text-white shadow-sm"
                      : "text-[#718596] hover:text-[#173451]"
                  }`}
                >{amritStaticT("Monthly")}</button>

                <button
                  type="button"
                  aria-pressed={billingCycle === "yearly"}
                  onClick={() => setBillingCycle("yearly")}
                  className={`rounded-lg px-5 py-2.5 text-xs font-bold transition ${
                    billingCycle === "yearly"
                      ? "bg-[#087E80] text-white shadow-sm"
                      : "text-[#718596] hover:text-[#173451]"
                  }`}
                >{amritStaticT("Yearly")}</button>
              </div>
            </div>

            {/* Actual public catalog is authoritative; app fallback is reference only. */}
            {catalog.status === "loading" && (
              <div className="ap-price-catalog-status" role="status" aria-live="polite">
                <span className="ap-price-catalog-icon"><RefreshCw size={18}/></span>
                <div><strong>{amritStaticT("Loading current plans…")}</strong><p>{amritStaticT("Reference prices are shown while the current catalog is checked.")}</p></div>
              </div>
            )}
            {catalog.status === "reference" && (
              <div className="ap-price-catalog-status ap-price-catalog-reference" role="status" aria-live="polite">
                <span className="ap-price-catalog-icon"><HelpCircle size={20}/></span>
                <div>
                  <strong>{amritStaticT("Live pricing is unavailable")}</strong>
                  <p>{amritStaticT("These are reference prices from the app's fallback catalog, not confirmed current offers. Sign in to check active plans, prices and feature access before choosing a subscription.")}</p>
                </div>
                <div className="ap-price-catalog-actions"><Link to="/login" className="ap-price-catalog-retry">{amritStaticT("Sign in")}</Link><button type="button" className="ap-price-catalog-retry" onClick={() => setRetry(value => value + 1)}><RefreshCw size={14}/>{amritStaticT("Retry")}</button></div>
              </div>
            )}
            {/* PLAN GRID */}
            <div className="ap-price-grid" data-plan-count={visiblePlans.length}>
              {visiblePlans.map((plan) => (
                <PricingCard
                  key={plan.id}
                  plan={plan}
                  billingCycle={billingCycle}
                />
              ))}
            </div>

            <p className="mx-auto mt-7 max-w-3xl text-center text-[10px] leading-5 text-[#8291A0]">{amritStaticT("Prices are displayed in Indian Rupees (INR). Confirm the current price, customer limits, any applicable taxes and plan-specific access in your account before choosing a subscription.")}</p>
          </div>
        </section>

        {/* COMPARISON */}
        <section className="ap-content ap-pricing-comparison bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="ap-pricing-split mx-auto max-w-[1240px]">
            <div className="ap-pricing-intro">
              <SectionLabel>{amritStaticT("Compare your options")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Understand your plan")}</h2>

              <p className="mt-3 text-sm leading-7 text-[#718596]">{amritStaticT("Review actual workspace capabilities. Feature access depends on the selected plan.")}</p>


            <div className="ap-compare-art"><PricingPreview/></div>
            </div>
            <div className="ap-pricing-content"><ComparisonTable /></div>
          </div>
        </section>

        {/* WHY JALVYAPAR */}
        <section className="ap-content ap-pricing-benefits bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <SectionLabel>{amritStaticT("Why choose JalVyapar")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("More organised business operations")}</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Zap,
                  title: "Simplified operations",
                  description:
                    "Bring customer, delivery and business records into one organised workspace.",
                },
                {
                  icon: Users,
                  title: "Customer-based plans",
                  description:
                    "Review customer capacity according to your business requirements.",
                },
                {
                  icon: ShieldCheck,
                  title: "Clear plan selection",
                  description:
                    "Review available plans and pricing before choosing a subscription.",
                },
              ].map((item,index) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="ap-price-benefit-card rounded-[20px] border border-[#E4EBEF] bg-white p-6 shadow-sm"
                  >
                    <div className="ap-price-benefit-copy"><span className="flex size-11 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#087E80]">
                      <Icon size={21} />
                    </span>


                    <h3 className="mt-5 text-base font-extrabold text-[#173451]">
                      {amritStaticT(item.title)}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-[#718596]">
                      {item.description}
                    </p></div><SubpageIllustration compact kind={["setup","customer","security"][index]}/>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="ap-content ap-pricing-faq bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="ap-pricing-split mx-auto max-w-[1240px]">
            <div className="ap-pricing-intro">
              <SectionLabel>{amritStaticT("Pricing questions")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Frequently asked questions")}</h2>

              <p className="mt-3 text-sm leading-7 text-[#718596]">{amritStaticT("Everything you need to know before selecting a plan.")}</p>


            <div className="ap-faq-art-wrap"><FAQArt/></div>
            </div>
            <div className="ap-pricing-content space-y-3">
              {faqs.map((item, index) => (
                <FAQItem
                  key={item.question}
                  item={item}
                  index={index}
                />
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="ap-cta-block ap-pricing-final bg-[#071B2D] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#102F42] to-[#0B2436] px-6 py-10 text-center sm:px-10 sm:py-14">
            <div className="pointer-events-none absolute -right-20 -top-32 size-72 rounded-full bg-[#13B8BA]/15 blur-[80px]" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#13B8BA]/20 bg-[#13B8BA]/10 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#58D4D1]">
                <Droplets size={13} />{amritStaticT("Start managing smarter")}</span>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-white sm:text-4xl">{amritStaticT("Find the right plan for")}<span className="block text-[#13B8BA]">{amritStaticT("your water business.")}</span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#A7B8C5]">{amritStaticT("Start organising your customers, deliveries and business operations with JalVyapar.")}</p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#13B8BA] px-6 text-sm font-extrabold text-[#071B2D] transition hover:bg-[#32CDCE]"
                >{amritStaticT("Create account")}<ArrowRight size={17} />
                </Link>

                <a
                  href="mailto:care.amritjal@gmail.com"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-6 text-sm font-bold text-white transition hover:bg-white/10"
                >{amritStaticT("Talk to our team")}<ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

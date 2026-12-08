
import { useEffect, useMemo, useState } from "react";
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
} from "lucide-react";

import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";

const plans = [
  {
    id: "free_start",
    name: "Free Start",
    customers: 25,
    monthly: 0,
    yearly: 0,
    description: "A simple starting point for small water businesses.",
    features: [
      "Up to 25 customers",
      "Customer management",
      "Delivery management",
      "Basic jar management",
      "Payment records",
      "Business overview",
    ],
  },
  {
    id: "growth_starter",
    name: "Growth Starter",
    customers: 50,
    monthly: 59,
    yearly: 590,
    description: "For businesses ready to organise daily operations.",
    features: [
      "Up to 50 customers",
      "Customer management",
      "Delivery management",
      "Jar inventory management",
      "Payment tracking",
      "Business records",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    customers: 100,
    monthly: 109,
    yearly: 1090,
    description: "For growing businesses managing more customers.",
    popular: true,
    features: [
      "Up to 100 customers",
      "Customer management",
      "Delivery management",
      "Jar inventory management",
      "Payment and billing records",
      "Expense management",
      "Business reports",
    ],
  },
  {
    id: "growth_pro",
    name: "Growth Pro",
    customers: 250,
    monthly: 349,
    yearly: 3490,
    description: "More capacity for established delivery businesses.",
    features: [
      "Up to 250 customers",
      "Customer management",
      "Delivery management",
      "Jar inventory management",
      "Payment and billing records",
      "Expense management",
      "Business reports",
    ],
  },
  {
    id: "growth_business",
    name: "Growth Business",
    customers: 500,
    monthly: 699,
    yearly: 6990,
    description: "For larger operations with a growing customer base.",
    features: [
      "Up to 500 customers",
      "Customer management",
      "Delivery management",
      "Jar inventory management",
      "Payment and billing records",
      "Expense management",
      "Business reports",
    ],
  },
  {
    id: "growth_enterprise",
    name: "Growth Enterprise",
    customers: 1000,
    monthly: 1299,
    yearly: 12990,
    description: "For high-volume water distribution businesses.",
    features: [
      "Up to 1,000 customers",
      "Customer management",
      "Delivery management",
      "Jar inventory management",
      "Payment and billing records",
      "Expense management",
      "Business reports",
    ],
  },
  {
    id: "scale",
    name: "Scale",
    customers: "Custom",
    monthly: null,
    yearly: null,
    description: "Flexible pricing for large-scale operations.",
    features: [
      "Custom customer capacity",
      "Business-specific requirements",
      "Distribution operations",
      "Flexible business setup",
      "Custom pricing discussion",
      "Contact our team",
    ],
  },
];

const faqs = [
  {
    question: "Which Amrit Jal plan should I choose?",
    answer:
      "Choose a plan according to the number of customers you manage. Free Start is suitable for smaller businesses, while the Growth plans support progressively larger customer bases. Scale is available for custom requirements.",
  },
  {
    question: "What is the difference between monthly and yearly billing?",
    answer:
      "Monthly billing is charged according to the monthly plan price. Yearly billing uses the annual price displayed on the selected plan.",
  },
  {
    question: "Can I change my plan later?",
    answer:
      "Plan changes depend on the subscription options available in your account. Check your subscription settings or contact the Amrit Jal team for assistance.",
  },
  {
    question: "What happens when I reach my customer limit?",
    answer:
      "Each plan has a defined customer capacity. Review your current plan and available upgrade options if your business needs more capacity.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "Yes. The Free Start plan is listed with a price of ₹0 and supports up to 25 customers.",
  },
  {
    question: "How can I get custom pricing?",
    answer:
      "Choose the Scale plan and contact the Amrit Jal team to discuss your business requirements and custom pricing.",
  },
];

const formatPrice = (price) => {
  if (price === null) return "Custom";

  return `₹${new Intl.NumberFormat("en-IN").format(price)}`;
};

function SectionLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#DCEBEF] bg-white px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#087E80] shadow-sm">
      <span className="size-1.5 rounded-full bg-[#13B8BA]" />
      {children}
    </span>
  );
}

function PricingCard({ plan, billingCycle }) {
  const isYearly = billingCycle === "yearly";
  const isCustom = plan.id === "scale";
  const price = isYearly ? plan.yearly : plan.monthly;

  const isFree = plan.monthly === 0;

  return (
    <article
      className={`relative flex h-full min-w-0 flex-col rounded-[23px] border bg-white p-5 transition-all duration-300 hover:-translate-y-1 sm:p-6 ${
        plan.popular
          ? "border-[#087E80] shadow-[0_14px_40px_rgba(8,126,128,0.13)]"
          : "border-[#E5EBEF] shadow-[0_4px_18px_rgba(36,38,43,0.035)] hover:border-[#B9DAD0] hover:shadow-lg"
      }`}
    >
      {plan.popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#087E80] px-4 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow-md">
          <Sparkles size={11} className="mr-1 inline" />
          Most Popular
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-[#173451]">
            {plan.name}
          </h3>

          <p className="mt-2 min-h-10 text-xs leading-5 text-[#718596]">
            {plan.description}
          </p>
        </div>

        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
            plan.popular
              ? "bg-[#087E80] text-white"
              : "bg-[#EAF5F0] text-[#087E80]"
          }`}
        >
          {isCustom ? <Building2 size={19} /> : <Droplets size={19} />}
        </span>
      </div>

      <div className="mt-6 border-y border-[#EDF1F3] py-5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8291A0]">
          {isCustom ? "Flexible pricing" : "Plan price"}
        </p>

        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-[32px] font-black tracking-tight text-[#071B2D]">
            {formatPrice(price)}
          </span>

          {!isCustom && (
            <span className="text-xs font-medium text-[#8291A0]">
              / {isYearly ? "year" : "month"}
            </span>
          )}
        </div>

        {!isCustom && isYearly && !isFree && (
          <p className="mt-1 text-[10px] font-semibold text-[#087E80]">
            Annual billing
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#F4F8F7] px-3 py-2.5">
          <Users size={15} className="shrink-0 text-[#087E80]" />
          <span className="text-xs font-bold text-[#405168]">
            {typeof plan.customers === "number"
              ? `Up to ${plan.customers} customers`
              : "Custom customer capacity"}
          </span>
        </div>
      </div>

      <div className="mt-5 flex-1">
        <p className="mb-4 text-[10px] font-extrabold uppercase tracking-wider text-[#8291A0]">
          Plan includes
        </p>

        <ul className="space-y-3">
          {plan.features.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-xs leading-5 text-[#526575]"
            >
              <Check
                size={15}
                className="mt-0.5 shrink-0 text-[#087E80]"
                strokeWidth={2.5}
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-7">
        {isCustom ? (
          <Link
            to="/contact"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#087E80] bg-white px-4 py-3 text-xs font-extrabold text-[#087E80] transition hover:bg-[#087E80] hover:text-white"
          >
            Contact Sales
            <ArrowUpRight size={15} />
          </Link>
        ) : (
          <Link
            to="/signup"
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold transition ${
              plan.popular
                ? "bg-[#087E80] text-white shadow-[0_6px_18px_rgba(8,126,128,0.15)] hover:bg-[#06696B]"
                : "bg-[#EDF5F2] text-[#087E80] hover:bg-[#087E80] hover:text-white"
            }`}
          >
            {isFree ? "Start for Free" : "Choose Plan"}
            <ArrowRight size={15} />
          </Link>
        )}
      </div>
    </article>
  );
}

function ComparisonTable() {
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
        <h3 className="text-lg font-extrabold text-[#173451]">
          Plan features at a glance
        </h3>
        <p className="mt-1 text-xs text-[#718596]">
          Review the business capabilities listed for Amrit Jal plans.
        </p>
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
                <CheckCircle2 size={15} />
                Platform feature
              </span>
            )}
          </div>
        ))}
      </div>

      <p className="border-t border-[#EDF1F3] bg-[#F8FAF9] px-5 py-4 text-[10px] leading-5 text-[#8291A0] sm:px-7">
        Customer limits and plan-specific availability are determined by
        the selected subscription. Confirm the applicable feature access
        before purchasing.
      </p>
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
  const [billingCycle, setBillingCycle] = useState("monthly");

  const visiblePlans = useMemo(() => plans, []);

  useEffect(() => {
    const title =
      "Pricing Plans | Water Jar Business Management Software | Amrit Jal";

    const description =
      "Explore Amrit Jal pricing plans for water jar suppliers, RO businesses and distributors. Compare Free Start, Growth and Scale plans with monthly and yearly billing options.";

    const canonicalUrl = `${window.location.origin}/pricing`;

    document.title = title;

    const updateMeta = (selector, attribute, key, content) => {
      let element = document.head.querySelector(selector);

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    const updateLink = (rel, href) => {
      let element = document.head.querySelector(
        `link[rel="${rel}"]`
      );

      if (!element) {
        element = document.createElement("link");
        element.setAttribute("rel", rel);
        document.head.appendChild(element);
      }

      element.setAttribute("href", href);
    };

    updateMeta(
      'meta[name="description"]',
      "name",
      "description",
      description
    );

    updateMeta(
      'meta[name="robots"]',
      "name",
      "robots",
      "index, follow"
    );

    updateMeta(
      'meta[name="googlebot"]',
      "name",
      "googlebot",
      "index, follow"
    );

    updateMeta(
      'meta[property="og:title"]',
      "property",
      "og:title",
      title
    );

    updateMeta(
      'meta[property="og:description"]',
      "property",
      "og:description",
      description
    );

    updateMeta(
      'meta[property="og:type"]',
      "property",
      "og:type",
      "website"
    );

    updateMeta(
      'meta[property="og:url"]',
      "property",
      "og:url",
      canonicalUrl
    );

    updateMeta(
      'meta[name="twitter:card"]',
      "name",
      "twitter:card",
      "summary_large_image"
    );

    updateMeta(
      'meta[name="twitter:title"]',
      "name",
      "twitter:title",
      title
    );

    updateMeta(
      'meta[name="twitter:description"]',
      "name",
      "twitter:description",
      description
    );

    updateLink("canonical", canonicalUrl);

    const productSchema = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Amrit Jal Water Business Management Software",
      description,
      brand: {
        "@type": "Brand",
        name: "Amrit Jal",
      },
      offers: plans
        .filter((plan) => plan.monthly !== null)
        .map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          price: String(plan.monthly),
          priceCurrency: "INR",
          url: canonicalUrl,
          availability: "https://schema.org/InStock",
        })),
    };

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    };

    const addSchema = (id, data) => {
      let script = document.getElementById(id);

      if (!script) {
        script = document.createElement("script");
        script.id = id;
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }

      script.textContent = JSON.stringify(data);
    };

    addSchema("amrit-jal-pricing-schema", productSchema);
    addSchema("amrit-jal-pricing-faq-schema", faqSchema);

    return () => {
      document.title =
        "Amrit Jal – Water Delivery & Jar Business Management Software";

      document.getElementById("amrit-jal-pricing-schema")?.remove();
      document.getElementById("amrit-jal-pricing-faq-schema")?.remove();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FCFCFA] text-[#071B2D]">
      <LandingNavbar />

      <main>
        {/* HERO */}
        <section className="relative isolate overflow-hidden bg-[#071B2D] px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:px-14">
          <div className="pointer-events-none absolute -right-32 -top-40 size-[420px] rounded-full bg-[#087E80]/20 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-40 -left-24 size-[350px] rounded-full bg-[#13B8BA]/10 blur-[100px]" />

          <div className="relative z-10 mx-auto max-w-[1240px]">
            <nav
              aria-label="Breadcrumb"
              className="mb-10 flex items-center gap-2 text-xs font-medium text-[#91A6B6]"
            >
              <Link to="/" className="transition hover:text-[#13B8BA]">
                Home
              </Link>
              <span>/</span>
              <span aria-current="page" className="text-white">
                Pricing
              </span>
            </nav>

            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#A8C5D1]">
                <Sparkles size={13} className="text-[#13B8BA]" />
                Simple & transparent pricing
              </span>

              <h1 className="mt-6 text-[38px] font-black leading-[1.1] tracking-[-0.045em] text-white sm:text-5xl lg:text-[58px]">
                Choose the right plan
                <span className="block text-[#13B8BA]">
                  for your business.
                </span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#A7B8C5] sm:text-base sm:leading-8">
                Start with the essentials and choose the customer capacity
                that matches your water delivery business. Simple plans
                for every stage of growth.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-5 text-xs font-medium text-[#A7B8C5]">
                <span className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[#13B8BA]" />
                  Transparent plan pricing
                </span>
                <span className="flex items-center gap-2">
                  <Users size={15} className="text-[#13B8BA]" />
                  Customer-based plans
                </span>
                <span className="flex items-center gap-2">
                  <Headset size={15} className="text-[#13B8BA]" />
                  Custom business support
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING PLANS */}
        <section className="bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="mb-8 flex flex-col items-center text-center">
              <SectionLabel>Find your plan</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">
                Plans for every business size
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-7 text-[#718596]">
                Compare customer capacity and pricing to find the plan
                that fits your current business requirements.
              </p>

              {/* BILLING TOGGLE */}
              <div
                role="group"
                aria-label="Select billing cycle"
                className="mt-7 inline-flex items-center gap-1 rounded-xl border border-[#E0E8E9] bg-white p-1.5 shadow-sm"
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
                >
                  Monthly
                </button>

                <button
                  type="button"
                  aria-pressed={billingCycle === "yearly"}
                  onClick={() => setBillingCycle("yearly")}
                  className={`rounded-lg px-5 py-2.5 text-xs font-bold transition ${
                    billingCycle === "yearly"
                      ? "bg-[#087E80] text-white shadow-sm"
                      : "text-[#718596] hover:text-[#173451]"
                  }`}
                >
                  Yearly
                </button>
              </div>
            </div>

            {/* PLAN GRID */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visiblePlans.map((plan) => (
                <PricingCard
                  key={plan.id}
                  plan={plan}
                  billingCycle={billingCycle}
                />
              ))}
            </div>

            <p className="mx-auto mt-7 max-w-3xl text-center text-[10px] leading-5 text-[#8291A0]">
              Prices are displayed in Indian Rupees (INR). Applicable
              taxes, subscription conditions and plan-specific
              availability should be confirmed during checkout.
            </p>
          </div>
        </section>

        {/* COMPARISON */}
        <section className="bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[900px]">
            <div className="mb-8 text-center">
              <SectionLabel>Compare your options</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">
                Understand your plan
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#718596]">
                Review the key business capabilities available across
                the Amrit Jal platform.
              </p>
            </div>

            <ComparisonTable />
          </div>
        </section>

        {/* WHY AMRIT JAL */}
        <section className="bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[1240px]">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <SectionLabel>Why choose Amrit Jal</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">
                More organised business operations
              </h2>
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
                    "Choose customer capacity according to your business requirements.",
                },
                {
                  icon: ShieldCheck,
                  title: "Clear plan selection",
                  description:
                    "Review available plans and pricing before choosing a subscription.",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="rounded-[20px] border border-[#E4EBEF] bg-white p-6 shadow-sm"
                  >
                    <span className="flex size-11 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#087E80]">
                      <Icon size={21} />
                    </span>

                    <h3 className="mt-5 text-base font-extrabold text-[#173451]">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-[#718596]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[900px]">
            <div className="mb-8 text-center">
              <SectionLabel>Pricing questions</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">
                Frequently asked questions
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#718596]">
                Everything you need to know before selecting a plan.
              </p>
            </div>

            <div className="space-y-3">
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
        <section className="bg-[#071B2D] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#102F42] to-[#0B2436] px-6 py-10 text-center sm:px-10 sm:py-14">
            <div className="pointer-events-none absolute -right-20 -top-32 size-72 rounded-full bg-[#13B8BA]/15 blur-[80px]" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#13B8BA]/20 bg-[#13B8BA]/10 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#58D4D1]">
                <Droplets size={13} />
                Start managing smarter
              </span>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-white sm:text-4xl">
                Find the right plan for
                <span className="block text-[#13B8BA]">
                  your water business.
                </span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#A7B8C5]">
                Start organising your customers, deliveries and business
                operations with Amrit Jal.
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#13B8BA] px-6 text-sm font-extrabold text-[#071B2D] transition hover:bg-[#32CDCE]"
                >
                  Start Free
                  <ArrowRight size={17} />
                </Link>

                <Link
                  to="/contact"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-6 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Talk to our team
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

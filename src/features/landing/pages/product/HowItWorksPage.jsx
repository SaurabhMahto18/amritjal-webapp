
import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Users,
  Truck,
  Package,
  Wallet,
  BarChart3,
  Settings,
  ClipboardList,
  Smartphone,
  ShieldCheck,
  Clock3,
} from "lucide-react";

import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";

const steps = [
  {
    number: "01",
    title: "Set Up Your Business",
    description:
      "Start by setting up your water delivery business. Organize your business information and prepare your workspace to manage daily operations.",
    icon: Settings,
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    number: "02",
    title: "Add Your Customers",
    description:
      "Create customer records with their contact information and delivery details. Keep your customer information organized in one place.",
    icon: Users,
    color: "bg-blue-50 text-blue-700",
  },
  {
    number: "03",
    title: "Manage Daily Deliveries",
    description:
      "Record customer deliveries and keep track of daily orders. Maintain a clear view of your delivery activities.",
    icon: Truck,
    color: "bg-violet-50 text-violet-700",
  },
  {
    number: "04",
    title: "Track Jar Inventory",
    description:
      "Monitor jar-related transactions and keep track of jars distributed and returned through your business operations.",
    icon: Package,
    color: "bg-amber-50 text-amber-700",
  },
  {
    number: "05",
    title: "Record Payments",
    description:
      "Maintain payment records and monitor customer balances. Keep your business payment information organized.",
    icon: Wallet,
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    number: "06",
    title: "Review Business Performance",
    description:
      "Review your business activity, deliveries, payments and expenses to understand how your water delivery business is performing.",
    icon: BarChart3,
    color: "bg-indigo-50 text-indigo-700",
  },
];

const benefits = [
  {
    icon: ClipboardList,
    title: "Organized Operations",
    description:
      "Keep customer, delivery and payment information organized in one place.",
  },
  {
    icon: Clock3,
    title: "Save Administrative Time",
    description:
      "Reduce repetitive manual record keeping and simplify everyday business tasks.",
  },
  {
    icon: Smartphone,
    title: "Manage From One Place",
    description:
      "Access your business information through a centralized management system.",
  },
  {
    icon: ShieldCheck,
    title: "Better Business Visibility",
    description:
      "Get a clearer overview of your business records and daily activities.",
  },
];

const faqs = [
  {
    question: "What is Amrit Jal?",
    answer:
      "Amrit Jal is water delivery and jar business management software designed to help water suppliers organize customers, deliveries, jar inventory, payments, invoices and expenses.",
  },
  {
    question: "Who can use Amrit Jal?",
    answer:
      "Water jar suppliers, packaged drinking water distributors and local water delivery businesses can use Amrit Jal to manage their business operations.",
  },
  {
    question: "Do I need technical knowledge to use it?",
    answer:
      "Amrit Jal is designed to make common water delivery business activities easier to manage through an organized software interface.",
  },
  {
    question: "Can I manage customer payments?",
    answer:
      "Amrit Jal helps you maintain customer payment records and monitor outstanding balances.",
  },
  {
    question: "Can I track water jar inventory?",
    answer:
      "You can use jar inventory and transaction records to keep track of jars distributed and returned in your business.",
  },
  {
    question: "How can I get started?",
    answer:
      "Visit the signup page to get started with Amrit Jal and explore the available business management features.",
  },
];

function HowItWorksPage() {
  useEffect(() => {
    const title =
      "How It Works | Water Delivery Management Software – Amrit Jal";

    const description =
      "Learn how Amrit Jal helps water jar suppliers manage customers, daily deliveries, jar inventory, payments and business operations step by step.";

    const canonicalUrl = `${window.location.origin}/how-it-works`;

    document.title = title;

    const setMeta = (attribute, key, content) => {
      let element = document.querySelector(
        `meta[${attribute}="${key}"]`
      );

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    setMeta("name", "description", description);
    setMeta(
      "name",
      "robots",
      "index, follow, max-image-preview:large"
    );
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:type", "website");
    setMeta("property", "og:url", canonicalUrl);
    setMeta("property", "og:site_name", "Amrit Jal");
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);

    let canonical = document.querySelector(
      'link[rel="canonical"]'
    );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }

    canonical.setAttribute("href", canonicalUrl);

    const structuredData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          name: title,
          description,
          url: canonicalUrl,
          isPartOf: {
            "@type": "WebSite",
            name: "Amrit Jal",
          },
        },
        {
          "@type": "HowTo",
          name: "How to Manage a Water Delivery Business with Amrit Jal",
          description:
            "A step-by-step overview of organizing a water jar delivery business using Amrit Jal.",
          step: steps.map((step) => ({
            "@type": "HowToStep",
            name: step.title,
            text: step.description,
          })),
        },
        {
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        },
      ],
    };

    let schema = document.querySelector(
      'script[data-page-schema="how-it-works"]'
    );

    if (!schema) {
      schema = document.createElement("script");
      schema.type = "application/ld+json";
      schema.setAttribute("data-page-schema", "how-it-works");
      document.head.appendChild(schema);
    }

    schema.textContent = JSON.stringify(structuredData);

    return () => {
      schema.remove();
    };
  }, []);

  return (
    <>
      <LandingNavbar />

      <main className="overflow-hidden bg-white text-slate-800">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#071B2D] px-4 py-20 text-white sm:px-6 lg:py-28">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-200">
                <CheckCircle2 size={16} />
                Simple. Organized. Efficient.
              </span>

              <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                How Amrit Jal
                <span className="block text-[#13B8BA]">
                  Works
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                Manage your water jar delivery business with a
                structured workflow. Organize customers, track
                deliveries, maintain jar records and manage
                payments from one place.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#13B8BA] px-6 py-3.5 font-semibold text-[#071B2D] transition hover:bg-cyan-300"
                >
                  Get Started
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/features"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10"
                >
                  Explore Features
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-teal-300" />
                  Customer records
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-teal-300" />
                  Delivery tracking
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-teal-300" />
                  Payment records
                </span>
              </div>
            </div>

            {/* Workflow Preview */}
            <div className="relative mx-auto w-full max-w-lg">
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                  <div>
                    <p className="text-sm text-slate-400">
                      Business workflow
                    </p>
                    <h2 className="mt-1 text-xl font-semibold text-white">
                      Your Business Overview
                    </h2>
                  </div>
                  <div className="rounded-xl bg-teal-400/10 p-3 text-teal-300">
                    <BarChart3 size={24} />
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {[
                    {
                      label: "Customer Management",
                      icon: Users,
                    },
                    {
                      label: "Daily Deliveries",
                      icon: Truck,
                    },
                    {
                      label: "Jar Inventory",
                      icon: Package,
                    },
                    {
                      label: "Payment Records",
                      icon: Wallet,
                    },
                    {
                      label: "Business Reports",
                      icon: BarChart3,
                    },
                  ].map((item, index) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.label}
                        className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-4"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300">
                          <Icon size={21} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white">
                            {item.label}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Step {index + 1}
                          </p>
                        </div>

                        <CheckCircle2
                          size={19}
                          className="text-teal-300"
                        />
                      </div>
                    );
                  })}
                </div>

                <p className="mt-5 text-center text-xs text-slate-400">
                  An illustrative view of your business workflow
                </p>
              </div>

              <div className="absolute -bottom-5 -right-3 -z-10 h-32 w-32 rounded-full bg-teal-400/20 blur-3xl" />
            </div>
          </div>
        </section>

        {/* Introduction */}
        <section className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">
              The Process
            </span>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#071B2D] sm:text-4xl">
              Manage Your Water Delivery Business Step by Step
            </h2>

            <p className="mx-auto mt-5 max-w-3xl text-base leading-8 text-slate-600">
              Running a water jar business involves multiple
              activities every day. Amrit Jal brings important
              business records together to help you manage these
              activities through a more organized workflow.
            </p>
          </div>
        </section>

        {/* Steps */}
        <section className="bg-slate-50 px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">
                Six Simple Steps
              </span>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#071B2D] sm:text-4xl">
                How It Works
              </h2>

              <p className="mt-4 leading-7 text-slate-600">
                Follow a simple process to organize and manage
                your daily water delivery operations.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <article
                    key={step.number}
                    className="group relative rounded-3xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-slate-200/60 sm:p-7"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${step.color}`}
                      >
                        <Icon size={23} />
                      </div>

                      <span className="text-3xl font-bold text-slate-100 transition group-hover:text-teal-100">
                        {step.number}
                      </span>
                    </div>

                    <h3 className="mt-6 text-xl font-semibold text-[#071B2D]">
                      {step.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-600">
                      {step.description}
                    </p>

                    <div className="mt-5 h-1 w-10 rounded-full bg-teal-500 transition-all group-hover:w-16" />
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">
                Why Amrit Jal
              </span>

              <h2 className="mt-3 text-3xl font-bold leading-tight text-[#071B2D] sm:text-4xl">
                A More Organized Way to Run Your Water Business
              </h2>

              <p className="mt-5 leading-8 text-slate-600">
                Replace scattered business records with a
                centralized approach to managing your water jar
                delivery operations. Keep important information
                easier to access and review.
              </p>

              <Link
                to="/features"
                className="mt-7 inline-flex items-center gap-2 font-semibold text-teal-700 transition hover:text-teal-800"
              >
                Explore all features
                <ArrowRight size={18} />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {benefits.map((benefit) => {
                const Icon = benefit.icon;

                return (
                  <div
                    key={benefit.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-200 hover:shadow-lg"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Icon size={22} />
                    </div>

                    <h3 className="mt-4 font-semibold text-[#071B2D]">
                      {benefit.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {benefit.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-slate-50 px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-4xl">
            <div className="mb-10 text-center">
              <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">
                FAQs
              </span>

              <h2 className="mt-3 text-3xl font-bold text-[#071B2D] sm:text-4xl">
                Frequently Asked Questions
              </h2>

              <p className="mt-4 text-slate-600">
                Common questions about how Amrit Jal works.
              </p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 open:border-teal-200"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#071B2D]">
                    {faq.question}

                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 transition group-open:rotate-45">
                      +
                    </span>
                  </summary>

                  <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-7 text-slate-600">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 py-16 sm:px-6 lg:py-20">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#071B2D] px-6 py-14 text-center text-white sm:px-12">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
            <div className="absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

            <div className="relative">
              <h2 className="text-3xl font-bold sm:text-4xl">
                Ready to Organize Your Water Delivery Business?
              </h2>

              <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-300">
                Start managing your customers, deliveries, jar
                inventory and payment records with Amrit Jal.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#13B8BA] px-7 py-3.5 font-semibold text-[#071B2D] transition hover:bg-cyan-300"
                >
                  Get Started
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
                >
                  View Pricing
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Internal Links */}
        <section className="border-t border-slate-100 px-4 py-10 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
            <Link
              to="/features"
              className="text-slate-600 hover:text-teal-700"
            >
              Features
            </Link>

            <Link
              to="/pricing"
              className="text-slate-600 hover:text-teal-700"
            >
              Pricing
            </Link>

            <Link
              to="/solutions/water-jar-suppliers"
              className="text-slate-600 hover:text-teal-700"
            >
              Water Jar Suppliers
            </Link>

            <Link
              to="/solutions/delivery-management"
              className="text-slate-600 hover:text-teal-700"
            >
              Delivery Management
            </Link>

            <Link
              to="/dashboard-preview"
              className="text-slate-600 hover:text-teal-700"
            >
              Dashboard Preview
            </Link>
          </div>
        </section>
      </main>

      <LandingFooter />
    </>
  );
}

export default HowItWorksPage;

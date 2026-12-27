import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRoundPlus,
  ShieldCheck,
  Droplets,
  Wallet,
  UserRound,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
} from "lucide-react";

import CustomerForm from "../components/CustomerForm";
import { useCustomers } from "../hooks/useCustomers";

export default function CustomerCreatePage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const { createCustomer } = useCustomers();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(formData) {
    setSubmitting(true);
    setError("");

    try {
      const customer = await createCustomer(formData);

      if (!customer?.id) {
        throw new Error(
          "Customer was saved, but its record ID was not returned."
        );
      }

      navigate(`/customers/${customer.id}`);
    } catch (err) {
      setError(
        err?.message || "Unable to save the customer. Please try again."
      );
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // SEO METADATA
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');

    const previousDescription = descriptionMeta?.content;
    const previousRobots = robotsMeta?.content;

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = "Add Customer | Amrit Jal";

    description.name = "description";
    description.content =
      "Add a new customer to Amrit Jal. Manage customer contact details, delivery preferences, jar rates and account information.";

    robots.name = "robots";
    robots.content = "noindex, nofollow";

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;

      if (descriptionMeta) {
        descriptionMeta.content = previousDescription || "";
      } else {
        description.remove();
      }

      if (robotsMeta) {
        robotsMeta.content = previousRobots || "";
      } else {
        robots.remove();
      }
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 py-3 font-sans text-[#20223A] antialiased sm:px-5 sm:py-5 lg:px-8 lg:py-7">
      <div className="mx-auto max-w-5xl space-y-3 sm:space-y-5">
        {/* TOP NAVIGATION BAR */}
        <nav
          aria-label={amritStaticT("Breadcrumb")}
          className="flex items-center justify-between"
        >
          <Link
            to="/customers"
            className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95"
          >
            <ArrowLeft
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            <span>Back to Customers</span>
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 sm:inline-flex">
            <ShieldCheck
              size={14}
              className="text-indigo-600"
              aria-hidden="true"
            />
            Secure Registration
          </span>
        </nav>

        {/* EXECUTIVE PAGE HEADER */}
        <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6 lg:p-7">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-violet-500/10 blur-2xl" />

          <div className="relative flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200 shadow-inner sm:size-12">
                <UserRoundPlus size={22} aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                    <Sparkles size={10} aria-hidden="true" />
                    Customer Management
                  </span>

                  <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-emerald-200 ring-1 ring-emerald-400/30">
                    New Account
                  </span>
                </div>

                <h1 className="mt-1.5 text-lg font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">{amritStaticT("Add New Customer")}</h1>

                <p className="mt-1 max-w-xl text-[11px] leading-4 text-slate-300 sm:text-xs sm:leading-5">
                  Create a customer profile, configure jar pricing, and set the
                  opening account balance.
                </p>
              </div>
            </div>
          </div>

          {/* Compact Header Feature Strip */}
          <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 sm:mt-5 sm:max-w-lg sm:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-indigo-300">
                <UserRound size={13} aria-hidden="true" />
              </span>
              <span className="truncate text-[10px] sm:text-xs font-semibold text-slate-200">
                Profile Info
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sky-300">
                <Droplets size={13} aria-hidden="true" />
              </span>
              <span className="truncate text-[10px] sm:text-xs font-semibold text-slate-200">
                Jar Pricing
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                <Wallet size={13} aria-hidden="true" />
              </span>
              <span className="truncate text-[10px] sm:text-xs font-semibold text-slate-200">{amritStaticT("Opening Due")}</span>
            </div>
          </div>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm text-rose-900 shadow-2xs"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />

            <div className="min-w-0 flex-1">
              <p className="font-bold">Customer could not be saved</p>
              <p className="mt-0.5 leading-5 text-rose-800">{error}</p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              aria-label={amritStaticT("Dismiss error")}
              className="shrink-0 rounded-lg p-1 text-rose-700 hover:bg-rose-100"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* FORM SECTION */}
        <section
          aria-label={amritStaticT("Customer registration form")}
          className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
        >
          <div className="flex flex-col gap-2 border-b border-[#F1EFEA] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Customer Registration Form")}</h2>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500">
                Enter the details below to create a new customer account.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-emerald-800">
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>Live Sync Ready</span>
            </div>
          </div>

          <div className="p-3 sm:p-5 lg:p-6">
            <CustomerForm
              onSubmit={handleCreate}
              onCancel={() => navigate("/customers")}
              submitting={submitting}
            />
          </div>
        </section>

        {/* COMPACT FOOTER */}
        <footer className="flex flex-col items-center justify-center gap-1 pb-4 pt-1 text-center">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <ShieldCheck
              size={14}
              className="text-indigo-600"
              aria-hidden="true"
            />
            <span>Customer records are encrypted and synced automatically.</span>
          </div>

          <p className="text-[10px] font-medium text-slate-400">
            Amrit Jal · Customer Management
          </p>
        </footer>
      </div>
    </main>
  );
}

import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  UserRound,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import CustomerForm from "../components/CustomerForm";
import { useCustomers } from "../hooks/useCustomers";

export default function CustomerEditPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { customerId } = useParams();
  const navigate = useNavigate();

  const { getCustomerById, updateCustomer } = useCustomers();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // LOAD CUSTOMER (Race-condition safe)
  useEffect(() => {
    let isMounted = true;

    async function loadCustomer() {
      setLoading(true);
      setError("");
      setCustomer(null);

      try {
        const existing = await getCustomerById(customerId);

        if (!isMounted) return;

        if (!existing || existing.archived) {
          setError("This customer could not be found or has been archived.");
          setCustomer(null);
        } else {
          setCustomer(existing);
        }
      } catch (err) {
        console.error("Failed to load customer:", err);

        if (isMounted) {
          setError(
            err?.message ||
              "Unable to load customer details. Please try again."
          );
          setCustomer(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    if (!customerId) {
      setError("Invalid customer ID.");
      setLoading(false);
    } else {
      void loadCustomer();
    }

    return () => {
      isMounted = false;
    };
  }, [customerId, getCustomerById]);

  // SEO METADATA
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');

    const previousDescription = descriptionMeta?.content;
    const previousRobots = robotsMeta?.content;

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    const customerName =
      customer?.name || customer?.customerName || "Customer";

    document.title = `Edit ${customerName} | JalVyapar`;

    description.name = "description";
    description.content = customer
      ? `Update ${customerName}'s contact details, delivery preferences, jar rates and account information in JalVyapar.`
      : "Edit customer details, delivery preferences and account information in JalVyapar.";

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
  }, [customer]);

  // UPDATE CUSTOMER
  async function handleUpdate(formData) {
    setSubmitting(true);
    setError("");

    try {
      await updateCustomer(customerId, formData);
      navigate(`/customers/${customerId}`);
    } catch (err) {
      setError(
        err?.message ||
          "Unable to update customer details. Please try again."
      );
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  // LOADING STATE
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] px-4 py-6 font-sans text-[#20223A] antialiased">
        <div
          role="status"
          aria-live="polite"
          className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-[#E6E4DD] bg-white px-6 py-9 shadow-[0_8px_28px_rgba(32,34,58,0.05)] sm:px-8"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-indigo-50 ring-1 ring-indigo-100">
            <LoaderCircle
              size={28}
              className="animate-spin text-indigo-600"
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-4 text-base font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Loading Customer")}</h1>

          <p className="mt-1.5 text-center text-xs sm:text-sm text-slate-500">
            Retrieving customer profile and pricing details...
          </p>
        </div>
      </main>
    );
  }

  // CUSTOMER NOT FOUND
  if (!customer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] px-4 py-8 font-sans text-[#20223A] antialiased">
        <div
          role="alert"
          className="w-full max-w-md rounded-3xl border border-[#E6E4DD] bg-white p-6 text-center shadow-[0_8px_28px_rgba(32,34,58,0.05)] sm:p-9"
        >
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
            <AlertCircle size={26} aria-hidden="true" />
          </div>

          <h1 className="mt-4 text-lg sm:text-xl font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Customer Unavailable")}</h1>

          <p className="mt-2 text-xs sm:text-sm leading-6 text-slate-500">
            {error || "This customer could not be found."}
          </p>

          <Link
            to="/customers"
            className="mt-6 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 sm:w-auto"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Customers
          </Link>
        </div>
      </main>
    );
  }

  const customerName = customer.name || customer.customerName || "this customer";

  // MAIN PAGE
  return (
    <main className="min-h-screen bg-[#FAF9F5] px-2.5 py-3 font-sans text-[#20223A] antialiased sm:px-5 sm:py-5 lg:px-8 lg:py-7">
      <div className="mx-auto max-w-5xl space-y-3 sm:space-y-5">
        {/* TOP NAVIGATION BAR */}
        <nav aria-label={amritStaticT("Breadcrumb")} className="flex items-center justify-between">
          <Link
            to={`/customers/${customerId}`}
            className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95"
          >
            <ArrowLeft
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            <span>Back to profile</span>
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 sm:inline-flex">
            <ShieldCheck size={14} className="text-indigo-600" aria-hidden="true" />
            Verified Record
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
                <Pencil size={20} aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                    <Sparkles size={10} aria-hidden="true" />
                    Customer Management
                  </span>

                  {customer.code && (
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                      #{customer.code}
                    </span>
                  )}
                </div>

                <h1 className="mt-1.5 truncate text-lg font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">{amritStaticT("Edit Customer")}</h1>

                <p className="mt-1 max-w-2xl break-words text-[11px] leading-4 text-slate-300 sm:text-xs sm:leading-5">
                  Update contact details, jar rates, and account preferences for{" "}
                  <strong className="font-bold text-white">{customerName}</strong>.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] sm:text-xs font-bold text-indigo-100">
                <UserRound size={13} className="text-indigo-300" aria-hidden="true" />
                Active Profile
              </span>
            </div>
          </div>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900 shadow-2xs"
          >
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <p className="leading-5">{error}</p>
          </div>
        )}

        {/* CUSTOMER FORM CONTAINER */}
        <section
          aria-label={amritStaticT("Edit customer form")}
          className="w-full min-w-0 rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5 lg:p-6"
        >
          <CustomerForm
            key={customer.id}
            initialData={customer}
            onSubmit={handleUpdate}
            onCancel={() => navigate(`/customers/${customerId}`)}
            submitting={submitting}
          />
        </section>

        {/* COMPACT FOOTER */}
        <footer className="flex flex-wrap items-center justify-center gap-2 pb-4 pt-1 text-center text-[11px] font-semibold text-slate-400">
          <ShieldCheck size={14} className="text-indigo-600" aria-hidden="true" />
          <span className="text-slate-600">JalVyapar</span>
          <span>·</span>
          <span>Customer Records Management</span>
        </footer>
      </div>
    </main>
  );
}

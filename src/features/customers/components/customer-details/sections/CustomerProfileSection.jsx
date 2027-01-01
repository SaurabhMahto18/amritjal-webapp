import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { memo } from "react";
import {
  UserRound,
  ShieldCheck,
  Sparkles,
  Phone,
  MapPin,
  Droplets,
  Lock,
} from "lucide-react";
import CustomerForm from "../../CustomerForm";

const formatRate = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function CustomerProfileSection({
  customer,
  onSubmit,
  onCancel,
  submitting = false,
  isArchived = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!customer) {
    return (
      <div
        role="status"
        className="mx-auto flex w-full flex-col items-center rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white px-5 py-12 text-center shadow-[0_8px_28px_rgba(32,34,58,0.04)] font-sans text-[#20223A]"
      >
        <div className="flex size-13 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
          <UserRound size={24} aria-hidden="true" />
        </div>

        <h3 className="mt-3.5 text-base font-extrabold tracking-tight text-[#20223A]">{amritStaticT("Profile Unavailable")}</h3>

        <p className="mt-1 max-w-xs text-xs sm:text-sm text-slate-500">
          Customer information could not be loaded.
        </p>
      </div>
    );
  }

  const customerName = customer.name?.trim() || "Customer";
  const initial = customerName.charAt(0).toUpperCase();

  return (
    <section
      aria-labelledby="customer-profile-title"
      className="w-full min-w-0 overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)] font-sans text-[#20223A]"
    >
      {/* EXECUTIVE DARK PROFILE HEADER */}
      <header className="relative overflow-hidden border-b border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#272A48] to-[#1A1C30] px-4 py-4 text-white sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-indigo-500/20 blur-2xl" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
            {/* Avatar Initial */}
            <div
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-base font-extrabold text-indigo-200 shadow-inner sm:size-12 sm:text-lg"
            >
              {initial}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                  <Sparkles size={10} aria-hidden="true" />{amritStaticT("Customer Profile")}</span>

                {customer.code && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                    #{customer.code}
                  </span>
                )}
              </div>

              <h2
                id="customer-profile-title"
                className="mt-1 truncate text-base sm:text-lg font-extrabold tracking-tight text-white"
              >
                {customerName}
              </h2>

              <p className="mt-0.5 truncate text-[11px] sm:text-xs text-slate-300">
                {isArchived
                  ? "Read-only archived customer record"
                  : "Manage contact info, shift schedule & default jar rate"}
              </p>
            </div>
          </div>

          {/* Right Status Pill */}
          <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
            {isArchived ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-200">
                <Lock size={12} aria-hidden="true" />{amritStaticT("Archived")}</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-200">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                Active Profile
              </span>
            )}
          </div>
        </div>
      </header>

      {/* BODY CONTENT */}
      <div className="w-full min-w-0 bg-[#FAF9F5]/40 p-3 sm:p-5 lg:p-6">
        {isArchived ? (
          <div className="space-y-4">
            {/* Archive Notice Banner */}
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-amber-50/40 p-3.5 sm:p-4"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <ShieldCheck size={18} aria-hidden="true" />
              </div>

              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-amber-950">
                  Archived Customer — Editing Disabled
                </p>
                <p className="mt-0.5 text-[11px] sm:text-xs leading-5 text-amber-800/90">
                  Restore this customer from the archive list to update contact details, pricing, or delivery settings.
                </p>
              </div>
            </div>

            {/* Read-Only Snapshot Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#ECEAE2] bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Phone size={12} className="text-indigo-600" aria-hidden="true" />
                  <span>{amritStaticT("Mobile")}</span>
                </div>
                <p className="mt-1.5 truncate text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums">
                  {customer.phone || "Not provided"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAE2] bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <MapPin size={12} className="text-indigo-600" aria-hidden="true" />
                  <span>{amritStaticT("Area")}</span>
                </div>
                <p className="mt-1.5 truncate text-xs sm:text-sm font-extrabold text-[#20223A]">
                  {customer.area || "Not provided"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#ECEAE2] bg-white p-3.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Droplets size={12} className="text-indigo-600" aria-hidden="true" />
                  <span>{amritStaticT("Jar Rate")}</span>
                </div>
                <p className="mt-1.5 truncate text-xs sm:text-sm font-extrabold text-[#20223A] tabular-nums">
                  {formatRate(customer.jarRate)}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full min-w-0 [&_input]:max-w-full [&_select]:max-w-full [&_textarea]:max-w-full">
            <CustomerForm
              key={customer.id}
              initialData={customer}
              onSubmit={onSubmit}
              onCancel={onCancel}
              submitting={submitting}
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default memo(CustomerProfileSection);

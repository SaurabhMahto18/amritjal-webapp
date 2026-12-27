import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  Settings2,
  Calendar,
  Copy,
  Check,
} from "lucide-react";

function DetailItem({ icon: Icon, label, value, mono = false, copyable = false, fullWidth = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      className={`group flex items-start justify-between gap-2 rounded-xl border border-slate-200/70 bg-[#faf8f5] px-3 py-2.5 transition-colors hover:border-indigo-200/80 ${
        fullWidth ? "sm:col-span-2 lg:col-span-3" : ""
      }`}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && (
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/70">
            <Icon size={14} strokeWidth={2} />
          </div>
        )}

        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">{label}</p>
          <p
            className={`mt-0.5 break-words text-xs font-semibold sm:text-[13px] ${
              value ? "text-slate-900" : "font-normal italic text-slate-400"
            } ${mono && value ? "font-mono tracking-tight" : ""}`}
          >
            {value || "Not provided"}
          </p>
        </div>
      </div>

      {copyable && value && (
        <button
          type="button"
          onClick={handleCopy}
          title={`Copy ${label}`}
          aria-label={`Copy ${label}`}
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600 active:scale-95"
        >
          {copied ? (
            <Check size={13} className="text-emerald-600" />
          ) : (
            <Copy size={13} />
          )}
        </button>
      )}
    </div>
  );
}

export default function BusinessOverview({ business }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!business) return null;

  const address = [
    business.address,
    business.village,
    business.district,
    business.state,
    business.postal_code,
    business.country,
  ]
    .filter(Boolean)
    .join(", ");

  const formatDate = (dateValue) => {
    if (!dateValue) return null;
    return new Date(dateValue).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const isActive = business.status?.toLowerCase() === "active";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
      {/* DARK SLATE (#161822) COMPACT IDENTITY HEADER */}
      <div className="bg-[#161822] px-4 py-4 text-white sm:px-5 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
            {business.logo_url ? (
              <img
                src={business.logo_url}
                alt={`${business.name} logo`}
                className="h-12 w-12 shrink-0 rounded-xl border border-white/15 bg-white object-cover sm:h-14 sm:w-14"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-lg font-black text-white shadow-sm shadow-indigo-600/30 sm:h-14 sm:w-14 sm:text-xl">
                {business.name?.charAt(0)?.toUpperCase() || "B"}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                  {business.name}
                </h2>
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {business.legal_name || "Legal name not provided"}
              </p>

              {/* QUICK HIGHLIGHT CHIPS */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                {business.currency_code && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-indigo-200">
                    {business.currency_code}
                  </span>
                )}
                {business.invoice_prefix && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono font-medium text-slate-300">
                    Prefix: {business.invoice_prefix}
                  </span>
                )}
                {business.created_at && (
                  <span className="hidden rounded-md bg-white/10 px-2 py-0.5 text-slate-300 sm:inline-block">{amritStaticT("Joined") + " "}{formatDate(business.created_at)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* STATUS BADGE */}
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
              isActive
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-white/10 text-slate-300 ring-1 ring-white/15"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isActive ? "bg-emerald-400" : "bg-slate-400"
              }`}
            />
            {business.status || "Unknown"}
          </span>
        </div>
      </div>

      {/* BODY SECTIONS */}
      <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-5">
        {/* GROUP 1: CONTACT & LOCATION */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Building2 size={12} className="text-indigo-600" />
            Contact & Location
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-2.5">
            <DetailItem
              icon={Phone}
              label="Business Phone"
              value={business.phone}
              copyable
            />
            <DetailItem
              icon={Mail}
              label="Email Address"
              value={business.email}
              copyable
            />
            <DetailItem
              icon={MapPin}
              label="Business Address"
              value={address}
              fullWidth
            />
          </div>
        </div>

        {/* GROUP 2: TAX & COMPLIANCE */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <FileText size={12} className="text-indigo-600" />
            Tax & Registration
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <DetailItem
              label="GST Number"
              value={business.gst_number}
              mono
              copyable
            />
            <DetailItem
              label="PAN Number"
              value={business.pan_number}
              mono
              copyable
            />
            <DetailItem
              label="Registration Number"
              value={business.registration_number}
              mono
              copyable
            />
          </div>
        </div>

        {/* GROUP 3: BILLING & TIMELINE */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <Settings2 size={12} className="text-indigo-600" />
            Billing Preferences & Activity
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 sm:gap-2.5">
            <DetailItem
              label="Invoice Prefix"
              value={business.invoice_prefix}
              mono
            />
            <DetailItem label="Currency" value={business.currency_code} />
            <DetailItem
              label="Default Due Days"
              value={
                business.default_due_days != null
                  ? `${business.default_due_days} days`
                  : null
              }
            />
            <DetailItem label="Timezone" value={business.timezone} />
            <DetailItem
              icon={Calendar}
              label="Registered On"
              value={formatDate(business.created_at)}
            />
            <DetailItem
              icon={Calendar}
              label="Last Updated"
              value={formatDate(business.updated_at)}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

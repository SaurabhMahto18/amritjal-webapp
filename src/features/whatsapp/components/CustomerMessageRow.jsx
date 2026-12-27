import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  Send,
  Copy,
  Check,
  PhoneOff,
  MapPin,
  Package,
  IndianRupee,
  CheckCircle2,
} from "lucide-react";

const currency = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export default function CustomerMessageRow({
  customer,
  isSelectedPreview,
  isCopied,
  onSelectPreview,
  onCopyMessage,
  onSendWhatsApp,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <article
      onClick={() => onSelectPreview(customer)}
      className={`cursor-pointer px-3.5 py-3 transition sm:px-4 ${
        isSelectedPreview
          ? "bg-indigo-50/60"
          : "hover:bg-[#faf8f5]/80"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Customer Identity */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
              isSelectedPreview
                ? "bg-indigo-600 text-white"
                : "bg-[#20223A]/10 text-[#20223A]"
            }`}
          >
            {customer.name ? customer.name.slice(0, 2).toUpperCase() : "CU"}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-xs sm:text-sm font-bold text-slate-900">
                {customer.name}
              </h3>

              {customer.code && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                  {customer.code}
                </span>
              )}

              {customer.sentTodayCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                  <CheckCircle2 size={10} />
                  Sent Today ({customer.sentTodayCount})
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500">
              {customer.hasValidPhone ? (
                <span className="font-medium text-slate-600">
                  +{customer.whatsappPhone}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                  <PhoneOff size={11} />
                  No valid phone
                </span>
              )}

              {customer.area && (
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin size={10} className="text-slate-400" />
                  {customer.area}
                </span>
              )}

              {customer.groupName && (
                <span className="text-slate-400">· {customer.groupName}</span>
              )}
            </div>
          </div>
        </div>

        {/* Status Badges + Actions */}
        <div
          className="flex flex-wrap items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {customer.dueAmount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-rose-600">
              <IndianRupee size={11} />{amritStaticT("Due") + " "}{currency(customer.dueAmount)}
            </span>
          )}

          {customer.dueJars > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-amber-800">
              <Package size={11} />
              {customer.dueJars}{" " + amritStaticT("Jars")}</span>
          )}

          {customer.todayDelivery && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold tabular-nums text-indigo-700">
              Today: {customer.todayDelivery.delivered}D /{" "}
              {customer.todayDelivery.received}R
            </span>
          )}

          <button
            type="button"
            onClick={() => onCopyMessage(customer)}
            title={amritStaticT("Copy formatted message")}
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95"
          >
            {isCopied ? (
              <>
                <Check size={13} className="text-emerald-600" />
                <span className="text-emerald-700">{amritStaticT("Copied")}</span>
              </>
            ) : (
              <>
                <Copy size={13} />
                <span className="hidden sm:inline">{amritStaticT("Copy")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!customer.hasValidPhone}
            onClick={() => onSendWhatsApp(customer)}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Send size={12} />
            <span>{amritStaticT("WhatsApp")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  MessageSquare,
  BarChart3,
  SlidersHorizontal,
} from "lucide-react";

export default function SmsTabs({
  activeTab = "settings",
  onChange,
  title,
  badgeText,
  badgeTone = "slate",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const isUsage = activeTab === "usage";

  const resolvedTitle =
    title ||
    (isUsage ? "SMS & WhatsApp Usage" : "SMS & WhatsApp Automation");

  const resolvedBadge =
    badgeText || (isUsage ? "ANALYTICS & LOGS" : "MESSAGING ENGINE");

  const badgeStyles = {
    slate: "bg-slate-100 text-slate-500",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };

  const handleTabClick = (targetTab) => {
    if (targetTab === activeTab) return;

    if (typeof onChange === "function") {
      onChange(targetTab);
      return;
    }

    // Fallback route navigation if onChange isn't passed
    if (targetTab === "settings") {
      window.location.href = "/sms";
    } else if (targetTab === "usage") {
      window.location.href = "/sms/usage";
    }
  };

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-6">
      {/* Left: Brand Workspace Title & Dark Accent Icon */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F1423] text-white shadow-sm">
          {isUsage ? (
            <BarChart3 className="h-5 w-5 text-emerald-400" />
          ) : (
            <MessageSquare className="h-5 w-5 text-indigo-400" />
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-indigo-600 uppercase">
              JalVyapar Workspace
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                badgeStyles[badgeTone] || badgeStyles.slate
              }`}
            >
              {resolvedBadge}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {resolvedTitle}
          </h1>
        </div>
      </div>

      {/* Right: Segmented Tab Switcher */}
      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1">
        <button
          type="button"
          onClick={() => handleTabClick("settings")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:flex-initial sm:text-sm ${
            activeTab === "settings"
              ? "bg-[#4F46E5] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />{amritStaticT("Customer Preferences")}</button>

        <button
          type="button"
          onClick={() => handleTabClick("usage")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:flex-initial sm:text-sm ${
            activeTab === "usage"
              ? "bg-[#4F46E5] text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="h-4 w-4" />{amritStaticT("Delivery & Usage Logs")}</button>
      </div>
    </div>
  );
}

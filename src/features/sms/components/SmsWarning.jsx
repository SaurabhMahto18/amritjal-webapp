import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

const VARIANT_CONFIG = {
  success: {
    wrapper: "border-emerald-200/90 bg-emerald-50/80 text-emerald-900",
    iconBg: "bg-emerald-100 text-emerald-600",
    Icon: CheckCircle2,
  },
  error: {
    wrapper: "border-rose-200/90 bg-rose-50/80 text-rose-900",
    iconBg: "bg-rose-100 text-rose-600",
    Icon: AlertCircle,
  },
  warning: {
    wrapper: "border-amber-200/90 bg-amber-50/80 text-amber-900",
    iconBg: "bg-amber-100 text-amber-600",
    Icon: AlertTriangle,
  },
  info: {
    wrapper: "border-indigo-200/90 bg-indigo-50/80 text-indigo-900",
    iconBg: "bg-indigo-100 text-indigo-600",
    Icon: Info,
  },
};

export default function SmsWarning({
  type = "info",
  title,
  children,
  onClose,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const config = VARIANT_CONFIG[type] || VARIANT_CONFIG.info;
  const { Icon } = config;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-2xs sm:items-center ${config.wrapper}`}
    >
      <div className="flex items-start gap-3 sm:items-center">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}
        >
          <Icon className="h-4 w-4" />
        </span>

        <div className="text-sm">
          {title && <p className="font-bold">{title}</p>}
          <div className={title ? "mt-0.5 text-xs opacity-90" : "font-medium"}>
            {children}
          </div>
        </div>
      </div>

      {typeof onClose === "function" && (
        <button
          type="button"
          onClick={onClose}
          aria-label={amritStaticT("Dismiss message")}
          className="rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

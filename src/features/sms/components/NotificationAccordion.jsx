import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import { ChevronDown, ChevronRight, BellRing } from "lucide-react";

export default function NotificationAccordion({
  title,
  children,
  defaultOpen = false,
  active = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={`overflow-hidden rounded-2xl border transition-all ${
        active
          ? "border-indigo-200/90 bg-white shadow-2xs"
          : "border-slate-200/80 bg-white"
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50/80"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
              active
                ? "bg-[#4F46E5] text-white shadow-2xs"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <BellRing size={15} />
          </span>

          <span className="truncate text-sm font-bold text-slate-900">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
              active
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-400"
            }`}
          >
            {active ? amritStaticT("Active") : amritStaticT("Off")}
          </span>

          {open ? (
            <ChevronDown
              size={18}
              className="shrink-0 text-[#4F46E5]"
            />
          ) : (
            <ChevronRight
              size={18}
              className="shrink-0 text-slate-400"
            />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-slate-100 bg-slate-50/40 p-4">
          {children}
        </div>
      )}
    </section>
  );
}

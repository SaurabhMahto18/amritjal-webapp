import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const ACCENT_STYLES = {
  indigo: {
    iconWrap: "bg-indigo-50 text-indigo-600",
    value: "text-slate-900",
  },
  rose: {
    iconWrap: "bg-rose-50 text-rose-600",
    value: "text-rose-600",
  },
  amber: {
    iconWrap: "bg-amber-50 text-amber-600",
    value: "text-amber-600",
  },
  emerald: {
    iconWrap: "bg-emerald-50 text-emerald-600",
    value: "text-emerald-600",
  },
  slate: {
    iconWrap: "bg-slate-100 text-slate-600",
    value: "text-slate-900",
  },
};

function MetricCard({ title, value, detail, icon: Icon, highlight, accent }) {
  if (highlight) {
    return (
      <article className="flex min-w-0 items-start justify-between gap-2 rounded-2xl bg-[#161822] p-3.5 text-white shadow-sm sm:p-4">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-amber-400 sm:text-xl">
            {value}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400">
            {detail}
          </p>
        </div>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300 sm:h-9 sm:w-9">
          <Icon size={16} />
        </span>
      </article>
    );
  }

  const style = ACCENT_STYLES[accent] || ACCENT_STYLES.indigo;

  return (
    <article className="flex min-w-0 items-start justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs transition hover:border-indigo-200/80 sm:p-4">
      <div className="min-w-0">
        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <p
          className={`mt-1.5 truncate text-base font-extrabold tabular-nums sm:text-xl ${style.value}`}
        >
          {value}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-slate-400">{detail}</p>
      </div>

      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${style.iconWrap}`}
      >
        <Icon size={16} />
      </span>
    </article>
  );
}

export default function ReportOverview({ metrics = [] }) {
  const [expandedMobile, setExpandedMobile] = useState(false);

  if (!metrics.length) return null;

  const visibleMetrics = expandedMobile ? metrics : metrics.slice(0, 4);

  return (
    <section className="space-y-2.5">
      {/* Desktop: All 8 cards in 4-col grid */}
      <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((item) => (
          <MetricCard
            key={item.key}
            title={item.title}
            value={item.value}
            detail={item.detail}
            icon={item.icon}
            highlight={item.highlight}
            accent={item.accent}
          />
        ))}
      </div>)}</ResponsiveOnly>

      {/* Mobile: 2x2 grid with toggle for remaining metrics */}
      <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2 sm:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {visibleMetrics.map((item) => (
            <MetricCard
              key={item.key}
              title={item.title}
              value={item.value}
              detail={item.detail}
              icon={item.icon}
              highlight={item.highlight}
              accent={item.accent}
            />
          ))}
        </div>

        {metrics.length > 4 && (
          <button
            type="button"
            onClick={() => setExpandedMobile((prev) => !prev)}
            className="flex h-8 w-full items-center justify-center gap-1 rounded-xl border border-slate-200/90 bg-white text-[11px] font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
          >
            <span>
              {expandedMobile
                ? "Show fewer metrics"
                : `Show all ${metrics.length} metrics`}
            </span>
            {expandedMobile ? (
              <ChevronUp size={13} />
            ) : (
              <ChevronDown size={13} />
            )}
          </button>
        )}
      </div>)}</ResponsiveOnly>
    </section>
  );
}

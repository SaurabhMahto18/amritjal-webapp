import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import { ChartNoAxesCombined, X } from "lucide-react";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "earning", label: "Earning" },
  { key: "expense", label: "Expense" },
  { key: "payment", label: "Payment" },
  { key: "profit", label: "Surplus" },
  { key: "due", label: "Due movement" },
];

const SERIES = {
  earning: { label: "Earning", color: "#4F46E5" },
  payment: { label: "Payment", color: "#10B981" },
  expense: { label: "Expense", color: "#F43F5E" },
  profit: { label: "Operating surplus", color: "#20223A" },
  due: { label: "Net due movement", color: "#F59E0B" },
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const compactCurrency = (value) => {
  const amount = Number(value) || 0;
  const sign = amount < 0 ? "-" : "";
  const absolute = Math.abs(amount);
  if (absolute >= 10000000) return `${sign}₹${(absolute / 10000000).toFixed(1)}Cr`;
  if (absolute >= 100000) return `${sign}₹${(absolute / 100000).toFixed(1)}L`;
  if (absolute >= 1000) return `${sign}₹${(absolute / 1000).toFixed(1)}K`;
  return `${sign}₹${Math.round(absolute)}`;
};

const getMetricValue = (item, key) => {
  const earning = Number(item?.earning) || 0;
  const payment = Number(item?.payment) || 0;
  const expense = Number(item?.expense) || 0;
  if (key === "earning") return earning;
  if (key === "payment") return payment;
  if (key === "expense") return expense;
  if (key === "profit") return earning - expense;
  if (key === "due") return earning - payment;
  return 0;
};

const getVisibleSeries = (tab) =>
  tab === "overview" ? ["earning", "payment", "expense"] : [tab];

function TrendChart({ data, activeTab, selectedPeriod, onSelectPeriod }) {
  if (!data.length) return null;

  const series = getVisibleSeries(activeTab);
  const width = Math.max(760, data.length * 76 + 100);
  const height = 290;
  const left = 74;
  const right = 24;
  const top = 18;
  const bottom = 44;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const values = data.flatMap((item) =>
    series.map((key) => getMetricValue(item, key))
  );
  const highest = Math.max(0, ...values);
  const lowest = Math.min(0, ...values);
  const max = highest === 0 ? 1 : highest * 1.18;
  const min = lowest === 0 ? 0 : lowest * 1.18;
  const range = max - min || 1;
  const yFor = (value) => top + ((max - value) / range) * plotHeight;
  const zeroY = yFor(0);
  const groupWidth = plotWidth / data.length;
  const gap = series.length > 1 ? 6 : 0;
  const barWidth = Math.min(
    26,
    Math.max(7, (groupWidth * 0.66 - gap * (series.length - 1)) / series.length)
  );
  const groupBarsWidth = barWidth * series.length + gap * (series.length - 1);
  const grid = Array.from({ length: 5 }, (_, index) => max - (range * index) / 4);

  return (
    <div className="mt-2.5 overflow-hidden rounded-2xl border border-[#ECEAE2] bg-white">
      <div className="overflow-x-auto px-2 pb-2 pt-1.5 [scrollbar-width:thin]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${activeTab} business trend chart`}
          className="block h-auto w-full min-w-[720px] select-none"
        >
          {grid.map((value, index) => {
            const y = yFor(value);
            return (
              <g key={index}>
                <line
                  x1={left}
                  y1={y}
                  x2={width - right}
                  y2={y}
                  stroke="#ECEAE2"
                  strokeDasharray="3 5"
                />
                <text
                  x={left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="11"
                  fontWeight="500"
                >
                  {compactCurrency(value)}
                </text>
              </g>
            );
          })}
          <line
            x1={left}
            y1={zeroY}
            x2={width - right}
            y2={zeroY}
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          {data.map((item, index) => {
            const x = left + index * groupWidth;
            const start = x + (groupWidth - groupBarsWidth) / 2;
            const selected = selectedPeriod === item.key;
            return (
              <g key={`${item.key}-${index}`}>
                {selected && (
                  <rect
                    x={x + 4}
                    y={top}
                    width={Math.max(0, groupWidth - 8)}
                    height={plotHeight + 8}
                    rx="10"
                    fill="#EEF0FF"
                  />
                )}
                <rect
                  x={x}
                  y={top}
                  width={groupWidth}
                  height={height - top}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => onSelectPeriod(selected ? null : item.key)}
                />
                {series.map((key, seriesIndex) => {
                  const value = getMetricValue(item, key);
                  const y = yFor(value);
                  const barHeight = Math.max(3, Math.abs(zeroY - y));
                  const barX = start + seriesIndex * (barWidth + gap);
                  return (
                    <rect
                      key={key}
                      x={barX}
                      y={Math.min(y, zeroY)}
                      width={barWidth}
                      height={barHeight}
                      rx="4"
                      fill={SERIES[key].color}
                      opacity={selected ? 1 : 0.88}
                      className="transition-opacity duration-200"
                      pointerEvents="none"
                    >
                      <title>{`${item.label} · ${SERIES[key].label}: ${currency(value)}`}</title>
                    </rect>
                  );
                })}
                <text
                  x={x + groupWidth / 2}
                  y={height - 14}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={selected ? "700" : "500"}
                  fill={selected ? "#20223A" : "#64748B"}
                  pointerEvents="none"
                >
                  {item.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function BusinessTrendChart({ data }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [activeTab, setActiveTab] = useState("overview");
  const [period, setPeriod] = useState("monthly");
  const [selectedPeriod, setSelectedPeriod] = useState(null);

  const chartData = useMemo(() => {
    const source = period === "monthly" ? data?.monthly : data?.yearly;
    return Array.isArray(source)
      ? source.filter((item) => item && item.key != null)
      : [];
  }, [data, period]);

  const selectedItem = chartData.find((item) => item.key === selectedPeriod);
  const activeSeries = getVisibleSeries(activeTab);
  const totalFor = (key) =>
    chartData.reduce((sum, item) => sum + getMetricValue(item, key), 0);
  const activeLabel =
    TABS.find((tab) => tab.key === activeTab)?.label || "Overview";

  return (
    <section className="overflow-hidden bg-transparent">
      {/* Top Filter & Period Bar */}
      <div className="px-3 py-3 sm:px-4 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] sm:text-[15px] font-bold tracking-tight text-[#20223A]">{amritStaticT("Financial performance")}</h2>
            <p className="text-[10px] sm:text-[11px] text-slate-500">
              Tap any bar group to inspect period details
            </p>
          </div>

          {/* Monthly / Yearly Pill Toggle */}
          <div className="inline-flex shrink-0 items-center rounded-xl border border-[#E6E4DD] bg-white p-0.5 shadow-2xs">
            {["monthly", "yearly"].map((value) => {
              const active = period === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPeriod(value);
                    setSelectedPeriod(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-bold capitalize transition-all ${
                    active
                      ? "bg-[#20223A] text-white shadow-2xs"
                      : "text-slate-500 hover:text-[#20223A]"
                  }`}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>

        {/* Metric Pill Tabs (Scrollable on Mobile) */}
        <div className="mt-3 -mx-3 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
          <div className="flex w-max items-center gap-1.5">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedPeriod(null);
                  }}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                    active
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "border border-[#E6E4DD] bg-white text-slate-600 hover:border-indigo-200 hover:text-[#20223A]"
                  }`}
                >
                  {amritStaticT(tab.label)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Chart + Compact Totals Sidebar */}
      <div className="grid grid-cols-1 gap-3 border-t border-[#F1EFEA] p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_210px] lg:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[11px] sm:text-xs font-bold text-[#20223A]">
              {activeLabel}{" " + amritStaticT("trend")}</h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {activeSeries.map((key) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: SERIES[key].color }}
                  />
                  <span className="text-[10px] font-semibold text-slate-600">
                    {SERIES[key].label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {chartData.length > 0 ? (
            <TrendChart
              data={chartData}
              activeTab={activeTab}
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
            />
          ) : (
            <div className="mt-2.5 flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#E6E4DD] bg-white px-5 py-8 text-center">
              <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ChartNoAxesCombined size={20} />
              </span>
              <h3 className="mt-2.5 text-xs sm:text-sm font-bold text-[#20223A]">{amritStaticT("Nothing to chart yet")}</h3>
              <p className="mt-1 max-w-sm text-[11px] text-slate-500">
                Financial records for this {period} view will appear here.
              </p>
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <aside className="flex flex-col justify-between rounded-2xl border border-[#ECEAE2] bg-white p-3 sm:p-3.5 shadow-2xs">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[#F1EFEA] pb-2">
              <h3 className="text-[11px] sm:text-xs font-bold text-[#20223A]">{amritStaticT("Period totals")}</h3>
              <span className="rounded-full bg-[#FAF9F5] px-2 py-0.5 text-[9px] font-semibold text-slate-500 border border-[#ECEAE2]">
                {chartData.length} {chartData.length === 1 ? "period" : "periods"}
              </span>
            </div>

            {chartData.length > 0 ? (
              <div
                className={`mt-2.5 grid gap-2 ${
                  activeSeries.length > 1 ? "grid-cols-3 lg:grid-cols-1" : "grid-cols-1"
                }`}
              >
                {activeSeries.map((key) => (
                  <div
                    key={key}
                    className="rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2 sm:p-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: SERIES[key].color }}
                      />
                      <p className="truncate text-[10px] font-semibold text-slate-500">
                        {SERIES[key].label}
                      </p>
                    </div>
                    <p className="mt-1 truncate text-[13px] sm:text-[15px] font-extrabold tracking-tight text-[#20223A] tabular-nums">
                      {currency(totalFor(key))}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-400">No summary available.</p>
            )}
          </div>

          <p className="mt-3 border-t border-[#F1EFEA] pt-2 text-[10px] text-slate-400">
            Combined {period} totals
          </p>
        </aside>
      </div>

      {/* Selected Period Inspector Card */}
      {selectedItem && (
        <div className="border-t border-[#F1EFEA] bg-white px-3 py-3 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-indigo-700">
                Selected period
              </span>
              <h3 className="mt-1 text-sm font-extrabold text-[#20223A]">
                {selectedItem.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPeriod(null)}
              aria-label={amritStaticT("Clear selected period")}
              className="rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#20223A] active:scale-95"
            >
              <X size={14} />
            </button>
          </div>

          <div
            className={`mt-2.5 grid gap-2 ${
              activeSeries.length === 1
                ? "grid-cols-1"
                : activeSeries.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3"
            }`}
          >
            {activeSeries.map((key) => (
              <div
                key={key}
                className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 sm:p-3"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: SERIES[key].color }}
                  />
                  <p className="truncate text-[10px] sm:text-xs font-semibold text-slate-600">
                    {SERIES[key].label}
                  </p>
                </div>
                <p className="mt-1 text-[14px] sm:text-lg font-extrabold tabular-nums text-[#20223A]">
                  {currency(getMetricValue(selectedItem, key))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footnote for Surplus / Due Movement */}
      {(activeTab === "profit" || activeTab === "due") && (
        <div className="border-t border-[#F1EFEA] bg-[#FAF9F5]/60 px-3 py-2.5 sm:px-4 lg:px-6">
          <p className="text-[10px] leading-relaxed text-slate-500">
            {activeTab === "profit"
              ? "Operating surplus = delivery earning − recorded expenses. This is an operational indicator, not final accounting profit."
              : "Net due movement = delivery earning − customer payments for each period. It is not the cumulative customer outstanding balance."}
          </p>
        </div>
      )}
    </section>
  );
}

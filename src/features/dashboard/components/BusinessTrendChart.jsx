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

// Neutral shades keep the chart clear without introducing a colorful dashboard.
const SERIES = {
  earning: { label: "Earning", color: "#334155" },
  payment: { label: "Payment", color: "#64748B" },
  expense: { label: "Expense", color: "#94A3B8" },
  profit: { label: "Operating surplus", color: "#475569" },
  due: { label: "Net due movement", color: "#A1A1AA" },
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
  const height = 300;
  const left = 78;
  const right = 24;
  const top = 18;
  const bottom = 48;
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
    27,
    Math.max(7, (groupWidth * 0.68 - gap * (series.length - 1)) / series.length)
  );
  const groupBarsWidth = barWidth * series.length + gap * (series.length - 1);
  const grid = Array.from({ length: 5 }, (_, index) => max - (range * index) / 4);

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto px-2 pb-2 pt-1">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${activeTab} business trend chart`}
          className="block h-auto w-full min-w-[760px] select-none"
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
                  stroke="#E8ECF0"
                  strokeDasharray="3 5"
                />
                <text
                  x={left - 12}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94A3B8"
                  fontSize="11"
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
                    x={x + 3}
                    y={top}
                    width={Math.max(0, groupWidth - 6)}
                    height={plotHeight + 10}
                    rx="8"
                    fill="#F1F5F9"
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
                  const barHeight = Math.max(2, Math.abs(zeroY - y));
                  const barX = start + seriesIndex * (barWidth + gap);
                  return (
                    <rect
                      key={key}
                      x={barX}
                      y={Math.min(y, zeroY)}
                      width={barWidth}
                      height={barHeight}
                      rx="3"
                      fill={SERIES[key].color}
                      opacity={selected ? 1 : 0.88}
                      pointerEvents="none"
                    >
                      <title>{`${item.label} · ${SERIES[key].label}: ${currency(value)}`}</title>
                    </rect>
                  );
                })}
                <text
                  x={x + groupWidth / 2}
                  y={height - 15}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={selected ? "700" : "500"}
                  fill={selected ? "#334155" : "#94A3B8"}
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

function MetricSummary({ metricKey, value, period, isLast }) {
  const metric = SERIES[metricKey];
  return (
    <div
      className={`min-w-0 px-3 py-3 sm:px-5 sm:py-3.5 ${
        !isLast ? "border-b border-slate-100 sm:border-b-0 sm:border-r" : ""
      }`}
    >
      <p className="text-xs font-medium text-slate-500">{metric.label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
        {currency(value)}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-400">
        {period === "monthly" ? "Visible months total" : "Visible years total"}
      </p>
    </div>
  );
}

export default function BusinessTrendChart({ data }) {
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
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="px-3 py-3 sm:px-4 sm:py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-slate-800">
            Financial performance
          </h2>
        </div>

        {/* One continuous horizontal control row on mobile and desktop */}
        <div className="mt-3 -mx-3 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
          <div className="flex w-max min-w-full items-center gap-3 whitespace-nowrap">
            <div className="flex shrink-0 items-center gap-3 sm:gap-5">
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
                    className={`relative shrink-0 whitespace-nowrap pb-2 text-xs font-medium transition ${
                      active
                        ? "text-slate-900"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-slate-800" />
                    )}
                  </button>
                );
              })}
            </div>

            <span className="h-5 w-px shrink-0 bg-slate-200" aria-hidden="true" />

            <div className="inline-flex shrink-0 items-center rounded-md border border-slate-200 bg-slate-50 p-0.5">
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
                    className={`rounded px-2.5 py-1.5 text-[11px] font-medium capitalize transition ${
                      active
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Chart with a compact totals panel beside it */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-200 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_190px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-700">
              {activeLabel} trend
            </h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {activeSeries.map((key) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-sm"
                    style={{ backgroundColor: SERIES[key].color }}
                  />
                  <span className="text-[10px] text-slate-500">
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
            <div className="flex min-h-[190px] flex-col items-center justify-center px-5 py-8 text-center">
              <ChartNoAxesCombined size={21} className="text-slate-400" />
              <h3 className="mt-2 text-sm font-semibold text-slate-700">
                Nothing to chart yet
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Financial records for this {period} view will appear here.
              </p>
            </div>
          )}
        </div>

        <aside className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-700">
              Summary
            </h3>
            <span className="text-[10px] text-slate-400">
              {chartData.length} {chartData.length === 1 ? "period" : "periods"}
            </span>
          </div>

          {chartData.length > 0 ? (
            <div className="mt-2 grid grid-cols-3 sm:grid-cols-1 divide-y divide-slate-200">
              {activeSeries.map((key) => (
                <div key={key} className="py-2 first:pt-1 last:pb-0">
                  <p className="text-[10px] text-slate-500">
                    {SERIES[key].label}
                  </p>
                  <p className="mt-0.5 text-base font-semibold tracking-tight text-slate-900 tabular-nums">
                    {currency(totalFor(key))}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              No summary available.
            </p>
          )}

          <p className="mt-2 border-t border-slate-200 pt-2 text-[10px] leading-relaxed text-slate-400">
            Visible {period} totals
          </p>
        </aside>
      </div>

      {selectedItem && (
        <div className="border-t border-slate-200 px-3 py-3 sm:px-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Selected period
              </p>
              <h3 className="mt-0.5 text-sm font-semibold text-slate-800">
                {selectedItem.label}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPeriod(null)}
              aria-label="Clear selected period"
              className="rounded-md border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <X size={14} />
            </button>
          </div>

          <div
            className={`mt-2 grid grid-cols-1 divide-y divide-slate-100 sm:divide-x sm:divide-y-0 ${
              activeSeries.length === 1
                ? "sm:grid-cols-1"
                : activeSeries.length === 2
                  ? "sm:grid-cols-2"
                  : "sm:grid-cols-3"
            }`}
          >
            {activeSeries.map((key) => (
              <div key={key} className="px-3 py-2.5 sm:px-4">
                <p className="text-xs text-slate-500">{SERIES[key].label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
                  {currency(getMetricValue(selectedItem, key))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "profit" || activeTab === "due" ? (
        <div className="border-t border-slate-200 px-3 py-2.5 sm:px-4">
          <p className="text-[10px] leading-relaxed text-slate-500">
            {activeTab === "profit"
              ? "Operating surplus = delivery earning − recorded expenses. This is an operational indicator, not final accounting profit."
              : "Net due movement = delivery earning − customer payments for each period. It is not the cumulative customer outstanding balance."}
          </p>
        </div>
      ) : null}
    </section>
  );
}

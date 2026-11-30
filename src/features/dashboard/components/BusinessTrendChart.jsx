import { useMemo, useState } from "react";
import { ChartNoAxesCombined, X } from "lucide-react";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "earning", label: "Earning" },
  { key: "expense", label: "Expense" },
  { key: "payment", label: "Payment" },
  { key: "profit", label: "Profit" },
  { key: "due", label: "Due" },
];

const SERIES = {
  earning: {
    label: "Earning",
    color: "#0D9488",
  },
  payment: {
    label: "Payment",
    color: "#2563EB",
  },
  expense: {
    label: "Expense",
    color: "#E87979",
  },
  profit: {
    label: "Operating Surplus",
    color: "#6F987B",
  },
  due: {
    label: "Net Due Movement",
    color: "#D6A63A",
  },
};

const DESCRIPTION = {
  overview: "Business financial overview",
  earning: "Delivery earnings",
  expense: "Recorded business expenses",
  payment: "Customer payments received",
  profit: "Operating surplus indicator",
  due: "Period-wise due movement",
};

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const compactCurrency = (value) => {
  const num = Number(value) || 0;
  const sign = num < 0 ? "-" : "";
  const amount = Math.abs(num);

  if (amount >= 10000000) {
    return `${sign}₹${(amount / 10000000).toFixed(1)}Cr`;
  }
  if (amount >= 100000) {
    return `${sign}₹${(amount / 100000).toFixed(1)}L`;
  }
  if (amount >= 1000) {
    return `${sign}₹${(amount / 1000).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(amount)}`;
};

const getMetricValue = (item, key) => {
  const earning = Number(item.earning) || 0;
  const payment = Number(item.payment) || 0;
  const expense = Number(item.expense) || 0;

  switch (key) {
    case "earning":
      return earning;
    case "payment":
      return payment;
    case "expense":
      return expense;
    // Operational indicator, not accounting profit
    case "profit":
      return earning - expense;
    // Period-wise movement, not cumulative customer outstanding
    case "due":
      return earning - payment;
    default:
      return 0;
  }
};

function getVisibleSeries(activeTab) {
  if (activeTab === "overview") {
    return ["earning", "payment", "expense"];
  }
  return [activeTab];
}

function BarChart({
  data,
  activeTab,
  selectedPeriod,
  onSelectPeriod,
}) {
  const width = 900;
  const height = 340;

  const left = 72;
  const right = 18;
  const top = 22;
  const bottom = 48;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const visibleSeries = getVisibleSeries(activeTab);

  const allValues = data.flatMap((item) =>
    visibleSeries.map((key) => getMetricValue(item, key))
  );

  const positiveMax = Math.max(
    1,
    ...allValues.filter((value) => value > 0)
  );
  const negativeMin = Math.min(
    0,
    ...allValues.filter((value) => value < 0)
  );

  const maxValue = positiveMax * 1.15;
  const minValue = negativeMin * 1.15;
  const range = maxValue - minValue || 1;
  const zeroY = top + (maxValue / range) * chartHeight;

  const groupWidth = chartWidth / Math.max(data.length, 1);
  const groupPadding = Math.min(10, groupWidth * 0.14);
  const barGap = visibleSeries.length > 1 ? 4 : 0;
  const availableBarWidth = Math.max(8, groupWidth - groupPadding * 2);

  const barWidth = Math.max(
    5,
    Math.min(
      28,
      (availableBarWidth - barGap * (visibleSeries.length - 1)) /
        visibleSeries.length
    )
  );

  const actualGroupWidth =
    visibleSeries.length * barWidth +
    (visibleSeries.length - 1) * barGap;

  const gridValues = Array.from(
    { length: 5 },
    (_, index) => maxValue - (index / 4) * range
  );

  const getY = (value) =>
    top + ((maxValue - value) / range) * chartHeight;

  if (!data.length) return null;

  return (
    <div className="w-full overflow-x-auto pb-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${activeTab} business trend bar chart`}
        className="h-auto w-full min-w-[520px] select-none sm:min-w-0"
      >
        {/* Horizontal grid lines & Y-axis labels */}
        {gridValues.map((value, index) => {
          const y = getY(value);
          return (
            <g key={index}>
              <line
                x1={left}
                y1={y}
                x2={width - right}
                y2={y}
                stroke="#EEF2F6"
                strokeWidth="1"
              />
              <text
                x={left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fontWeight="500"
                fill="#64748B"
              >
                {compactCurrency(value)}
              </text>
            </g>
          );
        })}

        {/* Zero baseline */}
        <line
          x1={left}
          y1={zeroY}
          x2={width - right}
          y2={zeroY}
          stroke="#CBD5E1"
          strokeWidth="1.25"
        />

        {/* Bars & X-axis labels */}
        {data.map((item, index) => {
          const groupX = left + index * groupWidth;
          const startX = groupX + (groupWidth - actualGroupWidth) / 2;
          const isSelected = selectedPeriod === item.key;

          return (
            <g key={item.key}>
              {isSelected && (
                <rect
                  x={groupX + 2}
                  y={top}
                  width={Math.max(0, groupWidth - 4)}
                  height={chartHeight}
                  rx="8"
                  fill="#F8FAFC"
                />
              )}

              {visibleSeries.map((key, seriesIndex) => {
                const value = getMetricValue(item, key);
                const y = getY(value);
                const barHeight = Math.max(0, Math.abs(zeroY - y));
                const x = startX + seriesIndex * (barWidth + barGap);

                return (
                  <rect
                    key={key}
                    x={x}
                    y={Math.min(y, zeroY)}
                    width={barWidth}
                    height={barHeight}
                    rx="4"
                    fill={SERIES[key].color}
                    opacity={selectedPeriod && !isSelected ? 0.35 : 0.92}
                    className="transition-opacity duration-150"
                  >
                    <title>
                      {`${item.label} · ${SERIES[key].label}: ${currency(value)}`}
                    </title>
                  </rect>
                );
              })}

              {/* Interactive hit target */}
              <rect
                x={groupX}
                y={top}
                width={groupWidth}
                height={height - top}
                fill="transparent"
                className="cursor-pointer"
                onClick={() =>
                  onSelectPeriod(isSelected ? null : item.key)
                }
              />

              {/* X-axis label */}
              <text
                x={groupX + groupWidth / 2}
                y={height - 14}
                textAnchor="middle"
                fontSize="12"
                fontWeight={isSelected ? "700" : "500"}
                fill={isSelected ? "#0F172A" : "#64748B"}
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function BusinessTrendChart({ data }) {
  const [activeTab, setActiveTab] = useState("payment");
  const [period, setPeriod] = useState("monthly");
  const [selectedPeriod, setSelectedPeriod] = useState(null);

  const chartData = useMemo(() => {
    const source = period === "monthly" ? data?.monthly : data?.yearly;
    return Array.isArray(source) ? source : [];
  }, [data, period]);

  const selectedItem = chartData.find((item) => item.key === selectedPeriod);
  const activeSeries = getVisibleSeries(activeTab);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            Business Trend
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            {DESCRIPTION[activeTab]}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          {/* Metric tabs */}
          <div
            role="tablist"
            aria-label="Financial metric"
            className="flex overflow-x-auto rounded-xl bg-slate-100 p-1"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedPeriod(null);
                  }}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Period toggle */}
          <div
            role="group"
            aria-label="Chart time period"
            className="inline-flex self-start rounded-xl bg-slate-100 p-1 sm:self-auto"
          >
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
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition sm:text-sm ${
                    active
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center gap-4 sm:gap-6">
        {activeSeries.map((key) => (
          <div
            key={key}
            className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:text-sm"
          >
            <span
              className="h-3 w-3 shrink-0 rounded-xs"
              style={{ backgroundColor: SERIES[key].color }}
            />
            <span>{SERIES[key].label}</span>
          </div>
        ))}
      </div>

      {/* Selected period breakdown */}
      {selectedItem && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 sm:p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {selectedItem.label} Breakdown
            </span>
            <button
              type="button"
              onClick={() => setSelectedPeriod(null)}
              aria-label="Clear selection"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {activeSeries.map((key) => (
              <div
                key={key}
                className="rounded-xl border border-slate-200/80 bg-white p-3"
              >
                <p className="text-xs font-medium text-slate-500">
                  {SERIES[key].label}
                </p>
                <p className="mt-1 text-base font-bold text-slate-950 tabular-nums sm:text-lg">
                  {currency(getMetricValue(selectedItem, key))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chart or Empty State */}
      {chartData.length > 0 ? (
        <div className="mt-4">
          <BarChart
            data={chartData}
            activeTab={activeTab}
            selectedPeriod={selectedPeriod}
            onSelectPeriod={setSelectedPeriod}
          />
        </div>
      ) : (
        <div className="mt-4 flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
          <div className="rounded-2xl bg-slate-100 p-3.5 text-slate-500">
            <ChartNoAxesCombined size={26} />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800 sm:text-base">
            No trend data available
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 sm:text-sm">
            Financial records will appear here once transactions are added.
          </p>
        </div>
      )}

      {/* Footer note */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <p className="text-xs text-slate-500 sm:text-[13px]">
          {activeTab === "profit"
            ? "Operating Surplus = Delivery Earning − Recorded Expenses (operational indicator, not final accounting profit)."
            : activeTab === "due"
              ? "Net Due Movement = Delivery Earning − Customer Payments for the selected period (not cumulative due)."
              : "Tap or click any period bar to inspect exact figures."}
        </p>
      </div>
    </section>
  );
}
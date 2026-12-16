import { Users, Package, Wallet, MapPinned } from "lucide-react";

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function Card({ title, value, description, icon: Icon, tone = "indigo" }) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    sky: "bg-sky-50 text-sky-700 ring-sky-100",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    rose: "bg-rose-50 text-rose-700 ring-rose-100",
  };

  return (
    <article className="min-w-0 rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_20px_rgba(32,34,58,0.035)] transition-all hover:border-indigo-200/80 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {title}
          </p>

          <p className="mt-1.5 truncate text-lg sm:text-xl font-extrabold leading-tight text-[#20223A] tabular-nums">
            {value}
          </p>

          <p className="mt-1 truncate text-[11px] leading-4 text-slate-400">
            {description}
          </p>
        </div>

        <div
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          <Icon size={17} aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}

export default function GroupSummaryCards({ summary = {} }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 font-sans sm:gap-3.5 xl:grid-cols-4">
      <Card
        title="Total Groups"
        value={Number(summary?.totalGroups) || 0}
        description="Registered customer groups"
        icon={MapPinned}
        tone="indigo"
      />

      <Card
        title="Total Customers"
        value={Number(summary?.totalCustomers) || 0}
        description="Customers assigned to groups"
        icon={Users}
        tone="emerald"
      />

      <Card
        title="Balance Jar"
        value={Number(summary?.balanceJar) || 0}
        description="Jars currently with customers"
        icon={Package}
        tone="sky"
      />

      <Card
        title="Total Outstanding"
        value={formatCurrency(summary?.totalDue)}
        description="Net customer dues"
        icon={Wallet}
        tone="rose"
      />
    </div>
  );
}

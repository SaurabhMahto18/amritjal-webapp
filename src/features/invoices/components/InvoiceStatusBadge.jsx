import {
  AlertCircle,
  Ban,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  FileEdit,
} from "lucide-react";

const STATUS_MAP = {
  paid: {
    label: "Paid",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    Icon: CheckCircle2,
  },
  partially_paid: {
    label: "Partially Paid",
    badge: "bg-amber-50 text-amber-700 ring-amber-200/80",
    Icon: Clock,
  },
  partial: {
    label: "Partially Paid",
    badge: "bg-amber-50 text-amber-700 ring-amber-200/80",
    Icon: Clock,
  },
  unpaid: {
    label: "Unpaid",
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    Icon: CircleDollarSign,
  },
  overdue: {
    label: "Overdue",
    badge: "bg-orange-50 text-orange-700 ring-orange-200/80",
    Icon: AlertCircle,
  },
  draft: {
    label: "Draft",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    Icon: FileEdit,
  },
  void: {
    label: "Void",
    badge: "bg-slate-100 text-slate-400 ring-slate-200",
    Icon: Ban,
  },
};

const SIZE_MAP = {
  sm: "px-2 py-0.5 text-[10px]",
  md: "px-2.5 py-1 text-[11px]",
  lg: "px-3 py-1.5 text-xs",
};

export default function InvoiceStatusBadge({
  status = "Unpaid",
  showIcon = true,
  size = "md",
  className = "",
}) {
  const key = String(status || "unpaid")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  const config = STATUS_MAP[key] || {
    label: status || "Unknown",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    Icon: CircleDollarSign,
  };

  const { label, badge, Icon } = config;
  const iconSize = size === "sm" ? 11 : size === "lg" ? 14 : 12;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg font-bold ring-1 ring-inset ${badge} ${
        SIZE_MAP[size] || SIZE_MAP.md
      } ${className}`.trim()}
    >
      {showIcon && <Icon size={iconSize} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { adminRevenueService } from "../services/adminRevenueService";

// =====================================================
// LOCAL SVG ICONS (Zero external package dependency)
// =====================================================

function Icon({ children, className = "", size = 16, ...props }) {
  return (
    <svg
      xmlns="http://w3.org"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const FiSearch = (props) => (
  <Icon {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Icon>
);

const FiPlus = (props) => (
  <Icon {...props}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

const FiDownload = (props) => (
  <Icon {...props}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
  </Icon>
);

const FiX = (props) => (
  <Icon {...props}>
    <path d="m18 6-12 12M6 6l12 12" />
  </Icon>
);

const FiTrendingUp = (props) => (
  <Icon {...props}>
    <path d="m22 7-8.5 8.5-5-5L2 17" />
    <path d="M16 7h6v6" />
  </Icon>
);

const FiClock = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </Icon>
);

const FiRotateCcw = (props) => (
  <Icon {...props}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
);

const FiAlertCircle = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </Icon>
);

const FiCheckCircle = (props) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="10" />
    <path d="m8 12 3 3 5-6" />
  </Icon>
);

const FiEye = (props) => (
  <Icon {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

const FiEdit3 = (props) => (
  <Icon {...props}>
    <path d="m16 4 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15v5Z" />
  </Icon>
);

const FiTrash2 = (props) => (
  <Icon {...props}>
    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Icon>
);

const FiCreditCard = (props) => (
  <Icon {...props}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M2 10h20M7 15h3" />
  </Icon>
);

const FiBarChart = (props) => (
  <Icon {...props}>
    <path d="M12 20V10M18 20V4M6 20v-4" />
  </Icon>
);

const FiList = (props) => (
  <Icon {...props}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </Icon>
);

const FiRefreshCw = (props) => (
  <Icon {...props}>
    <path d="M20 7v5h-5M4 17v-5h5" />
    <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" />
  </Icon>
);

const FiPrinter = (props) => (
  <Icon {...props}>
    <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" rx="1" />
  </Icon>
);

const FiCheck = (props) => (
  <Icon {...props}>
    <path d="m5 12 4 4L19 6" />
  </Icon>
);

// =====================================================
// HELPERS & PRINT RECEIPT GENERATOR
// =====================================================

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const todayString = () => toLocalDateString(new Date());

const getDateBefore = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toLocalDateString(date);
};

const toDateTimeLocal = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const getMonthKeyFromDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

const statusConfig = {
  successful: {
    label: "Successful",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  pending: {
    label: "Pending",
    badge: "bg-amber-50 text-amber-700 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  failed: {
    label: "Failed",
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  rejected: {
    label: "Rejected",
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
  refunded: {
    label: "Refunded",
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    dot: "bg-indigo-500",
  },
};

const paymentMethodLabel = (method) => {
  const labels = {
    upi: "UPI",
    cash: "Cash",
    bank_transfer: "Bank Transfer",
    other: "Other",
  };
  return labels[method] || method || "—";
};

const getPaymentReference = (payment) =>
  payment.reference_no ||
  payment.provider_payment_id ||
  payment.transaction_id ||
  "—";

// Printable / Save-as-PDF Payment Receipt Generator
function printPaymentReceipt(payment) {
  if (!payment || typeof window === "undefined") return;

  const esc = (str) =>
    String(str ?? "—")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const win = window.open("", "_blank", "width=760,height=860");
  if (!win) {
    alert("Please allow pop-ups in your browser to print or save the receipt.");
    return;
  }

  const receiptHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Payment Receipt - ${esc(payment.businesses?.name || payment.id)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    .sheet { max-width: 640px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; }
    .header { background: #090d16; color: #fff; padding: 24px 28px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; }
    .badge { background: rgba(16,185,129,0.2); color: #34d399; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .body { padding: 28px; }
    .amount-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .amount { font-size: 28px; font-weight: 800; color: #065f46; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .cell { border: 1px solid #f1f5f9; background: #f8fafc; padding: 12px 14px; border-radius: 10px; }
    .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; }
    .val { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 4px; word-break: break-all; }
    .footer { border-top: 1px solid #e2e8f0; padding: 16px 28px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">JALVYAPAR HQ</div>
        <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Official Subscription Settlement Receipt</div>
      </div>
      <span class="badge">${esc(payment.payment_status || "Recorded")}</span>
    </div>
    <div class="body">
      <div class="amount-box">
        <div>
          <div class="lbl">Amount Settled</div>
          <div class="amount">${esc(formatCurrency(payment.amount))}</div>
        </div>
        <div style="text-align:right">
          <div class="lbl">Payment Date</div>
          <div class="val">${esc(formatDateTime(payment.paid_at || payment.created_at))}</div>
        </div>
      </div>
      <div class="grid">
        <div class="cell"><div class="lbl">Business Name</div><div class="val">${esc(payment.businesses?.name)}</div></div>
        <div class="cell"><div class="lbl">Subscription Plan</div><div class="val">${esc(payment.subscription_plans?.name)}</div></div>
        <div class="cell"><div class="lbl">Payment Method</div><div class="val">${esc(paymentMethodLabel(payment.payment_method))}</div></div>
        <div class="cell"><div class="lbl">Billing Cycle</div><div class="val">${esc(payment.billing_cycle || "Standard")}</div></div>
        <div class="cell"><div class="lbl">Reference / UTR</div><div class="val">${esc(getPaymentReference(payment))}</div></div>
        <div class="cell"><div class="lbl">Receipt / Payment ID</div><div class="val">${esc(payment.id)}</div></div>
      </div>
    </div>
    <div class="footer">
      <span>Generated by JalVyapar HQ Console</span>
      <span>${esc(formatDateTime(new Date().toISOString()))}</span>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(receiptHtml);
  win.document.close();
}

// Smooth count-up hook for currency & numbers
function useAnimatedNumber(target, duration = 450) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const end = Number(target) || 0;
    const start = prevRef.current;
    if (start === end) {
      setDisplay(end);
      return;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration]);

  return display;
}

// =====================================================
// COMMON UI COMPONENTS (Screenshot Hybrid Theme + Contrast Accents)
// =====================================================

function MetricCard({
  title,
  rawNumber,
  formattedOverride,
  subtitle,
  icon,
  tone = "emerald",
  heroDark = false,
  active = false,
  onClick,
  delay = 0,
}) {
  const animatedVal = useAnimatedNumber(rawNumber ?? 0);

  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/80",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-200/80",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/80",
    rose: "bg-rose-50 text-rose-600 ring-rose-200/80",
  };

  const Wrapper = onClick ? "button" : "div";

  if (heroDark) {
    return (
      <Wrapper
        {...(onClick ? { type: "button", onClick, "aria-pressed": active } : {})}
        style={{ animationDelay: `${delay}ms` }}
        className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-[#090D16] p-4 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
          active
            ? "border-emerald-400 ring-2 ring-emerald-500/35"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/25 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">
              {title}
            </p>
            <p className="mt-2 truncate text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
              {formattedOverride !== undefined
                ? formattedOverride
                : formatCurrency(animatedVal)}
            </p>
            {subtitle && (
              <p className="mt-2 truncate text-[11px] text-emerald-400/90">
                {subtitle}
              </p>
            )}
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 transition-transform group-hover:scale-105">
            {icon}
          </span>
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper
      {...(onClick ? { type: "button", onClick, "aria-pressed": active } : {})}
      style={{ animationDelay: `${delay}ms` }}
      className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
        active
          ? "border-emerald-500 ring-2 ring-emerald-500/25 shadow-sm"
          : "border-slate-200/90 hover:border-slate-300 hover:shadow-sm"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {formattedOverride !== undefined
              ? formattedOverride
              : formatCurrency(animatedVal)}
          </p>
          {subtitle && (
            <p className="mt-2 truncate text-[11px] text-slate-400">
              {subtitle}
            </p>
          )}
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            tones[tone] || tones.emerald
          }`}
        >
          {icon}
        </span>
      </div>
    </Wrapper>
  );
}

// Interactive Monthly Revenue Bar Chart (Clicking a bar filters the ledger to that month)
function RevenueChart({ data = [], selectedMonthKey = "", onSelectMonth }) {
  const maxValue = Math.max(
    ...data.map((item) => Number(item.revenue) || 0),
    1
  );

  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-500 sm:text-sm">
        No revenue chart data available for this period.
      </div>
    );
  }

  return (
    <div className="relative flex h-56 items-end gap-2.5 overflow-x-auto rounded-xl border border-slate-200/80 bg-gradient-to-b from-slate-50/60 to-emerald-50/25 px-3 pb-3 pt-7 sm:h-64 sm:gap-3.5 sm:px-4">
      {data.map((item, idx) => {
        const revenue = Number(item.revenue) || 0;
        const height =
          revenue > 0 ? Math.max((revenue / maxValue) * 86, 4) : 2;
        const isSelected = selectedMonthKey === item.key;

        return (
          <button
            type="button"
            key={item.key}
            onClick={() => onSelectMonth?.(item)}
            className="group flex h-full min-w-[40px] flex-1 flex-col items-center justify-end gap-2 outline-none"
            title={`Filter ledger to ${item.label}: ${formatCurrency(revenue)}`}
          >
            <div className="relative flex h-full w-full items-end justify-center">
              <div className="pointer-events-none absolute -top-6 z-10 hidden whitespace-nowrap rounded-lg bg-[#090D16] px-2 py-0.5 text-[10px] font-bold text-emerald-400 shadow-md group-hover:block">
                {formatCurrency(revenue)}
              </div>

              <div
                style={{
                  height: `${height}%`,
                  animationDelay: `${Math.min(idx * 35, 350)}ms`,
                }}
                className={`hq-bar-grow w-full max-w-11 rounded-t-lg transition-all duration-200 ${
                  isSelected
                    ? "bg-[#090D16] ring-2 ring-emerald-500"
                    : revenue > 0
                    ? "bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-400 group-hover:from-[#090D16] group-hover:to-emerald-500"
                    : "bg-slate-200/80"
                }`}
              />
            </div>

            <span
              className={`whitespace-nowrap text-[10px] font-bold ${
                isSelected
                  ? "rounded bg-[#090D16] px-1.5 py-0.5 text-emerald-400"
                  : "text-slate-500 group-hover:text-slate-900"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
// =====================================================
// PART 2 OF 3 - PASTE DIRECTLY BELOW PART 1
// =====================================================

function StatusBadge({ status }) {
  const cfg = statusConfig[status] || {
    label: status || "Unknown",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ${cfg.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function DetailItem({ label, value, highlight = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p
        className={`mt-1 break-all text-xs font-bold sm:text-sm ${
          highlight ? "text-emerald-700" : "text-slate-900"
        }`}
      >
        {value === null || value === undefined || value === ""
          ? "—"
          : String(value).replaceAll("_", " ")}
      </p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <span className="block text-xs font-bold text-slate-700">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm";

// =====================================================
// CSV EXPORT
// =====================================================

function downloadCSV(transactions) {
  if (!transactions?.length) return;

  const headers = [
    "Business",
    "Plan",
    "Amount",
    "Currency",
    "Payment Method",
    "Payment Provider",
    "Status",
    "Payment Date",
    "Reference",
    "Provider Payment ID",
  ];

  const rows = transactions.map((payment) => [
    payment.businesses?.name || "",
    payment.subscription_plans?.name || "",
    payment.amount,
    payment.currency || "INR",
    paymentMethodLabel(payment.payment_method),
    payment.payment_provider || "",
    payment.payment_status || "",
    payment.paid_at || payment.created_at || "",
    payment.reference_no || "",
    payment.provider_payment_id || "",
  ]);

  const escapeCSV = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `platform-payments-${todayString()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// =====================================================
// EDIT PAYMENT MODAL (Obsidian Header + Light Form Body)
// =====================================================

function EditPaymentModal({ payment, onClose, onSave, saving }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState({
    amount: String(payment.amount ?? ""),
    currency: payment.currency || "INR",
    payment_status: payment.payment_status || "pending",
    payment_method: payment.payment_method || "upi",
    payment_provider: payment.payment_provider || "",
    provider_payment_id: payment.provider_payment_id || "",
    reference_no: payment.reference_no || "",
    paid_at: toDateTimeLocal(payment.paid_at),
    billing_cycle: payment.billing_cycle || "",
    notes: payment.notes || "",
  });

  const [confirmSuccessful, setConfirmSuccessful] = useState(false);

  const updateField = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const submit = (event) => {
    event.preventDefault();

    if (Number(form.amount) < 0 || !Number.isFinite(Number(form.amount))) {
      return;
    }

    if (
      form.payment_status === "successful" &&
      payment.payment_status !== "successful" &&
      !confirmSuccessful
    ) {
      alert(
        "Please confirm that this payment has actually been received and verified."
      );
      return;
    }

    onSave({
      amount: Number(form.amount),
      currency: form.currency,
      payment_status: form.payment_status,
      payment_method: form.payment_method,
      payment_provider: form.payment_provider || null,
      provider_payment_id: form.provider_payment_id || null,
      reference_no: form.reference_no || null,
      paid_at: form.paid_at ? new Date(form.paid_at).toISOString() : null,
      billing_cycle: form.billing_cycle || null,
      notes: form.notes || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="hq-sheet-up flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="shrink-0 bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Payment Management
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">{amritStaticT("Edit Payment Record")}</h2>
              <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{amritStaticT("ID:") + " "}{payment.id}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label={amritStaticT("Close modal")}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
            >
              <FiX size={17} />
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
          <Field label={amritStaticT("Amount (INR)")}>
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => updateField("amount", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={amritStaticT("Currency")}>
            <select
              value={form.currency}
              onChange={(e) => updateField("currency", e.target.value)}
              className={inputClass}
            >
              <option value="INR">INR</option>
            </select>
          </Field>

          <Field label={amritStaticT("Payment Status")}>
            <select
              value={form.payment_status}
              onChange={(e) => updateField("payment_status", e.target.value)}
              className={inputClass}
            >
              <option value="pending">{amritStaticT("Pending")}</option>
              <option value="successful">Successful</option>
              <option value="failed">{amritStaticT("Failed")}</option>
              <option value="refunded">Refunded</option>
              <option value="rejected">{amritStaticT("Rejected")}</option>
            </select>
          </Field>

          <Field label={amritStaticT("Payment Method")}>
            <select
              value={form.payment_method}
              onChange={(e) => updateField("payment_method", e.target.value)}
              className={inputClass}
            >
              <option value="upi">UPI</option>
              <option value="bank_transfer">{amritStaticT("Bank Transfer")}</option>
              <option value="cash">{amritStaticT("Cash")}</option>
              <option value="other">{amritStaticT("Other")}</option>
            </select>
          </Field>

          <Field label={amritStaticT("Payment Provider")}>
            <input
              value={form.payment_provider}
              onChange={(e) => updateField("payment_provider", e.target.value)}
              placeholder={amritStaticT("e.g. UPI / Razorpay / Bank")}
              className={inputClass}
            />
          </Field>

          <Field label={amritStaticT("Provider Payment ID")}>
            <input
              value={form.provider_payment_id}
              onChange={(e) =>
                updateField("provider_payment_id", e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label={amritStaticT("Reference / UTR Number")}>
            <input
              value={form.reference_no}
              onChange={(e) => updateField("reference_no", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={amritStaticT("Paid At")}>
            <input
              type="datetime-local"
              value={form.paid_at}
              onChange={(e) => updateField("paid_at", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label={amritStaticT("Billing Cycle")}>
            <select
              value={form.billing_cycle}
              onChange={(e) => updateField("billing_cycle", e.target.value)}
              className={inputClass}
            >
              <option value="">Not specified</option>
              <option value="monthly">{amritStaticT("Monthly")}</option>
              <option value="yearly">{amritStaticT("Yearly")}</option>
            </select>
          </Field>

          <div className="sm:col-span-2">
            <Field label={amritStaticT("Admin Notes")}>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Add internal payment notes…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />
            </Field>
          </div>

          {form.payment_status === "successful" &&
            payment.payment_status !== "successful" && (
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:col-span-2 sm:text-sm">
                <input
                  type="checkbox"
                  checked={confirmSuccessful}
                  onChange={(e) => setConfirmSuccessful(e.target.checked)}
                  className="mt-1 h-4 w-4 shrink-0 accent-emerald-600"
                />
                <span className="leading-relaxed text-amber-900">
                  I confirm that the payment has been received and independently
                  verified. Changing this status updates revenue totals.
                </span>
              </label>
            )}
        </div>

        <footer className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
          >{amritStaticT("Cancel")}</button>

          <button
            type="submit"
            disabled={saving}
            className="min-h-10 rounded-xl bg-[#090D16] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50 sm:text-sm"
          >
            {saving ? amritStaticT("Saving Changes…") : amritStaticT("Save Changes")}
          </button>
        </footer>
      </form>
    </div>
  );
}

// =====================================================
// DELETE CONFIRMATION MODAL
// =====================================================

function DeletePaymentModal({ payment, onClose, onConfirm, deleting }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [acknowledged, setAcknowledged] = useState(false);
  const isSuccessful = payment.payment_status === "successful";

  return (
    <div
      className="fixed inset-0 z-[130] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-payment-title"
        className="hq-sheet-up w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="bg-[#090D16] px-5 py-4 text-white sm:px-6">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400 ring-1 ring-rose-500/35">
              <FiAlertCircle size={19} />
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-400">
                Permanent Action
              </p>
              <h2
                id="delete-payment-title"
                className="text-base font-bold text-white sm:text-lg"
              >{amritStaticT("Delete Payment Record?")}</h2>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            You are about to permanently delete the payment entry for{" "}
            <strong className="text-slate-900">
              {payment.businesses?.name || "this business"}
            </strong>
            .
          </p>

          <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{amritStaticT("Amount")}</span>
              <strong className="font-bold text-slate-900">
                {formatCurrency(payment.amount)}
              </strong>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">{amritStaticT("Status")}</span>
              <StatusBadge status={payment.payment_status} />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">{amritStaticT("Reference")}</span>
              <strong className="break-all text-right font-mono text-xs text-slate-700">
                {getPaymentReference(payment)}
              </strong>
            </div>
          </div>

          <div className="mt-3.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] leading-relaxed text-rose-800 sm:text-xs">
            Deleting this record is irreversible. It does not issue a refund,
            reverse a bank transfer, or cancel an active subscription.
          </div>

          {isSuccessful && (
            <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-rose-600"
              />
              <span>
                I understand this is a verified successful payment and confirm I
                am authorized to remove this record.
              </span>
            </label>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="min-h-10 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            >{amritStaticT("Cancel")}</button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting || (isSuccessful && !acknowledged)}
              className="min-h-10 flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              {deleting ? amritStaticT("Deleting…") : amritStaticT("Delete Payment")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

// =====================================================
// MAIN COMPONENT STATE & HANDLERS
// =====================================================

export default function AdminRevenue() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState(null);
  const [activeView, setActiveView] = useState("overview"); // "overview" | "ledger"
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [startDate, setStartDate] = useState(getDateBefore(365));
  const [endDate, setEndDate] = useState(todayString());
  const [activeQuickRange, setActiveQuickRange] = useState(365);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(null); // { key, label }
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "amount_desc" | "amount_asc"
  const [page, setPage] = useState(1);

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);
  const [deletingPayment, setDeletingPayment] = useState(null);

  const [savingPayment, setSavingPayment] = useState(false);
  const [quickVerifyingId, setQuickVerifyingId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const pageSize = 10;

  // SEO Protection: Prevent search engine indexing of internal admin routes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Revenue & Payments | JalVyapar HQ";

    let metaRobots = document.querySelector('meta[name="robots"]');
    const createdMeta = !metaRobots;
    const prevContent = metaRobots?.getAttribute("content") || "";

    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.setAttribute("name", "robots");
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute("content", "noindex, nofollow, noarchive");

    return () => {
      document.title = prevTitle;
      if (createdMeta && metaRobots) {
        metaRobots.remove();
      } else if (metaRobots) {
        metaRobots.setAttribute("content", prevContent);
      }
    };
  }, []);

  // Load revenue analytics (supports silent background auto-sync)
  const loadAnalytics = useCallback(
    async ({ silent = false } = {}) => {
      if (startDate && endDate && startDate > endDate) {
        setError("Start date cannot be after end date.");
        return;
      }

      try {
        if (silent) {
          setSyncing(true);
        } else {
          setLoading(true);
          setError("");
        }

        const result = await adminRevenueService.getRevenueAnalytics({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });

        setAnalytics(result);
        if (!silent) setPage(1);
      } catch (err) {
        if (!silent) {
          setError(err.message || "Unable to load revenue analytics.");
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [startDate, endDate]
  );

  // Initial fetch + 60s silent background auto-sync (replaces top refresh button)
  useEffect(() => {
    loadAnalytics();
    const interval = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        !selectedPayment &&
        !editingPayment &&
        !deletingPayment
      ) {
        loadAnalytics({ silent: true });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [loadAnalytics, selectedPayment, editingPayment, deletingPayment]);

  // Escape key + body scroll lock for active modals
  useEffect(() => {
    if (!selectedPayment && !editingPayment && !deletingPayment) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        if (deletingPayment && !deleting) setDeletingPayment(null);
        else if (editingPayment && !savingPayment) setEditingPayment(null);
        else if (selectedPayment) setSelectedPayment(null);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [
    selectedPayment,
    editingPayment,
    deletingPayment,
    savingPayment,
    deleting,
  ]);

  // Payment channel mix breakdown (computed from verified successful transactions)
  const channelMix = useMemo(() => {
    if (!analytics?.recentTransactions) return [];
    const totals = {};
    let grand = 0;

    for (const tx of analytics.recentTransactions) {
      if (tx.payment_status !== "successful") continue;
      const key = tx.payment_method || "other";
      const amt = Number(tx.amount) || 0;
      if (!totals[key]) totals[key] = { method: key, amount: 0, count: 0 };
      totals[key].amount += amt;
      totals[key].count += 1;
      grand += amt;
    }

    return Object.values(totals)
      .map((item) => ({
        ...item,
        share: grand > 0 ? Math.round((item.amount / grand) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [analytics]);

  // Filter & sort transactions
  const filteredTransactions = useMemo(() => {
    if (!analytics) return [];
    const searchValue = search.trim().toLowerCase();

    const filtered = analytics.recentTransactions.filter((payment) => {
      const matchesStatus =
        statusFilter === "all" || payment.payment_status === statusFilter;
      const matchesMethod =
        methodFilter === "all" || payment.payment_method === methodFilter;
      const matchesMonth =
        !selectedMonth ||
        getMonthKeyFromDate(payment.paid_at || payment.created_at) ===
          selectedMonth.key;

      const searchableText = [
        payment.businesses?.name,
        payment.subscription_plans?.name,
        payment.reference_no,
        payment.provider_payment_id,
        payment.payment_method,
        payment.payment_provider,
        payment.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchValue || searchableText.includes(searchValue);

      return matchesStatus && matchesMethod && matchesMonth && matchesSearch;
    });

    if (sortBy === "amount_desc") {
      return [...filtered].sort(
        (a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0)
      );
    }
    if (sortBy === "amount_asc") {
      return [...filtered].sort(
        (a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0)
      );
    }
    return filtered;
  }, [analytics, search, statusFilter, methodFilter, selectedMonth, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / pageSize)
  );

  const paginatedTransactions = filteredTransactions.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const change =
    analytics?.lastMonthRevenue > 0
      ? ((analytics.thisMonthRevenue - analytics.lastMonthRevenue) /
          analytics.lastMonthRevenue) *
        100
      : null;

  const maxPlanRevenue = Math.max(
    ...(analytics?.planRevenue || []).map((plan) => Number(plan.revenue) || 0),
    1
  );

  const setQuickRange = (days) => {
    setActiveQuickRange(days);
    setSelectedMonth(null);
    setStartDate(getDateBefore(days));
    setEndDate(todayString());
  };

  const resetFilters = () => {
    setActiveQuickRange(365);
    setStartDate(getDateBefore(365));
    setEndDate(todayString());
    setSearch("");
    setStatusFilter("all");
    setMethodFilter("all");
    setSelectedMonth(null);
    setSortBy("newest");
    setPage(1);
  };

  // One-tap Quick Verify for pending payments
  const handleQuickVerify = async (payment) => {
    if (!payment || quickVerifyingId) return;
    if (
      !window.confirm(
        `Mark ${formatCurrency(payment.amount)} from ${
          payment.businesses?.name || "this business"
        } as verified & successful?`
      )
    ) {
      return;
    }

    try {
      setQuickVerifyingId(payment.id);
      setError("");
      setSuccessMessage("");

      await adminRevenueService.updatePayment(payment.id, {
        payment_status: "successful",
        paid_at: payment.paid_at || new Date().toISOString(),
      });

      setSuccessMessage(
        `Payment of ${formatCurrency(payment.amount)} verified successfully.`
      );
      await loadAnalytics({ silent: true });
    } catch (err) {
      setError(err.message || "Unable to verify payment.");
    } finally {
      setQuickVerifyingId(null);
    }
  };

  const handleUpdatePayment = async (payload) => {
    if (!editingPayment) return;
    try {
      setSavingPayment(true);
      setError("");
      setSuccessMessage("");

      await adminRevenueService.updatePayment(editingPayment.id, payload);
      setEditingPayment(null);
      setSelectedPayment(null);
      setSuccessMessage("Payment updated successfully.");
      await loadAnalytics({ silent: true });
    } catch (err) {
      console.error("Update payment error:", err);
      setError(err.message || "Unable to update payment.");
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeletePayment = async () => {
    if (!deletingPayment) return;
    try {
      setDeleting(true);
      setError("");
      setSuccessMessage("");

      await adminRevenueService.deletePayment(deletingPayment.id);
      setDeletingPayment(null);
      setSelectedPayment(null);
      setSuccessMessage("Payment record deleted successfully.");
      await loadAnalytics({ silent: true });
    } catch (err) {
      console.error("Delete payment error:", err);
      setError(err.message || "Unable to delete payment.");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveLedgerFilter =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    methodFilter !== "all" ||
    Boolean(selectedMonth);

      // =====================================================
  // PART 3 OF 3 - PASTE DIRECTLY BELOW PART 2
  // =====================================================

  return (
    <section
      aria-label={amritStaticT("Revenue and payment analytics")}
      className="w-full min-w-0 space-y-4 sm:space-y-5"
    >
      {/* Keyframe animations */}
      <style>{`
        @keyframes hqFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hqSheetUp {
          from { opacity: 0; transform: translateY(20px) scale(0.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes hqBarGrow {
          from { transform: scaleY(0); transform-origin: bottom; }
          to { transform: scaleY(1); transform-origin: bottom; }
        }
        .hq-fade-up {
          animation: hqFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hq-sheet-up {
          animation: hqSheetUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hq-bar-grow {
          animation: hqBarGrow 0.48s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* FEEDBACK BANNERS */}
      {successMessage && (
        <div
          role="alert"
          className="hq-fade-up flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <FiCheckCircle className="shrink-0 text-emerald-600" size={16} />
            {successMessage}
          </span>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label={amritStaticT("Dismiss message")}
            className="rounded-lg p-1 text-emerald-700/70 hover:bg-emerald-100"
          >
            <FiX size={15} />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="hq-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <FiAlertCircle className="shrink-0 text-rose-600" size={16} />
            {error}
          </span>
          <button
            type="button"
            onClick={() => loadAnalytics()}
            className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800 hover:bg-rose-200"
          >{amritStaticT("Retry")}</button>
        </div>
      )}

      {/* TOP 4 KPI ROW (1st Card Obsidian Hero + 3 Crisp White Cards with Contrast Accents) */}
      {loading && !analytics ? (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-2xl border border-slate-200/80 bg-white"
            />
          ))}
        </div>
      ) : (
        analytics && (
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <MetricCard
              title={amritStaticT("Total Revenue")}
              rawNumber={analytics.totalRevenue}
              subtitle={amritStaticT("Verified in selected range")}
              icon={<FiCreditCard size={17} />}
              heroDark
              active={activeView === "overview"}
              onClick={() => setActiveView("overview")}
              delay={0}
            />
            <MetricCard
              title={amritStaticT("This Month")}
              rawNumber={analytics.thisMonthRevenue}
              subtitle={
                change === null
                  ? "Current calendar month"
                  : `${change > 0 ? "+" : ""}${change.toFixed(1)}% vs last month`
              }
              icon={<FiTrendingUp size={17} />}
              tone="indigo"
              delay={45}
            />
            <MetricCard
              title={amritStaticT("Pending Verification")}
              rawNumber={analytics.pendingAmount}
              subtitle={`${analytics.statusCounts.pending} awaiting review`}
              icon={<FiClock size={17} />}
              tone="amber"
              active={activeView === "ledger" && statusFilter === "pending"}
              onClick={() => {
                setActiveView("ledger");
                setStatusFilter((prev) =>
                  activeView === "ledger" && prev === "pending"
                    ? "all"
                    : "pending"
                );
                setPage(1);
              }}
              delay={90}
            />
            <MetricCard
              title={amritStaticT("Refunded & Failed")}
              rawNumber={
                (Number(analytics.refundedAmount) || 0) +
                (Number(analytics.failedAmount) || 0)
              }
              subtitle={`${
                (analytics.statusCounts.refunded || 0) +
                (analytics.statusCounts.failed || 0)
              } non-collected entries`}
              icon={<FiRotateCcw size={17} />}
              tone="rose"
              delay={135}
            />
          </div>
        )
      )}

      {/* SIMPLE VIEW SWITCHER + DATE & ACTION TOOLBAR */}
      <div
        style={{ animationDelay: "160ms" }}
        className="hq-fade-up space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Clean 2-Tab Switcher */}
          <div
            role="tablist"
            aria-label={amritStaticT("Revenue views")}
            className="grid grid-cols-2 gap-1.5 sm:flex"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === "overview"}
              onClick={() => setActiveView("overview")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeView === "overview"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <FiBarChart size={15} />
              <span>Analytics Overview</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === "ledger"}
              onClick={() => setActiveView("ledger")}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm ${
                activeView === "ledger"
                  ? "bg-[#090D16] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
              }`}
            >
              <FiList size={15} />
              <span>Payment Ledger</span>
              {analytics && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    activeView === "ledger"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-white text-slate-600"
                  }`}
                >
                  {filteredTransactions.length}
                </span>
              )}
            </button>
          </div>

          {/* Right Controls: Quick Range Pills + Record Payment */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50 p-1">
              {[
                { label: "7D", days: 7 },
                { label: "30D", days: 30 },
                { label: "90D", days: 90 },
                { label: "12M", days: 365 },
              ].map((range) => {
                const isSelected = activeQuickRange === range.days;
                return (
                  <button
                    type="button"
                    key={range.days}
                    onClick={() => setQuickRange(range.days)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      isSelected
                        ? "bg-[#090D16] text-emerald-400 shadow-2xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/revenue/new")}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 sm:text-sm"
            >
              <FiPlus size={14} />
              <span>{amritStaticT("Record Payment")}</span>
            </button>
          </div>
        </div>

        {/* Custom Date Range Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setActiveQuickRange(null);
                setSelectedMonth(null);
                setStartDate(e.target.value);
              }}
              aria-label={amritStaticT("Start date")}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 focus:bg-white"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              max={todayString()}
              onChange={(e) => {
                setActiveQuickRange(null);
                setSelectedMonth(null);
                setEndDate(e.target.value);
              }}
              aria-label={amritStaticT("End date")}
              className="h-9 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500 focus:bg-white"
            />

            {(activeQuickRange !== 365 || hasActiveLedgerFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
              >{amritStaticT("Reset")}</button>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <FiRefreshCw
              size={12}
              className={syncing ? "animate-spin text-emerald-600" : ""}
            />
            <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
          </div>
        </div>
      </div>

      {/* VIEW 1: ANALYTICS OVERVIEW */}
      {analytics && activeView === "overview" && (
        <div className="space-y-4 sm:space-y-5">
          {/* Interactive Monthly Revenue Bar Chart Card */}
          <section
            style={{ animationDelay: "180ms" }}
            className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Monthly Revenue Trajectory")}</h2>
                <span className="hidden text-[11px] text-slate-400 sm:inline">
                  (Click any bar to inspect month)
                </span>
              </div>
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                Last Month: {formatCurrency(analytics.lastMonthRevenue)}
              </span>
            </div>

            <RevenueChart
              data={analytics.monthlyRevenue}
              selectedMonthKey={selectedMonth?.key || ""}
              onSelectMonth={(monthItem) => {
                setSelectedMonth({ key: monthItem.key, label: monthItem.label });
                setActiveView("ledger");
                setPage(1);
              }}
            />
          </section>

          {/* Plan Breakdown, Channel Mix & Status Summary */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Plan-Wise Revenue */}
            <section
              style={{ animationDelay: "210ms" }}
              className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="mb-4 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Plan-Wise Revenue")}</h2>
              </div>

              {analytics.planRevenue.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No successful subscription payments found in this period.
                </p>
              ) : (
                <div className="space-y-4">
                  {analytics.planRevenue.map((plan) => (
                    <div key={plan.id}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                            {plan.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {plan.transactions}{" " + amritStaticT("transactions")}</p>
                        </div>

                        <p className="shrink-0 text-xs font-extrabold tabular-nums text-emerald-700 sm:text-sm">
                          {formatCurrency(plan.revenue)}
                        </p>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-teal-500 to-emerald-500 transition-all duration-500"
                          style={{
                            width: `${(plan.revenue / maxPlanRevenue) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* New Feature: Payment Channel Mix */}
            <section
              style={{ animationDelay: "230ms" }}
              className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-teal-500" />
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Payment Channel Mix")}</h2>
                </div>
                <span className="text-[11px] text-slate-400">Verified share</span>
              </div>

              {channelMix.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No verified channel breakdown available.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {channelMix.map((ch) => (
                    <button
                      type="button"
                      key={ch.method}
                      onClick={() => {
                        setMethodFilter(ch.method);
                        setStatusFilter("successful");
                        setActiveView("ledger");
                        setPage(1);
                      }}
                      className="block w-full text-left group"
                    >
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 group-hover:text-emerald-700">
                          {paymentMethodLabel(ch.method)}{" "}
                          <span className="font-normal text-slate-400">
                            ({ch.count})
                          </span>
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatCurrency(ch.amount)} · {ch.share}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${Math.max(ch.share, 4)}%` }}
                          className="h-full rounded-full bg-[#090D16] transition-all duration-500 group-hover:bg-emerald-600"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Payment Status Summary */}
            <section
              style={{ animationDelay: "250ms" }}
              className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Status Summary")}</h2>
                </div>
                <span className="text-[11px] text-slate-400">Tap to filter</span>
              </div>

              <div className="space-y-2">
                {Object.entries(analytics.statusCounts).map(
                  ([status, count]) => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => {
                        setStatusFilter(status);
                        setActiveView("ledger");
                        setPage(1);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-emerald-400 hover:bg-white"
                    >
                      <StatusBadge status={status} />
                      <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                        {Number(count || 0).toLocaleString("en-IN")}
                      </span>
                    </button>
                  )
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 2: PAYMENT LEDGER */}
      {analytics && activeView === "ledger" && (
        <section
          style={{ animationDelay: "180ms" }}
          className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
        >
          {/* Directory Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Payment Directory")}</h2>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                {filteredTransactions.length}
              </span>

              {selectedMonth && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#090D16] px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-400 transition hover:bg-slate-800"
                >
                  <span>Month: {selectedMonth.label}</span>
                  <FiX size={11} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => downloadCSV(filteredTransactions)}
              disabled={!filteredTransactions.length}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiDownload size={13} />
              <span>{amritStaticT("Export CSV")}</span>
            </button>
          </div>

          {/* Search, Status, Method & Sort Bar */}
          <div className="grid grid-cols-1 gap-2.5 border-b border-slate-100 p-3.5 sm:grid-cols-12 sm:px-5">
            <div className="relative sm:col-span-5">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <FiSearch size={14} />
              </span>
              <input
                type="search"
                placeholder={amritStaticT("Search business, plan, UTR…")}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} pl-9`}
              />
            </div>

            <div className="sm:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label={amritStaticT("Filter by payment status")}
                className={inputClass}
              >
                <option value="all">{amritStaticT("All Statuses")}</option>
                <option value="successful">Successful</option>
                <option value="pending">{amritStaticT("Pending")}</option>
                <option value="failed">{amritStaticT("Failed")}</option>
                <option value="refunded">Refunded</option>
                <option value="rejected">{amritStaticT("Rejected")}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <select
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setPage(1);
                }}
                aria-label={amritStaticT("Filter by payment method")}
                className={inputClass}
              >
                <option value="all">All Methods</option>
                <option value="upi">UPI</option>
                <option value="cash">{amritStaticT("Cash")}</option>
                <option value="bank_transfer">{amritStaticT("Bank Transfer")}</option>
                <option value="other">{amritStaticT("Other")}</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                aria-label={amritStaticT("Sort transactions")}
                className={inputClass}
              >
                <option value="newest">Sort: Latest First</option>
                <option value="amount_desc">Sort: Highest Amount</option>
                <option value="amount_asc">Sort: Lowest Amount</option>
              </select>
            </div>
          </div>

          {/* MOBILE COMPACT TRANSACTION CARDS (< lg) */}
          <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
            {paginatedTransactions.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-slate-500">
                No transactions match your active filters.
              </div>
            ) : (
              paginatedTransactions.map((payment) => {
                const isPending = payment.payment_status === "pending";
                const isVerifying = quickVerifyingId === payment.id;

                return (
                  <article key={payment.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {payment.businesses?.name || "Unknown Business"}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {payment.subscription_plans?.name || "—"} ·{" "}
                          {formatDate(payment.paid_at || payment.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={payment.payment_status} />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200/70 bg-slate-50/80 p-2 text-center">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Amount")}</p>
                        <p className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-700">
                          {formatCurrency(payment.amount)}
                        </p>
                      </div>
                      <div className="border-x border-slate-200/70">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Method")}</p>
                        <p className="mt-0.5 truncate text-xs font-semibold text-slate-800">
                          {paymentMethodLabel(payment.payment_method)}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Reference")}</p>
                        <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-slate-700">
                          {getPaymentReference(payment)}
                        </p>
                      </div>
                    </div>

                    {isPending && (
                      <button
                        type="button"
                        disabled={isVerifying}
                        onClick={() => handleQuickVerify(payment)}
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <FiCheck size={14} />
                        <span>
                          {isVerifying
                            ? amritStaticT("Verifying…")
                            : "Quick Verify & Mark Successful"}
                        </span>
                      </button>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPayment(payment)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <FiEye size={13} />{amritStaticT("View")}</button>

                      <button
                        type="button"
                        onClick={() => setEditingPayment(payment)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#090D16] py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                      >
                        <FiEdit3 size={13} className="text-emerald-400" />{amritStaticT("Edit")}</button>

                      <button
                        type="button"
                        onClick={() => setDeletingPayment(payment)}
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                      >
                        <FiTrash2 size={13} />{amritStaticT("Delete")}</button>
                    </div>
                  </article>
                );
              })
            )}
          </div>)}</ResponsiveOnly>

          {/* DESKTOP TABLE (lg+) */}
          <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">{amritStaticT("Business")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Plan")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Amount")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Date")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Method")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Reference")}</th>
                  <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                  <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paginatedTransactions.map((payment) => {
                  const isPending = payment.payment_status === "pending";
                  const isVerifying = quickVerifyingId === payment.id;

                  return (
                    <tr
                      key={payment.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {payment.businesses?.name || "Unknown Business"}
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                          {payment.subscription_plans?.name || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-extrabold tabular-nums text-emerald-700">
                        {formatCurrency(payment.amount)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(payment.paid_at || payment.created_at)}
                      </td>

                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {paymentMethodLabel(payment.payment_method)}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                        {getPaymentReference(payment)}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge status={payment.payment_status} />
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {isPending && (
                            <button
                              type="button"
                              disabled={isVerifying}
                              onClick={() => handleQuickVerify(payment)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <FiCheck size={12} />
                              {isVerifying ? "…" : amritStaticT("Verify")}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedPayment(payment)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                          >
                            <FiEye size={12} />{amritStaticT("View")}</button>

                          <button
                            type="button"
                            onClick={() => setEditingPayment(payment)}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#090D16] px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
                          >
                            <FiEdit3 size={12} className="text-emerald-400" />{amritStaticT("Edit")}</button>

                          <button
                            type="button"
                            onClick={() => setDeletingPayment(payment)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                          >
                            <FiTrash2 size={12} />{amritStaticT("Delete")}</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {paginatedTransactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-12 text-center text-xs text-slate-500"
                    >
                      No transactions match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>)}</ResponsiveOnly>

          {/* PAGINATION FOOTER */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:px-5">
            <p className="text-xs text-slate-500">{amritStaticT("Showing")}{" "}
              <strong className="font-bold text-slate-800">
                {filteredTransactions.length === 0
                  ? 0
                  : (page - 1) * pageSize + 1}
              </strong>
              –
              <strong className="font-bold text-slate-800">
                {Math.min(page * pageSize, filteredTransactions.length)}
              </strong>{" "}{amritStaticT("of") + " "}{filteredTransactions.length}{" " + amritStaticT("payments")}</p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >{amritStaticT("Previous")}</button>

              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages}
                className="rounded-xl bg-[#090D16] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-35"
              >{amritStaticT("Next")}</button>
            </div>
          </div>
        </section>
      )}

      {analytics?.recordLimitReached && (
        <p className="text-xs text-amber-700">
          Query reached the 10,000-record cap; narrow the date range to inspect
          older transactions.
        </p>
      )}

      {/* PAYMENT DETAILS MODAL WITH PRINTABLE PDF RECEIPT */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedPayment(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-detail-title"
            className="hq-sheet-up flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
          >
            <header className="shrink-0 bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Transaction Receipt
                  </p>
                  <h2
                    id="payment-detail-title"
                    className="mt-0.5 text-lg font-bold text-white sm:text-xl"
                  >{amritStaticT("Payment Details")}</h2>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">{amritStaticT("ID:") + " "}{selectedPayment.id}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => printPaymentReceipt(selectedPayment)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/35 transition hover:bg-emerald-500/30"
                  >
                    <FiPrinter size={14} />
                    <span>{amritStaticT("Print Receipt")}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPayment(null)}
                    aria-label={amritStaticT("Close payment details")}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 transition hover:bg-white/15 hover:text-white"
                  >
                    <FiX size={17} />
                  </button>
                </div>
              </div>
            </header>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              <div className="flex items-center justify-between rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 to-teal-50/50 p-4 sm:p-5">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-800/70">
                    Payment Amount
                  </p>
                  <p className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
                    {formatCurrency(selectedPayment.amount)}
                  </p>
                </div>
                <StatusBadge status={selectedPayment.payment_status} />
              </div>

              <div>
                <h3 className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Metadata & Audit Trail")}</h3>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <DetailItem
                    label="Business"
                    value={selectedPayment.businesses?.name}
                  />
                  <DetailItem
                    label="Plan"
                    value={selectedPayment.subscription_plans?.name}
                  />
                  <DetailItem
                    label="Payment Method"
                    value={paymentMethodLabel(selectedPayment.payment_method)}
                  />
                  <DetailItem
                    label="Payment Provider"
                    value={selectedPayment.payment_provider}
                  />
                  <DetailItem
                    label="Currency"
                    value={selectedPayment.currency || "INR"}
                  />
                  <DetailItem
                    label="Payment Date"
                    value={formatDateTime(
                      selectedPayment.paid_at || selectedPayment.created_at
                    )}
                  />
                  <DetailItem
                    label="Created At"
                    value={formatDateTime(selectedPayment.created_at)}
                  />
                  <DetailItem
                    label="Reference Number"
                    value={selectedPayment.reference_no}
                    highlight
                  />
                  <DetailItem
                    label="Provider Payment ID"
                    value={selectedPayment.provider_payment_id}
                  />
                  <DetailItem
                    label="Billing Cycle"
                    value={selectedPayment.billing_cycle}
                  />
                  <DetailItem
                    label="Business ID"
                    value={selectedPayment.business_id}
                  />
                  <DetailItem
                    label="Subscription ID"
                    value={selectedPayment.subscription_id}
                  />
                </div>
              </div>

              {selectedPayment.notes && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3.5">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Admin Notes")}</p>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 sm:text-sm">
                    {selectedPayment.notes}
                  </p>
                </div>
              )}
            </div>

            <footer className="flex shrink-0 flex-wrap gap-2.5 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setEditingPayment(selectedPayment);
                  setSelectedPayment(null);
                }}
                className="flex-1 rounded-xl bg-[#090D16] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:text-sm"
              >{amritStaticT("Edit Payment")}</button>

              <button
                type="button"
                onClick={() => {
                  setDeletingPayment(selectedPayment);
                  setSelectedPayment(null);
                }}
                className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white sm:text-sm"
              >{amritStaticT("Delete")}</button>

              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto sm:text-sm"
              >{amritStaticT("Close")}</button>
            </footer>
          </section>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingPayment && (
        <EditPaymentModal
          payment={editingPayment}
          onClose={() => setEditingPayment(null)}
          onSave={handleUpdatePayment}
          saving={savingPayment}
        />
      )}

      {/* DELETE MODAL */}
      {deletingPayment && (
        <DeletePaymentModal
          payment={deletingPayment}
          onClose={() => setDeletingPayment(null)}
          onConfirm={handleDeletePayment}
          deleting={deleting}
        />
      )}
    </section>
  );
}

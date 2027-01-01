import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Users,
  Clock3,
  CheckCircle2,
  XCircle,
  Building2,
  Mail,
  CalendarDays,
  Eye,
  Check,
  X,
  AlertCircle,
  ClipboardList,
  Loader2,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

import {
  getRegistrationRequests,
  approveBusinessRegistration,
  rejectBusinessRegistration,
} from "../services/adminService";

// ======================================
// HELPERS
// ======================================

const formatDate = (date) => {
  if (!date) return "Not available";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsedDate);
};

const formatDateTime = (date) => {
  if (!date) return "Not available";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsedDate);
};

const getInitials = (email = "") => {
  return (
    email
      .split("@")[0]
      .split(/[._\s-]/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "HQ"
  );
};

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

const statusConfig = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 ring-amber-200/80",
    dot: "bg-amber-500",
  },
  approved: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    dot: "bg-emerald-500",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-700 ring-rose-200/80",
    dot: "bg-rose-500",
  },
};

function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.pending;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

// ======================================
// STAT CARD (Matches screenshot: 1st card Obsidian hero, rest crisp white with emerald selection ring)
// ======================================

function StatCard({
  title,
  value,
  icon: Icon,
  tone = "emerald",
  description,
  heroDark = false,
  active = false,
  onClick,
  delay = 0,
}) {
  const animatedVal = useAnimatedNumber(value);

  const tones = {
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    amber: "bg-amber-50 text-amber-600 ring-amber-200/70",
    slate: "bg-slate-100 text-slate-600 ring-slate-200/80",
    rose: "bg-rose-50 text-rose-600 ring-rose-200/70",
  };

  if (heroDark) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{ animationDelay: `${delay}ms` }}
        aria-pressed={active}
        className={`hq-fade-up group relative overflow-hidden rounded-2xl border bg-[#090D16] p-4 text-left text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 sm:p-5 ${
          active
            ? "border-emerald-400 ring-2 ring-emerald-500/35"
            : "border-slate-800 hover:border-slate-700"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/20 blur-2xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-300">
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl">
              {animatedVal.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 truncate text-[11px] text-slate-400">
              {description}
            </p>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 transition-transform group-hover:scale-105">
            <Icon size={17} />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${delay}ms` }}
      aria-pressed={active}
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
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {animatedVal.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 truncate text-[11px] text-slate-400">
            {description}
          </p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform group-hover:scale-105 ${
            tones[tone] || tones.emerald
          }`}
        >
          <Icon size={17} />
        </span>
      </div>
    </button>
  );
}

// ======================================
// CONFIRMATION / REJECTION MODAL
// ======================================

function ActionModal({
  request,
  action,
  reason,
  setReason,
  onClose,
  onConfirm,
  processing,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!request || !action) return null;

  const isApprove = action === "approve";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="hq-sheet-up max-h-[92dvh] w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
                  isApprove
                    ? "bg-emerald-500/20 text-emerald-400 ring-emerald-500/35"
                    : "bg-rose-500/20 text-rose-400 ring-rose-500/35"
                }`}
              >
                {isApprove ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  HQ Verification
                </p>
                <h2 className="text-base font-bold text-white sm:text-lg">
                  {isApprove ? amritStaticT("Approve Registration?") : amritStaticT("Reject Registration?")}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              aria-label={amritStaticT("Close modal")}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/15 hover:text-white disabled:opacity-50"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="max-h-[72dvh] overflow-y-auto p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            {isApprove
              ? "Approving this application provisions a new business workspace and assigns the applicant as owner."
              : "Provide a clear reason so the applicant understands why their registration was declined."}
          </p>

          <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Business Application
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {request.business_name}
            </p>
            <p className="mt-0.5 break-all text-xs text-slate-500">
              {request.user_email}
            </p>
          </div>

          {!isApprove && (
            <div className="mt-4">
              <label
                htmlFor="rejection-reason"
                className="mb-1.5 block text-xs font-bold text-slate-700"
              >{amritStaticT("Rejection Reason") + " "}<span className="text-rose-500">*</span>
              </label>

              <textarea
                id="rejection-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why this registration is being rejected…"
                maxLength={500}
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />

              <div className="mt-1 text-right font-mono text-[11px] text-slate-400">
                {reason.length}/500
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={processing}
              onClick={onClose}
              className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
            >{amritStaticT("Cancel")}</button>

            <button
              type="button"
              disabled={processing || (!isApprove && !reason.trim())}
              onClick={onConfirm}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm ${
                isApprove
                  ? "bg-[#090D16] text-white hover:bg-slate-800"
                  : "bg-rose-600 text-white hover:bg-rose-700"
              }`}
            >
              {processing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Check size={16} />
              )}

              {processing
                ? amritStaticT("Processing…")
                : isApprove
                ? amritStaticT("Confirm Approval")
                : amritStaticT("Confirm Rejection")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======================================
// REQUEST DETAILS MODAL
// ======================================

function RequestDetailsModal({ request, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="hq-sheet-up max-h-[92dvh] w-full max-w-lg overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="bg-[#090D16] px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Registration Dossier
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-white sm:text-xl">{amritStaticT("Application Overview")}</h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={amritStaticT("Close details")}
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 transition hover:bg-white/15 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="max-h-[75dvh] overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 sm:p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#090D16] font-mono text-base font-extrabold text-emerald-400">
              {getInitials(request.user_email)}
            </div>

            <div className="min-w-0">
              <p className="break-all text-sm font-bold text-slate-900">
                {request.user_email}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Applicant Account</p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <DetailRow
              icon={Building2}
              label="Business Name"
              value={request.business_name}
            />

            <DetailRow
              icon={Mail}
              label="Registered Email"
              value={request.user_email}
            />

            <DetailRow
              icon={CalendarDays}
              label="Application Submitted"
              value={formatDateTime(request.created_at)}
            />

            <DetailRow
              icon={ShieldCheck}
              label="Request ID"
              value={request.request_id}
              mono
              breakAll
            />

            <DetailRow
              icon={ClipboardList}
              label="Status"
              value={<StatusBadge status={request.request_status} />}
            />

            {request.reviewed_at && (
              <DetailRow
                icon={Clock3}
                label="Reviewed At"
                value={formatDateTime(request.reviewed_at)}
              />
            )}

            {request.business_id && (
              <DetailRow
                icon={Building2}
                label="Created Business ID"
                value={request.business_id}
                mono
                breakAll
              />
            )}

            {request.rejection_reason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-700">{amritStaticT("Rejection Reason")}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-rose-800 sm:text-sm">
                  {request.rejection_reason}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-5 min-h-10 w-full rounded-xl bg-[#090D16] py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 sm:text-sm"
          >{amritStaticT("Close Details")}</button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, breakAll, mono = false }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 sm:p-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#090D16] text-emerald-400">
        <Icon size={15} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <div
          className={`mt-0.5 text-xs font-semibold text-slate-900 sm:text-sm ${
            breakAll ? "break-all" : "break-words"
          } ${mono ? "font-mono text-xs text-slate-700" : ""}`}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

// ======================================
// MAIN PAGE
// ======================================

export default function RegistrationRequestsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailsRequest, setDetailsRequest] = useState(null);

  const [action, setAction] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processing, setProcessing] = useState(false);

  // SEO Protection: Prevent search engine indexing of internal admin routes
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Registration Requests | JalVyapar HQ";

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

  // Load registration requests (supports silent background auto-sync)
  const loadRequests = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setSyncing(true);
      } else {
        setLoading(true);
        setError("");
      }

      const data = await getRegistrationRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Registration requests error:", err);
      if (!silent) {
        setError(err?.message || "Unable to load registration requests.");
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  // Initial load + 60s silent background auto-sync (replaces top refresh button)
  useEffect(() => {
    loadRequests();
    const interval = setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        !selectedRequest &&
        !detailsRequest
      ) {
        loadRequests({ silent: true });
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [loadRequests, selectedRequest, detailsRequest]);

  // Escape key & background scroll lock for active modals
  useEffect(() => {
    if (!selectedRequest && !detailsRequest) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        if (selectedRequest && !processing) closeActionModal();
        else if (detailsRequest) setDetailsRequest(null);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedRequest, detailsRequest, processing]);

  const stats = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((r) => r.request_status === "pending").length,
      approved: requests.filter((r) => r.request_status === "approved").length,
      rejected: requests.filter((r) => r.request_status === "rejected").length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const term = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesStatus =
        activeFilter === "all" || request.request_status === activeFilter;

      const matchesSearch =
        !term ||
        request.business_name?.toLowerCase().includes(term) ||
        request.user_email?.toLowerCase().includes(term) ||
        request.request_id?.toLowerCase().includes(term);

      return matchesStatus && matchesSearch;
    });
  }, [requests, activeFilter, search]);

  function openActionModal(request, selectedAction) {
    setSelectedRequest(request);
    setAction(selectedAction);
    setRejectionReason("");
    setError("");
    setSuccess("");
  }

  function closeActionModal() {
    if (processing) return;
    setSelectedRequest(null);
    setAction(null);
    setRejectionReason("");
  }

  async function handleConfirmAction() {
    if (!selectedRequest || processing) return;

    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      if (action === "approve") {
        await approveBusinessRegistration(selectedRequest.request_id);
        setSuccess(`${selectedRequest.business_name} has been approved.`);
      } else {
        await rejectBusinessRegistration(
          selectedRequest.request_id,
          rejectionReason
        );
        setSuccess(`${selectedRequest.business_name} has been rejected.`);
      }

      setSelectedRequest(null);
      setAction(null);
      setRejectionReason("");

      await loadRequests({ silent: true });
    } catch (err) {
      console.error("Registration action failed:", err);
      setError(err?.message || "Unable to process registration request.");
    } finally {
      setProcessing(false);
    }
  }

  const hasActiveFilter = search.trim() !== "" || activeFilter !== "all";

  return (
    <section
      aria-label={amritStaticT("Business registration requests")}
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
        .hq-fade-up {
          animation: hqFadeUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .hq-sheet-up {
          animation: hqSheetUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* FEEDBACK BANNERS */}
      {success && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 sm:text-sm"
        >
          <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
          <span className="flex-1">{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={amritStaticT("Dismiss message")}
            className="rounded-lg p-1 text-emerald-700/70 hover:bg-emerald-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="hq-fade-up flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:text-sm"
        >
          <AlertCircle size={17} className="shrink-0 text-rose-600" />
          <span className="flex-1 break-words">{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label={amritStaticT("Dismiss error")}
            className="rounded-lg p-1 text-rose-700/70 hover:bg-rose-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* KPI ROW (1st card Obsidian hero, next 3 crisp white with emerald ring when active) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          title={amritStaticT("Loaded Applications")}
          value={stats.total}
          icon={Users}
          description={amritStaticT("All registration requests")}
          heroDark
          active={activeFilter === "all"}
          onClick={() => setActiveFilter("all")}
          delay={0}
        />

        <StatCard
          title={amritStaticT("Pending Review")}
          value={stats.pending}
          icon={Clock3}
          tone="amber"
          description={amritStaticT("Awaiting HQ approval")}
          active={activeFilter === "pending"}
          onClick={() =>
            setActiveFilter((prev) => (prev === "pending" ? "all" : "pending"))
          }
          delay={45}
        />

        <StatCard
          title={amritStaticT("Approved")}
          value={stats.approved}
          icon={CheckCircle2}
          tone="emerald"
          description={amritStaticT("Active business workspaces")}
          active={activeFilter === "approved"}
          onClick={() =>
            setActiveFilter((prev) =>
              prev === "approved" ? "all" : "approved"
            )
          }
          delay={90}
        />

        <StatCard
          title={amritStaticT("Rejected")}
          value={stats.rejected}
          icon={XCircle}
          tone="rose"
          description={amritStaticT("Declined by HQ admin")}
          active={activeFilter === "rejected"}
          onClick={() =>
            setActiveFilter((prev) =>
              prev === "rejected" ? "all" : "rejected"
            )
          }
          delay={135}
        />
      </div>

      {/* SEARCH & STATUS DROPDOWN BAR (Matches screenshot layout) */}
      <div
        style={{ animationDelay: "160ms" }}
        className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={amritStaticT("Search business name, applicant email, or request ID...")}
              aria-label={amritStaticT("Search registration requests")}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={activeFilter}
              onChange={(event) => setActiveFilter(event.target.value)}
              aria-label={amritStaticT("Filter by request status")}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            >
              <option value="all">All Application Statuses</option>
              <option value="pending">Pending Review Only</option>
              <option value="approved">Approved Only</option>
              <option value="rejected">Rejected Only</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <p>{amritStaticT("Showing")}{" "}
            <strong className="font-bold text-slate-900">
              {filteredRequests.length}
            </strong>{" "}
            matching application(s)
          </p>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveFilter("all");
              }}
              className="font-bold text-emerald-700 transition hover:text-emerald-800"
            >{amritStaticT("Reset filters")}</button>
          )}
        </div>
      </div>

      {/* DIRECTORY CARD (Matches screenshot: • REGISTRATION DIRECTORY [count] + Auto-sync on right) */}
      <section
        style={{ animationDelay: "200ms" }}
        className="hq-fade-up overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Registration Directory")}</h2>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
              {filteredRequests.length}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <RefreshCw
              size={12}
              className={syncing ? "animate-spin text-emerald-600" : ""}
            />
            <span>{syncing ? "Syncing…" : "Auto-sync"}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center p-6">
            <Loader2 size={26} className="animate-spin text-emerald-600" />
            <p className="mt-3 text-xs font-medium text-slate-500">{amritStaticT("Loading registration requests…")}</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
              <ClipboardList size={22} />
            </div>
            <h3 className="mt-3.5 text-sm font-bold text-slate-900">{amritStaticT("No matching applications")}</h3>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Try adjusting your search query or status filter.
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("all");
                }}
                className="mt-3.5 rounded-xl bg-[#090D16] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >{amritStaticT("Reset filters")}</button>
            )}
          </div>
        ) : (
          <>
            {/* MOBILE COMPACT CARDS (< lg) */}
            <ResponsiveOnly at="lg" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 lg:hidden">
              {filteredRequests.map((request) => {
                const isPending = request.request_status === "pending";
                const isBusy =
                  processing &&
                  selectedRequest?.request_id === request.request_id;

                return (
                  <article key={request.request_id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-bold text-emerald-400">
                          {getInitials(request.user_email)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900">
                            {request.business_name}
                          </h3>
                          <p className="truncate text-xs text-slate-500">
                            {request.user_email}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={request.request_status} />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{amritStaticT("Submitted") + " "}{formatDate(request.created_at)}</span>
                      <button
                        type="button"
                        onClick={() => setDetailsRequest(request)}
                        className="inline-flex items-center gap-1 font-bold text-slate-700 hover:text-emerald-700"
                      >
                        <Eye size={13} />{amritStaticT("Details")}</button>
                    </div>

                    {isPending && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openActionModal(request, "reject")}
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                        >
                          <X size={14} />{amritStaticT("Reject")}</button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openActionModal(request, "approve")}
                          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-[#090D16] px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                        >
                          <Check size={14} className="text-emerald-400" />{amritStaticT("Approve")}</button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP TABLE (Matches screenshot columns & dark pill action buttons) */}
            <ResponsiveOnly at="lg" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">{amritStaticT("Business")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Applicant")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Status")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Submitted")}</th>
                    <th className="px-5 py-3.5 text-right">{amritStaticT("Action")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((request) => {
                    const isPending = request.request_status === "pending";
                    const isBusy =
                      processing &&
                      selectedRequest?.request_id === request.request_id;

                    return (
                      <tr
                        key={request.request_id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] font-mono text-xs font-bold text-emerald-400">
                              {getInitials(request.business_name)}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[230px] truncate font-bold text-slate-900">
                                {request.business_name}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400">
                                {request.request_id?.slice(0, 8)}…
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                            <Mail size={13} className="text-slate-400" />
                            {request.user_email}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <StatusBadge status={request.request_status} />
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatDate(request.created_at)}
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailsRequest(request)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                              <Eye size={13} />{amritStaticT("Details")}</button>

                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    openActionModal(request, "reject")
                                  }
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                                >
                                  <X size={13} />{amritStaticT("Reject")}</button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    openActionModal(request, "approve")
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-slate-800 disabled:opacity-50"
                                >
                                  <ShieldCheck
                                    size={13}
                                    className="text-emerald-400"
                                  />{amritStaticT("Approve")}</button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>

            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400 sm:px-5">{amritStaticT("Showing")}{" "}
              <strong className="font-semibold text-slate-700">
                {filteredRequests.length}
              </strong>{" "}{amritStaticT("of") + " "}{requests.length} registration requests
            </div>
          </>
        )}
      </section>

      {/* MODALS */}
      <ActionModal
        request={selectedRequest}
        action={action}
        reason={rejectionReason}
        setReason={setRejectionReason}
        onClose={closeActionModal}
        onConfirm={handleConfirmAction}
        processing={processing}
      />

      <RequestDetailsModal
        request={detailsRequest}
        onClose={() => setDetailsRequest(null)}
      />
    </section>
  );
}

import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import {
  suspendBusiness,
  reactivateBusiness,
} from "../services/businessStatusService";

const QUICK_REASONS = [
  "Overdue subscription payment",
  "Policy or terms violation",
  "Suspicious account activity",
  "Requested by business owner",
];

export default function BusinessStatusModal({
  business,
  accessStatus,
  onClose,
  onSuccess,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [visible, setVisible] = useState(false);

  const suspended = accessStatus?.is_suspended === true;

  useEffect(() => {
    setReason(accessStatus?.suspension_reason || "");
    setConfirmation(false);
    setError("");
  }, [accessStatus, business?.id]);

  // Smooth mount animation + Escape key & scroll lock
  useEffect(() => {
    if (!business) return undefined;

    const frame = requestAnimationFrame(() => setVisible(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !loading) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [business, loading]);

  if (!business) return null;

  function handleClose() {
    if (loading) return;
    setVisible(false);
    setTimeout(() => onClose?.(), 180);
  }

  async function handleAction() {
    setLoading(true);
    setError("");

    try {
      let updatedStatus;

      if (suspended) {
        updatedStatus = await reactivateBusiness(business.id);
      } else {
        if (reason.trim().length < 5) {
          setError("Please provide a reason of at least 5 characters.");
          setLoading(false);
          return;
        }

        updatedStatus = await suspendBusiness(business.id, reason.trim());
      }

      await onSuccess?.(updatedStatus);
      setVisible(false);
      setTimeout(() => onClose?.(), 180);
    } catch (err) {
      setError(err.message || "Unable to update business access.");
    } finally {
      setLoading(false);
    }
  }

  const trimmedLength = reason.trim().length;
  const isReasonValid = suspended || trimmedLength >= 5;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-[#161822]/60 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="business-status-title"
        className={`w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0 sm:translate-y-3"
        }`}
      >
        {/* MOBILE DRAG HANDLE */}
        <div className="flex justify-center bg-[#161822] pt-2 sm:hidden">
          <span className="h-1 w-9 rounded-full bg-white/20" />
        </div>

        {/* DARK SLATE (#161822) COMPACT HEADER */}
        <div className="flex items-start justify-between gap-3 bg-[#161822] px-4 py-3.5 text-white sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                suspended
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
              }`}
            >
              {suspended ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
            </div>

            <div className="min-w-0">
              <h2
                id="business-status-title"
                className="truncate text-base font-bold tracking-tight text-white"
              >
                {suspended ? amritStaticT("Reactivate Business") : amritStaticT("Suspend Business")}
              </h2>
              <p className="truncate text-xs text-slate-400">
                {business.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label={amritStaticT("Close modal")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY CONTENT */}
        <div className="max-h-[75vh] space-y-3.5 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
          {suspended ? (
            <div className="space-y-3">
              {/* SUSPENSION SUMMARY CARD */}
              <div className="rounded-xl border border-rose-200/80 bg-white p-3.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Currently Suspended
                  </span>

                  {accessStatus?.suspended_at && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock size={11} />
                      {new Date(accessStatus.suspended_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 rounded-lg bg-[#faf8f5] p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Recorded Reason
                  </p>
                  <p className="mt-1 break-words text-xs font-medium leading-relaxed text-slate-800 sm:text-[13px]">
                    {accessStatus?.suspension_reason || "Not provided"}
                  </p>
                </div>
              </div>

              {/* REACTIVATION INFO */}
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3">
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />
                <p className="text-[11px] leading-relaxed text-emerald-900 sm:text-xs">
                  Reactivating lifts the access restriction immediately while
                  keeping the business&apos;s original account status intact.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* WARNING BANNER */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/80 p-3">
                <AlertTriangle
                  size={16}
                  className="mt-0.5 shrink-0 text-amber-600"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-900">
                    Restricts protected business operations
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800">
                    Users under this business will be blocked from protected
                    actions until reactivated.
                  </p>
                </div>
              </div>

              {/* QUICK REASON CHIPS */}
              {!confirmation && (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
                    Quick reasons
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_REASONS.map((preset) => {
                      const selected = reason === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setReason(preset);
                            setError("");
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                            selected
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                              : "border-slate-200/90 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* REASON TEXTAREA */}
              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{amritStaticT("Suspension Reason") + " "}<span className="text-rose-500">*</span>
                  </span>
                  <span
                    className={`font-mono text-[11px] ${
                      trimmedLength > 0 && trimmedLength < 5
                        ? "font-semibold text-amber-600"
                        : "text-slate-400"
                    }`}
                  >
                    {reason.length}/1000
                  </span>
                </div>

                <textarea
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    if (error) setError("");
                  }}
                  disabled={confirmation || loading}
                  rows={3}
                  minLength={5}
                  maxLength={1000}
                  placeholder="Enter the reason for suspending this business (min. 5 characters)..."
                  className="mt-1.5 w-full resize-none rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-xs text-slate-900 shadow-2xs outline-none transition placeholder:text-slate-400 focus:border-indigo-600 focus:ring-3 focus:ring-indigo-600/15 disabled:bg-slate-100/80 disabled:text-slate-600 sm:text-sm"
                />
              </label>
            </div>
          )}

          {/* ERROR ALERT */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 2: ANIMATED CONFIRMATION DRAWER */}
          {confirmation ? (
            <div className="rounded-xl border border-indigo-200/90 bg-white p-3.5 shadow-xs transition-all duration-200">
              <p className="text-xs font-bold text-slate-900 sm:text-sm">
                {suspended
                  ? "Confirm business reactivation?"
                  : "Confirm business suspension?"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                This action takes effect immediately and will be logged.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmation(false)}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#faf8f5] px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] disabled:opacity-50"
                >
                  <ArrowLeft size={14} />
                  <span>Go Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleAction}
                  disabled={loading}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-50 ${
                    suspended
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-[#161822] hover:bg-slate-800"
                  }`}
                >
                  {loading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{amritStaticT("Processing...")}</span>
                    </>
                  ) : suspended ? (
                    amritStaticT("Confirm Reactivate")
                  ) : (
                    amritStaticT("Confirm Suspend")
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* STEP 1: PRIMARY ACTIONS */
            <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={handleClose}
                disabled={loading}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
              >{amritStaticT("Cancel")}</button>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  if (!isReasonValid) {
                    setError(
                      "Please provide a reason of at least 5 characters."
                    );
                    return;
                  }
                  setConfirmation(true);
                }}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition active:scale-[0.98] ${
                  suspended
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {suspended ? amritStaticT("Reactivate Business") : amritStaticT("Suspend Business")}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

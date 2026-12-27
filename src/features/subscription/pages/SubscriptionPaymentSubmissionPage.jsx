import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  UploadCloud,
  Image as ImageIcon,
  X,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Copy,
  Check,
  FileCheck2,
} from "lucide-react";

import { attachPaymentProof } from "../services/subscriptionService";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function SubscriptionPaymentSubmissionPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const paymentId = params.get("paymentId");

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Create and clean up screenshot preview URL
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const validateAndSetFile = (selectedFile) => {
    setError("");

    if (!selectedFile) return;

    if (
      !selectedFile.type.startsWith("image/") ||
      !ALLOWED_TYPES.includes(selectedFile.type)
    ) {
      setError("Allowed formats: JPG, PNG, and WEBP only.");
      return;
    }

    if (selectedFile.size > MAX_SIZE_BYTES) {
      setError("Screenshot must be 5 MB or smaller.");
      return;
    }

    setFile(selectedFile);
  };

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    validateAndSetFile(selectedFile);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    validateAndSetFile(droppedFile);
  };

  const handleCopyId = async () => {
    if (!paymentId) return;
    try {
      await navigator.clipboard.writeText(paymentId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors on unsupported contexts
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    if (!paymentId) {
      setError("Payment ID is missing. Please return to checkout.");
      return;
    }

    if (!file) {
      setError("Please upload your payment screenshot.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await attachPaymentProof(paymentId, file);

      navigate(
        `/subscription/payment-status?paymentId=${encodeURIComponent(
          paymentId
        )}`,
        { replace: true }
      );
    } catch (err) {
      setError(err?.message || "Unable to upload payment proof.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-3xl space-y-3.5 px-3 pb-16 pt-3.5 sm:space-y-4 sm:px-6 sm:pt-5">
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/subscription")}
              aria-label={amritStaticT("Back to subscription")}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50/50"
            >
              <ArrowLeft size={14} />
              <span>Plans</span>
            </button>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">{amritStaticT("Submit Payment Proof")}</h1>
              <p className="text-[11px] text-slate-500">
                Upload your UPI or bank transfer screenshot
              </p>
            </div>
          </div>

          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
            Verification
          </span>
        </header>

        {/* Dark Slate (#161822) Payment Reference Strip */}
        <section className="rounded-2xl bg-[#161822] p-4 text-white shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 size={18} />
              </span>

              <div>
                <p className="text-xs font-bold text-white sm:text-sm">
                  Payment Request Created
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Attach a clear payment receipt to send for admin approval.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Payment Reference ID
              </p>
              <p className="mt-0.5 truncate font-mono text-xs font-bold text-amber-400">
                {paymentId || "Missing payment ID"}
              </p>
            </div>

            {paymentId && (
              <button
                type="button"
                onClick={handleCopyId}
                aria-label={amritStaticT("Copy payment ID")}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/20"
              >
                {copied ? (
                  <>
                    <Check size={12} className="text-emerald-400" />
                    <span>{amritStaticT("Copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>{amritStaticT("Copy")}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </section>

        {/* Upload Form Card */}
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:p-5"
        >
          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Dropzone OR Preview */}
          {!preview ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Payment Screenshot <span className="text-rose-500">*</span>
                </span>
                <span className="text-[11px] text-slate-400">
                  JPG, PNG, WEBP · Max 5 MB
                </span>
              </div>

              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                  dragging
                    ? "border-indigo-500 bg-indigo-50/60"
                    : "border-slate-200 bg-[#faf8f5]/75 hover:border-indigo-400 hover:bg-[#faf8f5]"
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <UploadCloud size={21} />
                </span>

                <p className="mt-2.5 text-xs font-bold text-slate-900 sm:text-sm">
                  Tap to upload payment screenshot
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  or drag and drop your receipt image here
                </p>

                <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-2xs">
                  <ImageIcon size={13} />
                  <span>Choose Image</span>
                </span>
              </div>
            </div>
          ) : (
            /* Screenshot Preview Card */
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#faf8f5]/75 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <FileCheck2 size={15} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {file?.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to
                      submit
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-7 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >{amritStaticT("Replace")}</button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setFile(null)}
                    aria-label={amritStaticT("Remove screenshot")}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200/80 bg-rose-50 text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white p-2">
                <img
                  src={preview}
                  alt={amritStaticT("Selected payment proof")}
                  className="mx-auto max-h-72 w-full rounded-lg object-contain"
                />
              </div>
            </div>
          )}

          {/* Compact Checklist Notice */}
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/75 p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <ShieldCheck size={14} className="shrink-0 text-amber-600" />
              <span>Checklist before submitting</span>
            </div>

            <ul className="mt-1.5 grid grid-cols-1 gap-1 text-[11px] text-amber-900/90 sm:grid-cols-2">
              <li>• Transaction status is Successful</li>
              <li>• Amount & UTR/Ref ID are clearly visible</li>
              <li>• Original unedited screenshot only</li>
              <li>• File size is under 5 MB</li>
            </ul>
          </div>

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2.5 text-xs font-medium text-rose-800"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertCircle size={15} className="shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label={amritStaticT("Dismiss error")}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={saving || !file || !paymentId}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Uploading payment proof...</span>
              </>
            ) : (
              <>
                <UploadCloud size={16} />
                <span>Upload Proof & Submit for Review</span>
              </>
            )}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-400">
            Your subscription activates automatically once an administrator
            verifies your payment receipt.
          </p>
        </form>
      </div>
    </main>
  );
}

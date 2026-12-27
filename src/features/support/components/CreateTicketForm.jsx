import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState, useCallback } from "react";
import {
  X,
  Send,
  Loader2,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

import {
  SUPPORT_CATEGORIES,
  SUPPORT_PRIORITIES,
  validateTicketForm,
} from "../utils/supportHelpers";

const INITIAL_FORM = {
  subject: "",
  category: "general",
  priority: "medium",
  description: "",
};

const inputClass =
  "h-10 w-full min-w-0 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const labelClass =
  "mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500";

export default function CreateTicketForm({
  open,
  onClose,
  onSubmit,
  submitting = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const handleClose = useCallback(() => {
    if (submitting) return;
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError("");
    onClose?.();
  }, [submitting, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleClose]);

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: "" }));
    setSubmitError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const validation = validateTicketForm(form);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setSubmitError("");
      await onSubmit?.({
        subject: form.subject.trim(),
        category: form.category,
        priority: form.priority,
        description: form.description.trim(),
      });

      setForm(INITIAL_FORM);
      setErrors({});
      onClose?.();
    } catch (error) {
      setSubmitError(
        error?.message || "Unable to submit your support ticket."
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center bg-[#161822] pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Compact Dark Slate Header */}
        <header className="flex items-center justify-between gap-3 bg-[#161822] px-4 py-3 text-white sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-300">
              <MessageSquare size={17} />
            </span>

            <div className="min-w-0">
              <h2
                id="create-ticket-title"
                className="truncate text-sm font-bold tracking-tight text-white sm:text-base"
              >{amritStaticT("Raise a Support Ticket")}</h2>
              <p className="truncate text-[11px] text-slate-400">
                Describe your issue for quick assistance
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label={amritStaticT("Close popup")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-slate-300 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </header>

        {/* Scrollable Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4">
            {/* Submit Error */}
            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0 text-rose-600" />
                <div className="min-w-0">
                  <p className="font-semibold">Unable to submit ticket</p>
                  <p className="mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            {/* Main Form Card */}
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:p-4">
              {/* Subject */}
              <div>
                <label htmlFor="support-subject" className={labelClass}>
                  <span>
                    Subject <span className="text-rose-500">*</span>
                  </span>
                  <span className="font-normal lowercase text-slate-400">
                    {form.subject.length}/150
                  </span>
                </label>

                <input
                  id="support-subject"
                  type="text"
                  maxLength={150}
                  value={form.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  placeholder={amritStaticT("e.g. Payment mismatch, Wallet credit delay...")}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.subject)}
                  className={`${inputClass} ${
                    errors.subject
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                      : ""
                  }`}
                />

                {errors.subject && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {errors.subject}
                  </p>
                )}
              </div>

              {/* Category */}
              <div>
                <label htmlFor="support-category" className={labelClass}>
                  <span>{amritStaticT("Category") + " "}<span className="text-rose-500">*</span>
                  </span>
                </label>

                <select
                  id="support-category"
                  value={form.category}
                  onChange={(e) => updateField("category", e.target.value)}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.category)}
                  className={`${inputClass} ${
                    errors.category ? "border-rose-400" : ""
                  }`}
                >
                  {SUPPORT_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {errors.category}
                  </p>
                )}
              </div>

              {/* Priority Pill Selector */}
              <div>
                <span className={labelClass}>
                  <span>{amritStaticT("Priority") + " "}<span className="text-rose-500">*</span>
                  </span>
                </span>

                <div className="flex flex-wrap gap-1.5">
                  {SUPPORT_PRIORITIES.map((priority) => {
                    const active = form.priority === priority.value;
                    return (
                      <button
                        key={priority.value}
                        type="button"
                        aria-pressed={active}
                        disabled={submitting}
                        onClick={() => updateField("priority", priority.value)}
                        className={`h-8 flex-1 rounded-xl border px-3 text-xs font-semibold transition disabled:opacity-50 ${
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                            : "border-slate-200/90 bg-[#faf8f5]/70 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {priority.label}
                      </button>
                    );
                  })}
                </div>

                {errors.priority && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {errors.priority}
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="support-description" className={labelClass}>
                  <span>
                    Issue Details <span className="text-rose-500">*</span>
                  </span>
                  <span
                    className={`font-normal lowercase ${
                      form.description.length >= 4500
                        ? "text-amber-600"
                        : "text-slate-400"
                    }`}
                  >
                    {form.description.length}/5000
                  </span>
                </label>

                <textarea
                  id="support-description"
                  rows={4}
                  maxLength={5000}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Explain what happened and any helpful details..."
                  disabled={submitting}
                  aria-invalid={Boolean(errors.description)}
                  className={`w-full resize-y rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 p-3 text-xs leading-5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 disabled:opacity-60 sm:text-sm ${
                    errors.description
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                      : ""
                  }`}
                />

                {errors.description && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {errors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Compact Security Note */}
            <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-800">
              <ShieldCheck size={14} className="shrink-0 text-amber-600" />
              <p>Never share passwords, PINs, or OTPs in your ticket.</p>
            </div>
          </div>

          {/* Sticky Footer Actions */}
          <footer className="flex items-center justify-end gap-2 border-t border-slate-200/80 bg-white px-4 py-3 sm:px-5">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200/90 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:flex-initial"
            >{amritStaticT("Cancel")}</button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Submit Ticket</span>
                </>
              )}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

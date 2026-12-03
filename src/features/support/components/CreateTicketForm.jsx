import { useState } from "react";
import {
  X,
  Send,
  Loader2,
  AlertCircle,
  MessageSquare,
  Sparkles,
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

export default function CreateTicketForm({
  open,
  onClose,
  onSubmit,
  submitting = false,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  if (!open) return null;

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));

    setSubmitError("");
  };

  const handleClose = () => {
    if (submitting) return;

    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError("");
    onClose?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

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

  const inputClass =
    "w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="my-auto flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl shadow-slate-950/20 sm:max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-5 py-5 text-white sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white shadow-inner">
                <MessageSquare size={22} />
              </div>

              <div className="min-w-0">
                <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
                  <Sparkles size={11} />
                  Support Center
                </div>

                <h2
                  id="create-ticket-title"
                  className="text-lg font-bold tracking-tight sm:text-xl"
                >
                  Raise a Support Ticket
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-300 sm:text-sm">
                  Share your concern and our team will assist you.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              aria-label="Close form"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-slate-300">
            <ShieldCheck size={15} className="text-emerald-400" />
            Your request will be handled by our support team.
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">

            {submitError && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
                  <AlertCircle size={18} />
                </div>
                <div className="min-w-0 pt-0.5">
                  <p className="font-semibold">Unable to submit ticket</p>
                  <p className="mt-1 leading-5">{submitError}</p>
                </div>
              </div>
            )}

            {/* Subject */}
            <div>
              <label htmlFor="support-subject" className={labelClass}>
                Ticket Subject <span className="text-red-500">*</span>
              </label>

              <input
                id="support-subject"
                type="text"
                maxLength={150}
                value={form.subject}
                onChange={(event) =>
                  updateField("subject", event.target.value)
                }
                placeholder="e.g. Payment issue, Account problem..."
                disabled={submitting}
                aria-invalid={Boolean(errors.subject)}
                className={`${inputClass} ${
                  errors.subject ? "border-red-400 focus:border-red-500 focus:ring-red-100" : ""
                }`}
              />

              {errors.subject && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.subject}
                </p>
              )}
            </div>

            {/* Category and Priority */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="support-category" className={labelClass}>
                  Category <span className="text-red-500">*</span>
                </label>

                <select
                  id="support-category"
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                  disabled={submitting}
                  aria-invalid={Boolean(errors.category)}
                  className={`${inputClass} ${
                    errors.category ? "border-red-400" : ""
                  }`}
                >
                  {SUPPORT_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.category}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="support-priority" className={labelClass}>
                  Priority <span className="text-red-500">*</span>
                </label>

                <select
                  id="support-priority"
                  value={form.priority}
                  onChange={(event) =>
                    updateField("priority", event.target.value)
                  }
                  disabled={submitting}
                  aria-invalid={Boolean(errors.priority)}
                  className={`${inputClass} ${
                    errors.priority ? "border-red-400" : ""
                  }`}
                >
                  {SUPPORT_PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>

                {errors.priority && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    {errors.priority}
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="support-description"
                  className="text-sm font-semibold text-slate-700"
                >
                  Describe Your Issue{" "}
                  <span className="text-red-500">*</span>
                </label>

                <span
                  className={`text-xs font-medium ${
                    form.description.length >= 4500
                      ? "text-amber-600"
                      : "text-slate-400"
                  }`}
                >
                  {form.description.length}/5000
                </span>
              </div>

              <textarea
                id="support-description"
                rows={6}
                maxLength={5000}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Explain what happened, what you expected, and any steps you have already tried..."
                disabled={submitting}
                aria-invalid={Boolean(errors.description)}
                className={`${inputClass} min-h-36 resize-y leading-6 ${
                  errors.description
                    ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                    : ""
                }`}
              />

              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.description}
                </p>
              )}

              <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
                <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                <p>
                  For your security, never share passwords, OTPs or other
                  confidential information.
                </p>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Submit Ticket
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
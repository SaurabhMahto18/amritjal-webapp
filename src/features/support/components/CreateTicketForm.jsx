
import { useState } from "react";
import {
  X,
  Send,
  Loader2,
  AlertCircle,
  MessageSquare,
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
    "w-full border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 disabled:bg-slate-50";

  const labelClass =
    "mb-1.5 block text-sm font-semibold text-slate-700";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
        className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl sm:max-h-[90vh]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center bg-cyan-50 text-cyan-700">
              <MessageSquare size={20} />
            </div>

            <div>
              <h2
                id="create-ticket-title"
                className="text-lg font-bold text-slate-900"
              >
                Raise a Support Ticket
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Tell us about the issue. Our team will get back to you.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close form"
            className="p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="space-y-5 px-5 py-5 sm:px-6">
            {submitError && (
              <div className="flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label htmlFor="support-subject" className={labelClass}>
                Subject <span className="text-red-500">*</span>
              </label>

              <input
                id="support-subject"
                type="text"
                maxLength={150}
                value={form.subject}
                onChange={(event) =>
                  updateField("subject", event.target.value)
                }
                placeholder="Briefly describe your issue"
                disabled={submitting}
                className={inputClass}
              />

              {errors.subject && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.subject}
                </p>
              )}
            </div>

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
                  className={inputClass}
                >
                  {SUPPORT_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <p className="mt-1 text-xs text-red-600">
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
                  className={inputClass}
                >
                  {SUPPORT_PRIORITIES.map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </select>

                {errors.priority && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.priority}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="support-description"
                  className="text-sm font-semibold text-slate-700"
                >
                  Describe your issue{" "}
                  <span className="text-red-500">*</span>
                </label>

                <span className="text-xs text-slate-400">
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
                className={`${inputClass} min-h-36 resize-y leading-6`}
              />

              {errors.description && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.description}
                </p>
              )}

              <p className="mt-1.5 text-xs text-slate-400">
                Please avoid sharing passwords, OTPs or other confidential
                information.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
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

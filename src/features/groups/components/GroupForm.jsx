import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Save, X, Users, AlertCircle, LoaderCircle, Sparkles } from "lucide-react";

const ROUTE_SUGGESTIONS = [
  "Morning Route",
  "Evening Route",
  "Main Market",
  "Station Road",
];

export default function GroupForm({
  initialData = null,
  onSubmit,
  onCancel,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [name, setName] = useState(initialData?.name || "");
  const [error, setError] = useState("");

  useEffect(() => {
    setName(initialData?.name || "");
    setError("");
  }, [initialData]);

  async function handleSubmit(event) {
    event.preventDefault();

    const cleanName = name.trim();

    if (!cleanName) {
      setError("Please enter a group name.");
      return;
    }

    if (cleanName.length > 100) {
      setError("Group name cannot exceed 100 characters.");
      return;
    }

    setError("");

    const success = await onSubmit({ name: cleanName });

    if (success) {
      setName("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 font-sans text-[#20223A]">
      {/* Info Banner */}
      <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/80 to-white p-3.5 sm:p-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-indigo-200/70 bg-white text-indigo-700 shadow-2xs">
          <Users size={21} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              <Sparkles size={10} aria-hidden="true" />
              Route & Cohort
            </span>
          </div>
          <h3 className="mt-0.5 text-sm sm:text-base font-extrabold text-[#20223A]">
            {initialData ? amritStaticT("Edit Group Details") : amritStaticT("Create New Group")}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Organize customers by village, area, or daily delivery route.
          </p>
        </div>
      </div>

      {/* Group Name Field */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="groupName"
            className="text-xs sm:text-sm font-extrabold text-[#20223A]"
          >{amritStaticT("Group Name") + " "}<span className="text-rose-600">*</span>
          </label>
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            {name.length}/100
          </span>
        </div>

        <input
          id="groupName"
          type="text"
          value={name}
          disabled={saving}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError("");
          }}
          placeholder={amritStaticT("e.g. Prem Nagar Route")}
          maxLength={100}
          autoFocus
          className="h-11 w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 text-xs sm:text-sm font-bold text-[#20223A] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {/* Quick Route Chips */}
        {!initialData && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quick:
            </span>
            {ROUTE_SUGGESTIONS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={saving}
                onClick={() => {
                  setName(preset);
                  if (error) setError("");
                }}
                className="rounded-lg border border-[#ECEAE2] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
              >
                {preset}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline Validation Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50/90 p-3 text-xs sm:text-sm font-medium text-rose-900"
        >
          <AlertCircle
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-rose-600"
          />
          <span>{error}</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-[#F1EFEA] pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-100 disabled:opacity-50"
        >
          <X size={16} aria-hidden="true" />
          <span>{amritStaticT("Cancel")}</span>
        </button>

        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          <span>
            {saving
              ? amritStaticT("Saving...")
              : initialData
                ? amritStaticT("Update Group")
                : "Create Group"}
          </span>
        </button>
      </div>
    </form>
  );
}

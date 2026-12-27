import { useId } from "react";
import { Globe, LoaderCircle } from "lucide-react";
import { LANGUAGES } from "../../i18n";
import { useLanguage } from "../../i18n/LanguageProvider";

export default function LanguageToggle({ compact = false, dark = false, className = "" }) {
  const { language, pendingLanguage, languageLoadError, setLanguage, t } = useLanguage();
  const id = useId();
  const statusId = useId();
  const pending = Boolean(pendingLanguage);
  const pendingInfo = LANGUAGES.find((item) => item.id === pendingLanguage);
  const status = pending ? (pendingInfo?.loadingLabel || t("Loading language.")) : languageLoadError ? t("Language unavailable. Try again.") : "";
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={`flex min-h-10 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 ${dark ? "border-white/20 bg-white/10 text-white" : "border-slate-200 bg-white text-slate-700"}`}>
        {pending ? <LoaderCircle size={17} aria-hidden="true" className={`shrink-0 motion-safe:animate-spin ${dark ? "text-emerald-300" : "text-indigo-600"}`} /> : <Globe size={17} aria-hidden="true" className={dark ? "shrink-0 text-emerald-300" : "shrink-0 text-indigo-600"} />}
        <span className={compact ? "sr-only" : "shrink-0 text-xs font-semibold"}>{t("Language")}</span>
        <select id={id} value={pendingLanguage || language} onChange={(event) => void setLanguage(event.target.value)} aria-busy={pending} title={LANGUAGES.find((item) => item.id === (pendingLanguage || language))?.label}
          aria-describedby={status ? statusId : undefined}
          className={`min-w-0 flex-1 cursor-pointer rounded-md bg-transparent py-1 text-xs font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-indigo-500 ${dark ? "text-white" : "text-slate-800"}`}>
          {LANGUAGES.map((item) => <option key={item.id} value={item.id} lang={item.htmlLang} className="bg-white text-slate-900">{item.label}</option>)}
        </select>
      </label>
      <p id={statusId} lang={pending ? pendingInfo?.htmlLang : undefined} role="status" aria-live="polite" className={languageLoadError ? "mt-1 break-words text-[10px] leading-4 text-red-700" : "sr-only"}>{status}</p>
      {!compact && language !== "en" && <p className={`mt-1 px-1 text-[10px] leading-4 ${dark ? "text-slate-300" : "text-slate-500"}`}>{t("Some detailed pages may still appear in English.")}</p>}
    </div>
  );
}

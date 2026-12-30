import { Link } from "react-router-dom";
import { useLanguage } from "../../../i18n/LanguageProvider";

export default function TermsAcceptance({ id, accepted, setAccepted, disabled }) {
  const { t } = useLanguage();
  return (
    <div className="mb-4 flex items-start gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
      <input id={id} type="checkbox" checked={accepted} disabled={disabled}
        onChange={event => setAccepted(event.target.checked)} className="mt-1 size-4 shrink-0 accent-indigo-600"/>
      <label htmlFor={id}>
        {t("I have read and agree to the")}{" "}
        <Link to="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-700 underline">{t("Terms & Conditions")}</Link>
        {" "}{t("and")}{" "}
        <Link to="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-700 underline">{t("Privacy Policy")}</Link>.
      </label>
    </div>
  );
}

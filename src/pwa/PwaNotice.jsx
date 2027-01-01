import { useState, useSyncExternalStore } from "react";
import { Download, RefreshCw, Share, X } from "lucide-react";
import { useLanguage } from "../i18n/LanguageProvider";
import { appVersion, pwa } from "./pwa";

export function usePwa() {
  return useSyncExternalStore(pwa.subscribe, pwa.snapshot);
}

export default function PwaNotice() {
  const { t } = useLanguage();
  const state = usePwa();
  const [dismissedUpdate, setDismissedUpdate] = useState(false);
  const [dismissedInstall, setDismissedInstall] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const update = state.update && !dismissedUpdate;
  const install = !state.installed && !dismissedInstall && (state.installAvailable || (state.supported && state.appleMobile));
  if (!update && !install) return null;
  const Icon = update ? RefreshCw : Download;
  return (
    <section aria-label={t(update ? "App update available" : "Install JalVyapar")} className="fixed left-3 right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[1100] sm:left-auto sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl motion-safe:transition-all print:hidden sm:right-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><Icon size={20} className={state.updating ? "motion-safe:animate-spin" : ""} /></span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-extrabold" role="status">{t(update ? "App update available" : "Install JalVyapar")}</div>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{t(update ? "Save your work before updating." : "Open the app directly from your home screen.")}</p>
          {update && state.error && <p role="alert" className="mt-1 text-xs text-red-600">{t("Update failed. Please try again.")}</p>}
          {!update && showSteps && <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600"><Share size={14} className="shrink-0"/>{t("In Safari, tap Share, then Add to Home Screen.")}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" disabled={state.updating} onClick={() => update ? pwa.apply() : state.installAvailable ? void pwa.install() : setShowSteps(true)} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{t(update ? (state.updating ? "Updating..." : "Update now") : "Install app")}</button>
            <button type="button" disabled={state.updating} onClick={() => update ? setDismissedUpdate(true) : setDismissedInstall(true)} className="rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-60">{t("Later")}</button>
          </div>
        </div>
        <button type="button" aria-label={t("Close")} disabled={state.updating} onClick={() => update ? setDismissedUpdate(true) : setDismissedInstall(true)} className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={16} /></button>
      </div>
    </section>
  );
}

export function PwaSettings() {
  const { t } = useLanguage();
  const state = usePwa();
  const [checked, setChecked] = useState(false);
  const [steps, setSteps] = useState(false);
  return <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900">
    <div className="flex items-center justify-between gap-2 font-bold"><span>{t("App version")}</span><span>v{appVersion}</span></div>
    {state.update && <p className="mt-1 text-slate-600">{t("Save your work before updating.")}</p>}
    {state.supported && <div className="mt-2 flex flex-wrap gap-2">
      <button type="button" disabled={state.checking || state.updating} onClick={async () => { if (state.update) pwa.apply(); else setChecked(await pwa.check()); }} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-semibold hover:bg-slate-100 disabled:opacity-60"><RefreshCw size={13}/>{t(state.updating ? "Updating..." : state.update ? "Update now" : state.checking ? "Checking..." : "Check for updates")}</button>
      {!state.installed && (state.installAvailable || state.appleMobile) && <button type="button" onClick={() => state.installAvailable ? void pwa.install() : setSteps(true)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-semibold hover:bg-slate-100"><Download size={13}/>{t("Install app")}</button>}
    </div>}
    {steps && <p className="mt-2 text-slate-600">{t("In Safari, tap Share, then Add to Home Screen.")}</p>}
    {state.supported && !state.update && checked && !state.checking && !state.error && <p className="mt-2 text-slate-600" role="status">{t("Update check completed.")}</p>}
    {state.error && <p className="mt-2 text-red-600" role="alert">{t("Update failed. Please try again.")}</p>}
  </div>;
}

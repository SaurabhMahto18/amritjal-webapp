import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Droplets, FileQuestion, LoaderCircle, RefreshCw, ShieldAlert, WifiOff } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageProvider";
import LanguageToggle from "./LanguageToggle";
import ThemeToggle from "./ThemeToggle";
import { APP_STATES, resolveAppStateKind } from "./appState";

const tones = {
  info: { icon: FileQuestion, panel: "border-indigo-100 bg-indigo-50 text-indigo-700" },
  error: { icon: AlertCircle, panel: "border-red-100 bg-red-50 text-red-700" },
  access: { icon: ShieldAlert, panel: "border-amber-100 bg-amber-50 text-amber-700" },
  offline: { icon: WifiOff, panel: "border-sky-100 bg-sky-50 text-sky-700" },
};
function getOnline() { return typeof navigator === "undefined" || navigator.onLine !== false; }
function subscribeOnline(notify) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}

// homeTo is intentionally opt-in: protected screens never route around verification.
export default function AppStatePage({
  kind = "error", onRetry, retrying = false, homeTo, homeLabel = "Go to homepage",
}) {
  const { t } = useLanguage();
  const online = useSyncExternalStore(subscribeOnline, getOnline, () => true);
  const stateKind = resolveAppStateKind(kind, online);
  const state = APP_STATES[stateKind];
  const { icon: Icon, panel } = tones[state.tone];
  const titleId = useId();
  const descId = useId();
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const isBusy = busy || retrying;

  async function retry() {
    if (!onRetry || busyRef.current || retrying) return;
    busyRef.current = true;
    setBusy(true);
    setRetryFailed(false);
    try {
      await onRetry();
    } catch {
      setRetryFailed(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <main data-app-state={stateKind} className="flex min-h-screen min-h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
            <Droplets size={22} strokeWidth={2.1} />
          </span>
          <span className="text-base font-extrabold tracking-tight text-slate-900">Amrit Jal</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle compact className="w-[112px]" />
          <ThemeToggle compact />
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <section aria-labelledby={titleId} aria-describedby={descId} className="w-full max-w-[440px] rounded-[30px] border border-slate-200 bg-white p-6 text-center shadow-xl shadow-indigo-950/5 sm:p-9">
          <div className={`relative mx-auto flex size-24 items-center justify-center rounded-[30px] border ${panel}`}>
            <span aria-hidden="true" className="absolute inset-2 rounded-[24px] border border-current opacity-10" />
            <Icon aria-hidden="true" size={42} strokeWidth={1.75} />
          </div>
          <div aria-live="polite" className={`mt-6 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wide ${panel}`}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{t(state.badge)}
          </div>
          <h1 id={titleId} className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">{t(state.title)}</h1>
          <p id={descId} className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">{t(state.message)}</p>

          {retryFailed && <p role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{t("Retry failed. Please try again.")}</p>}

          {(onRetry || homeTo) && <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {onRetry && <button type="button" onClick={retry} disabled={isBusy} aria-busy={isBusy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto">
              {isBusy ? <LoaderCircle aria-hidden="true" size={17} className="motion-safe:animate-spin" /> : <RefreshCw aria-hidden="true" size={17} />}
              {t(isBusy ? "Trying again..." : state.retryLabel || "Try again")}
            </button>}
            {homeTo && <Link to={homeTo} className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500 sm:w-auto ${onRetry ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50" : "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"}`}>
              {t(homeLabel)} <ArrowRight aria-hidden="true" size={17} />
            </Link>}
          </div>}
        </section>
      </div>
      <footer className="pb-5 text-center text-xs font-medium text-slate-500">Amrit Jal</footer>
    </main>
  );
}

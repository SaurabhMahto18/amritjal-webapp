import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, LoaderCircle, RefreshCw, X } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { runQuickActionMutation } from "./dashboardQuickActionMutation";

import { loadDashboardQuickAction } from "./dashboardQuickActionLoaders";
import "../../../styles/modal-theme.css";

const focusableSelector = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export default function DashboardQuickActionDialog({ action, onClose, onSaved }) {
  const { t } = useLanguage();
  const path = action?.path?.replace(/\/new\/$|\/new$/, "");
  const [state, setState] = useState({ path: null, loading: true });
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const lock = useRef(false);
  const root = useRef(null);
  const latest = useRef({ onClose, onSaved });
  latest.current = { onClose, onSaved };

  const close = useCallback(() => {
    if (!lock.current) latest.current.onClose?.();
  }, []);

  useEffect(() => {
    let active = true;
    setState({ path, loading: true });
    setSubmitError("");
    loadDashboardQuickAction(path).then(
      (ready) => { if (active) setState({ path, ready }); },
      (error) => { if (active) setState({ path, error: error?.message || "Unable to load form." }); },
    );
    return () => { active = false; };
  }, [path, attempt]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const app = document.getElementById("root");
    const hadInert = app?.hasAttribute("inert");
    app?.setAttribute("inert", "");
    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close();
      }
      if (event.key !== "Tab") return;
      const items = Array.from(root.current?.querySelectorAll(focusableSelector) || [])
        .filter((item) => item.getClientRects().length > 0);
      if (!items.length) { event.preventDefault(); root.current?.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (!root.current?.contains(document.activeElement) ||
          (event.shiftKey && document.activeElement === first) ||
          (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
      if (!hadInert) app?.removeAttribute("inert");
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [close]);

  const activeState = state.path === path ? state : { loading: true };
  const ready = activeState.ready;
  useEffect(() => {
    root.current?.querySelector(focusableSelector)?.focus({ preventScroll: true });
  }, [ready, activeState.error]);

  async function submit(payload) {
    if (!ready) return false;
    setSubmitError("");
    try {
      return await runQuickActionMutation({
        lock,
        save: () => ready.save(payload),
        setSaving,
        onSaved: (result) => latest.current.onSaved?.(result),
        onClose: () => latest.current.onClose?.(),
      });
    } catch (error) {
      if (ready.kind === "group") {
        setSubmitError(error?.message || "Unable to save group.");
        return false;
      }
      throw error;
    }
  }

  if (!action) return null;
  const Form = ready?.Form;
  const title = t(action.label || action.title || "Quick Actions");
  const nativeModal = ready?.kind === "payment" || ready?.kind === "event";
  return createPortal(
    <div ref={root} tabIndex={-1} className="amrit-quick-action-root relative z-[110] outline-none">
      {nativeModal ? (
        <Form {...ready.props} open event={null} onClose={close} onSave={submit} saving={saving} />
      ) : (
        <div className="amrit-form-overlay fixed inset-0 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <section role="dialog" aria-modal="true" aria-label={title} className="amrit-form-panel flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90dvh] sm:rounded-2xl">
            <header className="amrit-form-header flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>
              <button type="button" onClick={close} disabled={saving} aria-label={t("Close")} className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"><X size={20} /></button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5">
              {activeState.loading ? (
                <div role="status" className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-600">
                  <LoaderCircle size={20} className="motion-safe:animate-spin text-indigo-500" /> {t("Loading...")}
                </div>
              ) : activeState.error ? (
                <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center text-sm text-slate-700">
                  <AlertCircle className="text-red-500" size={28} />
                  <p>{t("Unable to load form.")}</p>
                  <p className="text-xs">{activeState.error}</p>
                  <button type="button" onClick={() => setAttempt((n) => n + 1)} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white"><RefreshCw size={16} /> {t("Retry")}</button>
                </div>
              ) : (
                <>
                  {submitError && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}
                  <Form {...ready.props} onSubmit={submit} onCancel={close} saving={saving} submitting={saving} />
                </>
              )}
            </div>
          </section>
        </div>
      )}
    </div>, document.body,
  );
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGES, LANGUAGE_STORAGE_KEY, isLanguageLoaded, loadLanguage, normalizeLanguage, readLanguage, saveLanguage, translate, translatePageTitle } from "./index";

const LanguageContext = createContext({
  language: "en", pendingLanguage: null, languageLoadError: false, locale: "en-IN", setLanguage: () => Promise.resolve(false),
  t: (key) => translate("en", key),
  pageTitle: (text) => translatePageTitle("en", text),
});

function getStorage() {
  try { return typeof window !== "undefined" ? window.localStorage : undefined; }
  catch { return undefined; }
}
function initialLanguageState() {
  const preferred = readLanguage(getStorage());
  const loaded = isLanguageLoaded(preferred);
  return { language: loaded ? preferred : "en", pendingLanguage: loaded ? null : preferred, initializing: !loaded, languageLoadError: false };
}

export function LanguageProvider({ children }) {
  const [state, setState] = useState(initialLanguageState);
  const latestRequest = useRef(0);
  const request = useCallback(async (value, persist = true) => {
    const language = normalizeLanguage(value);
    const id = ++latestRequest.current;
    if (!isLanguageLoaded(language)) {
      setState((prev) => ({ ...prev, pendingLanguage: language, languageLoadError: false }));
      try { await loadLanguage(language); }
      catch {
        if (id === latestRequest.current) {
          // Keep the active language unchanged; do not overwrite a saved choice with English.
          setState((prev) => ({ ...prev, pendingLanguage: null, initializing: false, languageLoadError: true }));
        }
        return false;
      }
    }
    if (id !== latestRequest.current) return false;
    if (persist) saveLanguage(getStorage(), language);
    setState({ language, pendingLanguage: null, initializing: false, languageLoadError: false });
    return true;
  }, []);
  const setLanguage = useCallback((value) => request(value, true), [request]);

  // The first non-English visit waits for that saved catalog before showing content.
  // English startup takes the instant path. StrictMode/stale responses share a load,
  // but only the latest request may update the active language.
  useEffect(() => {
    const saved = readLanguage(getStorage());
    if (!isLanguageLoaded(saved)) void request(saved, false);
    else setState({ language: saved, pendingLanguage: null, initializing: false, languageLoadError: false });
    return () => { latestRequest.current++; };
  }, [request]);

  const info = LANGUAGES.find(({ id }) => id === state.language) || LANGUAGES[0];
  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = info.htmlLang;
  }, [info.htmlLang]);
  useEffect(() => {
    const sync = (event) => {
      if (event.key === LANGUAGE_STORAGE_KEY || event.key === null) {
        void request(normalizeLanguage(event.key === null ? null : event.newValue), false);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [request]);

  const value = useMemo(() => ({
    language: state.language,
    pendingLanguage: state.pendingLanguage,
    languageLoadError: state.languageLoadError,
    locale: info.locale,
    setLanguage,
    t: (key) => translate(state.language, key),
    pageTitle: (text) => translatePageTitle(state.language, text),
  }), [state.language, state.pendingLanguage, state.languageLoadError, info.locale, setLanguage]);

  const initialInfo = LANGUAGES.find(({ id }) => id === state.pendingLanguage) || info;
  return <LanguageContext.Provider value={value}>
    {state.initializing ? (
      <div lang={initialInfo.htmlLang} role="status" aria-live="polite" className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-900">
        <div className="text-center">
          <div aria-hidden="true" className="mx-auto size-10 rounded-full border-4 border-indigo-100 border-t-indigo-600 motion-safe:animate-spin" />
          <img src="/jalvyapar-mark.svg" alt="" width="52" height="52" className="mx-auto mt-4"/>
          <div className="mt-2 text-base font-extrabold text-slate-900">JalVyapar</div>
          <p className="mt-1 text-xs font-medium text-slate-600">{initialInfo.loadingLabel}</p>
        </div>
      </div>
    ) : children}
  </LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }

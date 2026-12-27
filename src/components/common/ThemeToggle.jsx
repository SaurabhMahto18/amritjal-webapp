import { useLanguage } from "../../i18n/LanguageProvider";
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "amrit_jal_theme_v1";
const CHANGE = "amritjal:theme";

function getTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(value, persist = true) {
  const theme = value === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try { localStorage.setItem(KEY, theme); } catch { /* Storage may be disabled. */ }
  }
  window.dispatchEvent(new Event(CHANGE));
}

function subscribe(notify) {
  const sync = event => {
    if (event.key === KEY) applyTheme(event.newValue, false);
  };
  window.addEventListener(CHANGE, notify);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(CHANGE, notify);
    window.removeEventListener("storage", sync);
  };
}

export default function ThemeToggle({ className = "", compact = true }) {
  const { t } = useLanguage();
  const theme = useSyncExternalStore(subscribe, getTheme, () => "light");
  const dark = theme === "dark";
  const Icon = dark ? Sun : Moon;
  const label = t(dark ? "Switch to light theme" : "Switch to dark theme");
  return (
    <button
      type="button"
      className={`amrit-theme-toggle ${className}`}
      title={label}
      aria-label={label}
      aria-pressed={dark}
      onClick={() => applyTheme(dark ? "light" : "dark")}
    >
      <Icon aria-hidden="true" size={18} strokeWidth={2} />
      {!compact && <span>{t(dark ? "Light" : "Dark")}</span>}
    </button>
  );
}

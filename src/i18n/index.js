// English UI keys are their own display text. Keep only non-identity legacy aliases eager.
const en = Object.freeze({ "app.name": "Amrit Jal", "common.save": "Save", "common.cancel": "Cancel", "nav.customers": "Customers" });

export const LANGUAGE_STORAGE_KEY = "amrit_jal_web_language_v1";
export const LANGUAGES = Object.freeze([
  { id: "en", label: "English", htmlLang: "en", locale: "en-IN", loadingLabel: "Loading language…" },
  { id: "hi", label: "हिन्दी", htmlLang: "hi", locale: "hi-IN", loadingLabel: "भाषा लोड हो रही है…" },
  { id: "hinglish", label: "Hinglish", htmlLang: "hi-Latn", locale: "en-IN", loadingLabel: "Language load ho rahi hai…" },
]);
const catalogs = new Map([["en", en]]);
const inFlight = new Map();
// Vite serves JSON imports as JavaScript modules in the browser. Node's
// direct unit tests instead require JSON import attributes. Keep both valid.
const loaders = import.meta.env ? {
  hi: () => import("./locales/hi.json"),
  hinglish: () => import("./locales/hinglish.json"),
} : {
  hi: () => import("./locales/hi.json", { with: { type: "json" } }),
  hinglish: () => import("./locales/hinglish.json", { with: { type: "json" } }),
};

export function normalizeLanguage(value) {
  return LANGUAGES.some(({ id }) => id === value) ? value : "en";
}
export function readLanguage(storage) {
  try { return normalizeLanguage(storage?.getItem(LANGUAGE_STORAGE_KEY)); }
  catch { return "en"; }
}
export function saveLanguage(storage, value) {
  const language = normalizeLanguage(value);
  try { storage?.setItem(LANGUAGE_STORAGE_KEY, language); } catch { /* In-session preference still works. */ }
  return language;
}
export function isLanguageLoaded(value) {
  return catalogs.has(normalizeLanguage(value));
}

function withTimeout(promise, ms = 8000) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Language load timed out")), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// Share concurrent requests, and retry rejected chunks instead of caching failure.
export function loadLanguage(value) {
  const id = normalizeLanguage(value);
  if (catalogs.has(id)) return Promise.resolve(catalogs.get(id));
  if (inFlight.has(id)) return inFlight.get(id);
  const pending = withTimeout(Promise.resolve().then(loaders[id]))
    .then((module) => {
      const catalog = module.default;
      if (!catalog || typeof catalog !== "object") throw new Error("Invalid language catalog");
      catalogs.set(id, catalog);
      return catalog;
    })
    .finally(() => inFlight.delete(id));
  inFlight.set(id, pending);
  return pending;
}

export function translate(language, key) {
  if (typeof key !== "string") return key;
  const catalog = catalogs.get(normalizeLanguage(language)) || en;
  if (Object.hasOwn(catalog, key)) return catalog[key];
  return Object.hasOwn(en, key) ? en[key] : key;
}
export function translatePageTitle(language, title) {
  if (typeof title === "string" && title.endsWith(" - Create")) {
    return translate(language, title.slice(0, -9)) + " - " + translate(language, "Create");
  }
  return translate(language, title);
}

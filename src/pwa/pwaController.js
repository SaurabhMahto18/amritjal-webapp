// Browser-only lifecycle, initialized once outside React so StrictMode cannot
// register twice or lose an early beforeinstallprompt event.
export function createPwaController(browser, { enabled = true, version = "", intervalMs = 15 * 60 * 1000 } = {}) {
  const nav = browser.navigator;
  const doc = browser.document;
  const service = enabled && !browser.Capacitor?.isNativePlatform?.() ? nav.serviceWorker : null;
  const standalone = () => !!(nav.standalone || browser.matchMedia?.("(display-mode: standalone)").matches || browser.matchMedia?.("(display-mode: window-controls-overlay)").matches);
  const appleMobile = /iPhone|iPad|iPod/i.test(nav.userAgent) || (/Mac/i.test(nav.platform) && nav.maxTouchPoints > 1);
  let state = { version, installed: standalone(), installAvailable: false, appleMobile: !!appleMobile, update: false, updating: false, checking: false, error: false, supported: !!service };
  const listeners = new Set();
  let registration, installEvent, checking, activationTimer, requested = false, started = false;
  let priorController = service?.controller;
  let waitingWorker, activeUpdate = false;
  const publish = patch => { state = { ...state, ...patch }; listeners.forEach(fn => fn()); };
  const inspect = () => {
    if (registration?.waiting && service.controller) {
      waitingWorker = registration.waiting;
      publish({ update: true, error: false });
    }
  };
  const watch = worker => {
    if (!worker) return;
    const changed = () => {
      if (worker.state === "installed") inspect();
      if (worker.state === "activated" || worker.state === "redundant") worker.removeEventListener("statechange", changed);
    };
    worker.addEventListener("statechange", changed);
    changed();
  };
  const check = async () => {
    if (!registration || nav.onLine === false) { publish({ error: true }); return false; }
    if (checking) return checking;
    publish({ checking: true, error: false });
    checking = Promise.resolve().then(() => registration.update()).then(() => { inspect(); return true; }, () => { publish({ error: true }); return false; }).finally(() => { checking = null; publish({ checking: false }); });
    return checking;
  };
  const install = async () => {
    if (!installEvent) return false;
    const event = installEvent;
    installEvent = null;
    publish({ installAvailable: false });
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice?.outcome === "accepted") publish({ installed: true });
      return choice?.outcome === "accepted";
    } catch { return false; }
  };
  const apply = () => {
    if (requested || !state.update) return;
    if (activeUpdate) { browser.location.reload(); return; }
    const worker = registration?.waiting || waitingWorker;
    if (!worker || worker.state !== "installed") { publish({ error: true }); return; }
    requested = true;
    publish({ updating: true, error: false });
    // Workbox generateSW supports this message in prompt mode.
    try { worker.postMessage({ type: "SKIP_WAITING" }); }
    catch { requested = false; publish({ updating: false, error: true }); return; }
    activationTimer = browser.setTimeout(() => { requested = false; inspect(); publish({ updating: false, error: true }); }, 20000);
  };
  const start = () => {
    if (started || !service) return;
    started = true;
    browser.addEventListener("beforeinstallprompt", event => {
      event.preventDefault(); installEvent = event;
      if (!state.installed && !standalone()) publish({ installAvailable: true });
    });
    browser.addEventListener("appinstalled", () => { installEvent = null; publish({ installed: true, installAvailable: false }); });
    browser.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", () => publish({ installed: standalone() }));
    service.addEventListener("controllerchange", () => {
      const next = service.controller;
      if (!next || next === priorController) return;
      const hadController = !!priorController;
      priorController = next;
      if (requested) { browser.clearTimeout(activationTimer); browser.location.reload(); }
      else if (hadController) {
        // A second tab applied an update. Never reload unsaved work automatically.
        activeUpdate = true; publish({ update: true, updating: false, error: false });
      }
    });
    service.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(reg => {
      registration = reg;
      inspect();
      watch(reg.installing);
      reg.addEventListener("updatefound", () => watch(reg.installing));
    }).catch(() => publish({ error: true }));
    let lastCheck = Date.now();
    const opportunisticCheck = () => {
      if (doc.visibilityState !== "visible" || nav.onLine === false || Date.now() - lastCheck < intervalMs) return;
      lastCheck = Date.now(); void check();
    };
    doc.addEventListener("visibilitychange", opportunisticCheck);
    browser.addEventListener("online", opportunisticCheck);
    browser.setInterval(opportunisticCheck, intervalMs);
  };
  return { start, check, apply, install, subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn); }, snapshot: () => state };
}

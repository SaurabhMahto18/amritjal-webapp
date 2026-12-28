import test from "node:test";
import assert from "node:assert/strict";
import { createPwaController } from "../../src/pwa/pwaController.js";
import { readFile, access } from "node:fs/promises";

function fixture({ controller = {}, waiting = null, native = false } = {}) {
  const events = new EventTarget();
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const reg = Object.assign(new EventTarget(), { waiting, installing: null, updates: 0, async update() { this.updates++; } });
  const sw = Object.assign(new EventTarget(), { controller, registrations: 0, async register(url, options) { this.registrations++; assert.equal(url, "/sw.js"); assert.equal(options.updateViaCache,"none"); return reg; } });
  let reloads = 0;
  const browser = Object.assign(events, { navigator: { serviceWorker: sw, userAgent: "Chrome", onLine: true }, document: doc, Capacitor: { isNativePlatform: () => native }, matchMedia: () => Object.assign(new EventTarget(), { matches: false }), location: { reload: () => reloads++ }, setInterval: () => 0, setTimeout, clearTimeout });
  return { browser, sw, reg, reloads: () => reloads };
}
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };
test("registers once and prompts only for a genuine waiting update", async () => {
  const f = fixture();
  const controller = createPwaController(f.browser);
  controller.start(); controller.start();
  await settle();
  assert.equal(f.sw.registrations,1);
  assert.equal(controller.snapshot().update,false);
  let message;
  const worker = { state:"installed", postMessage: m => { message=m; } };
  f.reg.waiting = worker;
  await controller.check();
  assert.equal(controller.snapshot().update,true);
  controller.apply();
  assert.deepEqual(message,{type:"SKIP_WAITING"});
  assert.equal(f.reloads(),0);
  f.sw.controller = {};
  f.sw.dispatchEvent(new Event("controllerchange"));
  assert.equal(f.reloads(),1);
});
test("another tab activates update without discarding current unsaved page", async () => {
  const f = fixture();
  const controller = createPwaController(f.browser);
  controller.start(); await settle();
  f.sw.controller = {};
  f.sw.dispatchEvent(new Event("controllerchange"));
  assert.equal(f.reloads(),0);
  assert.equal(controller.snapshot().update,true);
  controller.apply();
  assert.equal(f.reloads(),1);
});
test("install prompt is captured and used once; installed state hides install", async () => {
  const f = fixture({controller:null});
  const controller = createPwaController(f.browser);
  controller.start(); await settle();
  let prompts=0;
  const event = Object.assign(new Event("beforeinstallprompt",{cancelable:true}), { prompt: async () => { prompts++; }, userChoice: Promise.resolve({outcome:"accepted"}) });
  f.browser.dispatchEvent(event);
  assert.equal(event.defaultPrevented,true);
  assert.equal(controller.snapshot().installAvailable,true);
  assert.equal(await controller.install(),true);
  assert.equal(await controller.install(),false);
  assert.equal(prompts,1);
  assert.equal(controller.snapshot().installed,true);
  f.sw.controller={};
  f.sw.dispatchEvent(new Event("controllerchange"));
  assert.equal(controller.snapshot().update,false);
});
test("no PWA registration in dev or native Capacitor", async () => {
  for(const f of [fixture(), fixture({native:true})]) {
    const c = createPwaController(f.browser,{enabled:false});
    c.start(); await settle();
    assert.equal(f.sw.registrations,0);
  }
  const f=fixture({native:true});
  const c=createPwaController(f.browser); c.start(); await settle(); assert.equal(f.sw.registrations,0);
});
test("PWA icon paths exist and one package version is shown in settings and sidebar",async()=>{
  const config=await readFile(new URL("../../vite.config.js",import.meta.url),"utf8");
  assert.match(config,/injectRegister: false/);
  for (const p of ["amrit-jal-logo-192.png","amrit-jal-logo-512.png"]){assert.ok(config.includes(p)); await access(new URL("../../public/"+p,import.meta.url));}
  const pkg=JSON.parse(await readFile(new URL("../../package.json",import.meta.url),"utf8"));
  const lock=JSON.parse(await readFile(new URL("../../package-lock.json",import.meta.url),"utf8"));
  assert.equal(pkg.version,lock.version); assert.equal(pkg.version,lock.packages[""].version);
  assert.match(await readFile(new URL("../../src/components/layout/Sidebar.jsx",import.meta.url),"utf8"),/v\{appVersion\}/);
  assert.match(await readFile(new URL("../../src/features/settings/pages/SettingsPage.jsx",import.meta.url),"utf8"),/<PwaSettings \/>/);
});

test("the global PWA notice is the only install prompt", async () => {
  const root=await readFile(new URL("../../src/App.jsx",import.meta.url),"utf8");
  const router=await readFile(new URL("../../src/app/router.jsx",import.meta.url),"utf8");
  assert.equal((root.match(/<PwaNotice\s*\/>/g)||[]).length,1);
  assert.doesNotMatch(router,/PWAInstallPrompt/);
});
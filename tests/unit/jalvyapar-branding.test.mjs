import test from "node:test";
import assert from "node:assert/strict";
import {readFile,access} from "node:fs/promises";
import { LANGUAGES,loadLanguage,translate,LANGUAGE_STORAGE_KEY } from "../../src/i18n/index.js";
import { PUBLIC_SEO, getRouteSEO } from "../../src/features/landing/seo/metadata.js";
const read = (p) => readFile(new URL("../../"+p,import.meta.url),"utf8");
test("approved branding assets, protected app identity and shared layout", async()=>{
  for(const f of ["logo-light.svg","logo-dark.svg","mark.svg","wordmark-light.svg","wordmark-dark.svg","icon-192.png","icon-512.png","icon-180.png","icon-32.png"])await access(new URL("../../public/jalvyapar-"+f,import.meta.url));
  const pwa=await read("vite.config.js");
  assert.match(pwa,/id: "\/"/);
  assert.match(pwa,/start_url: "\/dashboard"/);
  assert.match(pwa,/short_name: "JalVyapar"/);
  const cap=JSON.parse(await read("capacitor.config.json"));
  assert.equal(cap.appId,"com.amritjal.app");
  assert.equal(cap.appName,"JalVyapar");
  assert.equal(LANGUAGE_STORAGE_KEY,"amrit_jal_web_language_v1");
  assert.match(await read("src/components/landing/LandingNavbar.jsx"),/<BrandLogo decorative\/>/);
  assert.match(await read("src/features/auth/components/AuthShell.jsx"),/<BrandLogo decorative\/>/);
  const sidebar = await read("src/components/layout/Sidebar.jsx");
  assert.doesNotMatch(sidebar,/BrandWordmark|COMPACT_LOGO_PATH/);
  assert.match(sidebar,/jv-owner-name/);
  assert.match(sidebar,/\{mobile \? \([\s\S]*?jv-owner-name[\s\S]*?\) : \([\s\S]*?src="\/jalvyapar-logo-dark\.svg"/);
  assert.match(sidebar,/jv-owner-dashboard-link/);
  assert.doesNotMatch(sidebar,/toggleCollapsed|PanelLeftClose|Expand sidebar|Squeeze sidebar/);
  const layout = await read("src/app/AppLayout.jsx");
  assert.equal((layout.match(/ownerName=\{userName\} ownerRole=\{userRole\}/g)||[]).length,2);
  assert.doesNotMatch(layout,/sidebarCollapsed|COLLAPSE_STORAGE_KEY|toggleSidebar/);
});
test("new product name works across all eight languages; no tenant string rewriting",async()=>{
  for(const {id} of LANGUAGES){
    await loadLanguage(id);
    assert.equal(translate(id,"app.name"),"JalVyapar");
    for(const t of ["Install JalVyapar","Sign in to JalVyapar","Explore JalVyapar"]) assert.match(translate(id,t),/JalVyapar/);
    assert.equal(translate(id,"R.O. Mineral Water Supplier - Amrit Jal Agency"),"R.O. Mineral Water Supplier - Amrit Jal Agency");
  }
});
test("all public title metadata and social preview identify JalVyapar, original canonical domain retained",()=>{
  for(const r of Object.keys(PUBLIC_SEO)){
    const meta=getRouteSEO(r,"https://amritjalapp.vercel.app");
    assert.match(meta.title,/JalVyapar/);
    assert.equal(meta.social["og:site_name"],"JalVyapar by Amrit Jal");
    assert.equal(meta.canonical,"https://amritjalapp.vercel.app"+r);
  }
});

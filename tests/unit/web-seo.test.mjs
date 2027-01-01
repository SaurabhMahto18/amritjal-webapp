import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { PUBLIC_SEO, DRAFT_PUBLIC_ROUTES, getRouteSEO, shellName } from '../../src/features/landing/seo/metadata.js';
const origin = 'https://amritjalapp.vercel.app';
test('25 unique public routes (draft policies excluded from indexing) with canonical metadata and no fake offers', () => {
  const routes = Object.keys(PUBLIC_SEO);
  assert.equal(routes.length, 25);
  assert.equal(DRAFT_PUBLIC_ROUTES.length, 4);
  const titles = new Set();
  for (const route of routes) {
    const meta = getRouteSEO(route, origin);
    assert.equal(meta.canonical, origin + route);
    assert.equal(meta.robots, DRAFT_PUBLIC_ROUTES.includes(route) ? 'noindex, follow' : 'index, follow');
    assert.ok(meta.description.length > 50);
    assert.equal(meta.social['og:image'], origin + '/jalvyapar-icon-512.png');
    assert.ok(!JSON.stringify(meta.schema).includes('aggregateRating'));
    titles.add(meta.title);
  }
  assert.equal(titles.size, routes.length);
});
test('private and unknown routes are never included in public SEO', () => {
  for (const route of ['/dashboard', '/login', '/register', '/admin/login', '/customers/123', '/customer', '/subscription', '/settings', '/support', '/announcements', '/tools/does-not-exist', '/blog', '/404', '/constructor', '/__proto__']) {
    const data = getRouteSEO(route, origin);
    assert.equal(data.robots, 'noindex, nofollow');
    assert.equal(data.canonical, null);
    assert.equal(data.social, null);
    assert.equal(data.schema, null);
  }
});
test('single HTML head, existing logo assets, valid sitemap only public', () => {
  const index = fs.readFileSync('index.html', 'utf8');
  assert.equal((index.match(/<head>/g) || []).length, 1);
  assert.ok(!index.includes('YOUR-DOMAIN'));
  assert.ok(index.includes('amrit_jal_theme_v1'));
  for (const asset of ['/favicon.ico','/jalvyapar-icon.svg','/jalvyapar-icon-32.png','/jalvyapar-icon-180.png','/jalvyapar-icon-512.png']) {
    assert.ok(fs.existsSync('public'+asset));
  }
  const sitemap = fs.readFileSync('public/sitemap.xml', 'utf8');
  assert.deepEqual(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), m=>m[1]), Object.keys(PUBLIC_SEO).filter(r=>!DRAFT_PUBLIC_ROUTES.includes(r)).map(r=>origin+r));
  assert.match(fs.readFileSync('public/robots.txt','utf8'), /Sitemap: https:\/\/amritjalapp\.vercel\.app\/sitemap\.xml/);
});
test('static postbuild route shells preserve asset hashes and match Vercel sources', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'amrit-seo-test-'));
  try {
    fs.mkdirSync(path.join(temp,'dist'));
    const html = fs.readFileSync('index.html','utf8').replace('/src/main.jsx','/assets/main-ABC123.js');
    fs.writeFileSync(path.join(temp,'dist/index.html'),html);
    execFileSync(process.execPath, [path.resolve('scripts/generate-seo-files.mjs'),'--dist'], { cwd: temp, env: {...process.env, SITE_URL: origin } });
    const vercel = JSON.parse(fs.readFileSync('vercel.json','utf8'));
    for (const route of Object.keys(PUBLIC_SEO).filter(r=>r!=='/')) {
      const name = shellName(route);
      const shell = fs.readFileSync(path.join(temp,'dist/_seo',name+'.html'),'utf8');
      assert.ok(shell.includes('/assets/main-ABC123.js'));
      assert.ok(shell.includes(origin+route));
      assert.ok(shell.includes(DRAFT_PUBLIC_ROUTES.includes(route) ? 'noindex, follow' : 'index, follow'));
      assert.ok(vercel.rewrites.some(r=>r.source===route && r.destination===`/_seo/${name}.html`));
    }
    const privateShell = fs.readFileSync(path.join(temp,'dist/_seo/private.html'),'utf8');
    assert.ok(privateShell.includes('noindex, nofollow'));
    assert.ok(!privateShell.includes('rel="canonical"'));
    assert.ok(!privateShell.includes('application/ld+json'));
    assert.equal(vercel.rewrites.at(-1).destination,'/_seo/private.html');
  } finally { fs.rmSync(temp,{recursive:true,force:true}); }
});
import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_SEO, DRAFT_PUBLIC_ROUTES, getRouteSEO, shellName } from '../src/features/landing/seo/metadata.js';

const root = process.cwd();
for (const file of ['.env.production', '.env']) {
  const target = path.join(root, file);
  if (!fs.existsSync(target)) continue;
  for (const line of fs.readFileSync(target, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?(SITE_URL|VITE_SITE_URL)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }
}
const url = new URL(process.env.SITE_URL || process.env.VITE_SITE_URL || '');
if (url.protocol !== 'https:' && url.hostname !== 'localhost') throw new Error('Production SITE_URL must use HTTPS.');
if (url.username || url.password) throw new Error('SITE_URL must not contain credentials.');
const origin = url.origin;
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function markup(route) {
  const seo = getRouteSEO(route, origin);
  const rows = [`<title>${esc(seo.title)}</title>`, `<meta name="robots" content="${seo.robots}" />`, `<meta name="googlebot" content="${seo.robots}" />`];
  if (seo.description) rows.push(`<meta name="description" content="${esc(seo.description)}" />`);
  if (seo.canonical) rows.push(`<link rel="canonical" href="${esc(seo.canonical)}" />`);
  for (const [key, value] of Object.entries(seo.social || {})) rows.push(`<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${esc(value)}" />`);
  if (seo.schema) rows.push(`<script id="amritjal-route-schema" type="application/ld+json">${JSON.stringify(seo.schema).replaceAll('<', '\\u003c')}</script>`);
  return '<!-- SEO:START -->\n  '+rows.join('\n  ')+'\n  <!-- SEO:END -->';
}
function replaceHead(html, route) {
  const block = /<!-- SEO:START -->[\s\S]*?<!-- SEO:END -->/;
  if (!block.test(html)) throw new Error('SEO marker missing from HTML');
  return html.replace(block, () => markup(route));
}
function write(file, contents) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== contents) fs.writeFileSync(target, contents);
}
const routes = Object.keys(PUBLIC_SEO);
if (process.argv.includes('--dist')) {
  const built = fs.readFileSync(path.join(root,'dist/index.html'), 'utf8');
  for (const route of routes.filter(route => route !== '/')) write(`dist/_seo/${shellName(route)}.html`, replaceHead(built, route));
  write('dist/_seo/private.html', replaceHead(built, '/__private__'));
} else {
  write('src/features/landing/seo/site-origin.json', JSON.stringify(origin)+'\n');
  write('public/robots.txt', `# Private application pages return noindex; allow crawlers to see it.\nUser-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  write('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.filter(route=>!DRAFT_PUBLIC_ROUTES.includes(route)).map(route=>`  <url><loc>${esc(origin+route)}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('index.html', replaceHead(fs.readFileSync(path.join(root,'index.html'),'utf8'), '/'));
}
console.log('SEO metadata generated for', routes.length, 'public pages.');

import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getRouteSEO } from '../seo/metadata';
import siteOrigin from '../seo/site-origin.json';

function upsertMeta(key, value, attr = 'name') {
  const nodes = Array.from(document.head.querySelectorAll(`meta[${attr}="${key}"]`));
  if (value == null) { nodes.forEach(node => node.remove()); return; }
  const node = nodes.shift() || document.createElement('meta');
  if (!node.isConnected) { node.setAttribute(attr, key); document.head.appendChild(node); }
  if (node.content !== value) node.content = value;
  nodes.forEach(duplicate => duplicate.remove());
}

export default function RouteSEO() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const seo = getRouteSEO(pathname, siteOrigin);
    const publicRoute = Boolean(seo.canonical);
    // Legacy workspace effects can set index/follow and public structured data.
    // Keep their private metadata from overriding the route-level indexing policy.
    const enforcePrivate = () => {
      upsertMeta("robots", "noindex, nofollow");
      upsertMeta("googlebot", "noindex, nofollow");
      document.head.querySelectorAll('link[rel="canonical"], script[type="application/ld+json"], meta[property^="og:"], meta[name^="twitter:"]').forEach(node => node.remove());
    };
    document.title = seo.title;
    upsertMeta('description', seo.description);
    upsertMeta('robots', seo.robots);
    upsertMeta('googlebot', seo.robots);
    upsertMeta('keywords', null);
    for (const key of ['og:type','og:site_name','og:title','og:description','og:url','og:locale','og:image','og:image:alt','twitter:card','twitter:title','twitter:description','twitter:image']) {
      upsertMeta(key, seo.social?.[key], key.startsWith('og:') ? 'property' : 'name');
    }
    const links = Array.from(document.head.querySelectorAll('link[rel="canonical"]'));
    if (seo.canonical) {
      const link = links.shift() || document.createElement('link');
      if (!link.isConnected) { link.rel = 'canonical'; document.head.appendChild(link); }
      link.href = seo.canonical;
    }
    links.forEach(link => link.remove());
    // Clear legacy JSON-LD after client-side navigation. Only this component owns route schema.
    document.head.querySelectorAll('script[type="application/ld+json"]:not(#amritjal-route-schema)').forEach(node => node.remove());
    const previous = document.getElementById('amritjal-route-schema');
    if (!seo.schema) previous?.remove();
    else {
      const script = previous || document.createElement('script');
      script.id = 'amritjal-route-schema';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(seo.schema);
      if (!script.isConnected) document.head.appendChild(script);
    }
    if (!publicRoute) {
      enforcePrivate();
      const observer = new MutationObserver(enforcePrivate);
      observer.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["name", "property", "content", "rel", "type"] });
      return () => observer.disconnect();
    }
  }, [pathname]);
  return null;
}

# Webapp theme and performance checkpoint (27 December 2026)

The existing Vite/React application and route layout are preserved. No database schema, real account, or deployment was changed.

## Startup and navigation
- Route components load on demand with independent Suspense boundaries; link hover/focus warms destination bundles, disabled on data-saver/2G.
- Compared to the previous local `dist/index.html`, referenced initial JavaScript + CSS assets fell from 5,182,373 bytes to 1,052,689 bytes (79.7% reduction) in the 20:17 IST reviewed build. Live-data timing still depends on network and backend access; this is not a claim that every page always opens instantly.
- PWA production build preserved. Isolated Chrome verified a service worker and 139 cached assets; initial install may download other route modules in the background. Protected routes remain fail-closed while verification is unavailable.

## Theme behavior
- Light default, saved selection in localStorage. Dark has pure-black page canvas and charcoal cards, with indigo, cyan and semantic accents; responsive utility, hover/focus, and selected variants are themed.
- Shared sidebar icon + text logo uses same layout in both modes, with light gray/indigo sidebar in light mode. Business logo in header and profile popup is circular.
- Customer profile selected row and assigned product cards have distinct surfaces, and information message was measured at 11.6:1 contrast in isolated browser fixture.
- Print routes and @media print exclude dark color overrides so original document colors remain.

## Verification
- Six focused language/app-state tests passed; production Vite build and Workbox generation passed.
- Isolated Chrome (synthetic business records, no external backend network) passed Dashboard, Customer Detail light/dark, circular logo, 390px width, plus black canvas checks for 15 owner core routes: customers, deliveries, products, payments, events, invoices, expenses, employees, groups, reports, settings, jars, wallet-transactions, ledger, support. Zero runtime exceptions.
- Separate isolated Chrome verified owner login light/dark, Hindi and Hinglish persistence, mobile registration, 404, admin login, protected-route redirects, PWA caching, online chunk failure and true offline presentation. Zero runtime exceptions.
- Actual live customer transactions, printer output and complete per-screen accessibility review were not part of these fixtures.
- Per-module language expansion is separate in-progress work. No Git push or production deployment occurred.

## Subsequent verified checkpoint (Dec 27)
- Public landing and 25 public content routes redesigned, based on actual webapp workflows. All 25 were tested in isolated Chrome at desktop and 390px mobile in both themes, zero JavaScript exceptions at that checkpoint. Four supplemental legal pages remain drafts and are excluded from the sitemap.
- Actual desktop and mobile application screenshots use isolated synthetic demo records only; no personal business records are embedded in public pages.
- Compact illustrative artwork, differentiated public-section backgrounds, categorized footer and pricing layouts were reviewed locally.
- Commit bec73e2 was pushed to review/webapp-landing-dec27; production main and live database were unchanged.
- Pricing now uses the existing app active-plan reader. Anonymous catalog returned no rows; clearly marked six-plan reference fallback matches the app, with sign-in/retry to confirm current availability. No unverifiable entitlement claims.
- Web customer sign-in is not implemented; the public Customer Login button goes to explicit access information without soliciting credentials. Real customer web auth must be developed, scoped and verified separately.
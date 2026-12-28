# Webapp language switch

Exactly English, Hindi and Hinglish are available in the existing React webapp. The preference is browser-local and survives refresh; tabs synchronize using the storage event. No user account, database, permission, financial status or authentication schema is changed.

## Startup performance and failure behavior

English display keys are identity strings, so the runtime eagerly loads only four legacy English aliases. Hindi and Hinglish JSON dictionaries are separate dynamically imported chunks; the selected catalog is cached in memory and concurrent requests are deduplicated. A saved non-English locale loads before the first app content is rendered. The neutral branded loading state uses the requested language; switching from one loaded locale to another keeps the current UI while waiting. A failed/offline/timed-out load keeps the active language and previous saved preference intact, displays a retryable language error, and falls back to English on a fresh startup if that saved locale cannot be loaded. Stale asynchronous results never overwrite the newest choice.

## Coverage snapshot

At the 27 Dec localization checkpoint, before later landing redesign work, all three complete catalog dictionaries had **2,480 aligned keys**. The display-only AST migration found **3,480 translated call sites in 191 existing JSX files** (the table excludes earlier manually wired `t()` calls in the sidebar, topbar, initial dashboard/auth/admin navigation and app-state screens). This is substantially broader than navigation-only localization.

| Section | JSX files with static display calls | Translated display calls | Unmatched distinct static candidates (last migration audit) |
|---|---:|---:|---:|
| components | 2 | 14 | 18 |
| admin | 23 | 604 | 315 |
| announcements | 1 | 20 | 11 |
| auth | 4 | 30 | 29 |
| customers | 26 | 543 | 315 |
| dashboard | 4 | 74 | 89 |
| deliveries | 6 | 109 | 64 |
| employees | 11 | 207 | 126 |
| events | 12 | 215 | 121 |
| expenses | 3 | 39 | 19 |
| groups | 4 | 100 | 32 |
| imports | 6 | 24 | 32 |
| invoices | 8 | 210 | 119 |
| jars | 2 | 45 | 9 |
| landing | 18 | 388 | 7 |
| ledger | 6 | 71 | 32 |
| monthly-card | 2 | 9 | 4 |
| payments | 3 | 111 | 30 |
| products | 3 | 96 | 29 |
| reports | 2 | 9 | 5 |
| routes | 1 | 1 | 2 |
| settings | 12 | 178 | 139 |
| sms | 12 | 107 | 91 |
| subscription | 7 | 192 | 112 |
| support | 6 | 37 | 29 |
| wallet | 4 | 28 | 14 |
| whatsapp | 3 | 19 | 18 |

The unmatched count is not a whole-app translation score: the audit intentionally excludes technical, printable and concurrently maintained files and may count the same string in more than one section. Across the last audit, 1,811 unmatched candidates remained when summed by section. Many are long explanatory messages, example strings, specialized configuration labels, technical metadata, or mixed-content fragments. Domain names, customer-entered data, invoice values, business names, IDs, status/RPC/payload keys, backend validation/error strings, generated A4/thermal/PDF receipt/print text, and legal-policy body text are intentionally not mass-translated. Detailed untranslated display copy stays in English rather than producing invented or unsafe translations. Stub sections (e.g. customer portal or offline directory) retain their existing behavior. This is not a claim of 100% every-screen translation.

## Extend safely

Use `const { t } = useLanguage()` for static UI copy only, with corresponding matching English (identity display key unless legacy alias), Hindi and Hinglish catalog keys. Keep domain record names and schema values unmodified. Do not translate `option` implicit values; supply explicit stable `value` and translate visible labels. Maintain the translation dictionaries manually with real translations. `scripts/localize-static-ui.cjs` is an optional developer migration tool, dry-run by default, using the installed Babel parser/traverse. It translates curated static JSX text, safe presentation attributes, conditional display literals and provably static array-map display labels while retaining data and React keys; it validates syntax before writing. Use `--apply` only after reviewing audit output and conflicting edits. The migration deliberately skips route guards, print/receipt document templates, SEO metadata and separately managed layout/report files.

## Verification

`node --test tests/unit/web-language.test.mjs tests/unit/app-state.test.mjs` passed **7/7** at this checkpoint, including lazy catalog load/dedup/cache, all English labels and legacy aliases, catalog parity, saved preferences and route guard fail-closed checks. AST inspection parsed every JSX file and verified all literal static translation calls had catalog entries. Full browser and production bundle smoke verification is performed by the integrated project build. No real customer/financial records or login changes were made.

## Eight-language expansion (Dec 27)
- English, Hindi, Hinglish, Bengali, Marathi, Tamil, Telugu and Gujarati are selectable. Seven non-English catalogs are loaded on demand; document language, region formatting setting and preference persistence are set per selected locale.
- The existing English/Hindi/Hinglish aligned key snapshots now contain 2,660 keys. Each new regional catalog contains 465 genuine translated labels (17.5% of the canonical labels); the other 2,195 keys use safe English fallback. Dynamic data, specialized/long policy copy, and unreviewed print/status text are not claimed as fully translated.
- Five language-focused regression tests cover all eight choices, script labels, lazy loading, core translation, fallback and persistence.

## Main workspace regional expansion (Dec 28)
- Added 711 canonical operational UI label translations per regional locale without replacing existing entries. With the Dec 27 baseline this yields 1176 of 2,663 keys per Bengali, Marathi, Tamil, Telugu and Gujarati catalog.
- Includes forms, controls, filtering, loading/error/empty states, payments, customer records, products, invoices, delivery, wallet, subscriptions, support, settings and administration. Remaining specialized and unmatched copy uses English fallback. No data values, auth or printable document templates changed.
- Coverage measures canonical catalog labels, not complete page coverage. On the reviewed snapshot, 2,335 of 3,102 operational literal display-call occurrences match regional catalog entries (75.3%, up from 42.8%). Static strings outside localization calls and dynamic data are outside that measure.

## Dec 28 on-demand language cache
The service worker no longer downloads every regional catalog on first install; it caches a locale when first used. Previously visited locale chunks can work offline; an uncached locale still follows the existing retryable fallback behavior.

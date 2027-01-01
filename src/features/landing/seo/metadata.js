export const PUBLIC_SEO = Object.freeze({
  "/": ["Water Delivery & Billing Software India | JalVyapar", "Manage water jar, bottle and can deliveries, custom products, stock, customer balances, payments and invoices with JalVyapar for Indian water suppliers."],
  "/features": ["Water Delivery Management Software Features | JalVyapar", "Explore water delivery tracking, jar inventory, customer accounts, monthly billing, payment records and business reporting for RO water suppliers."],
  "/pricing": ["Water Delivery Billing Software Plans & Pricing | JalVyapar", "Compare JalVyapar plans for water delivery businesses and choose customer management, billing and delivery tools suited to your operation."],
  "/how-it-works": ["How Water Delivery Management Works | JalVyapar", "Learn how to manage water jar deliveries, customer accounts, returnable containers, invoices and payment records using JalVyapar."],
  "/dashboard-preview": ["Water Delivery Business Dashboard Preview | JalVyapar", "Explore a sample JalVyapar water delivery dashboard with delivery tracking, customer dues, collections and jar management."],
  "/tools": ["Free Water & Water Jar Business Calculators | JalVyapar", "Try free water expense, TDS, pH and water jar delivery profit calculators for households and water suppliers."],
  "/tools/home-water-expense": ["Home Water Expense Calculator | JalVyapar", "Estimate household water consumption, monthly jar requirements and water expenses with the free JalVyapar calculator."],
  "/tools/tds-calculator": ["Water TDS Calculator & Checker | JalVyapar", "Check a water TDS reading and understand the result with this free calculator. TDS alone cannot determine drinking water safety."],
  "/tools/jar-delivery-profit": ["Water Jar Delivery Profit Calculator | JalVyapar", "Estimate your 20L water jar delivery revenue, expenses and monthly profit using this free business calculator."],
  "/tools/water-ph-calculator": ["Water pH Calculator & Checker | JalVyapar", "Check your water pH reading and understand its position on the acidic, neutral and alkaline scale."],
  "/solutions/water-jar-suppliers": ["Water Jar & Bottle Supplier Software | JalVyapar","Manage water jar, bottle, can and custom-size products, customer rates, delivery records and container stock in JalVyapar."],
  "/solutions/water-distribution": ["Water Distribution Management Software | JalVyapar","Manage water products, warehouse inventory, jar movements, customer groups, employee records and event orders."],
  "/solutions/delivery-management": ["Water Delivery Management Software | JalVyapar","Organize daily and bulk water deliveries, container returns, customer delivery entries and monthly delivery cards."],
  "/solutions/billing-invoices": ["Water Delivery Billing & Invoice Software | JalVyapar","Manage customer invoices, payments, outstanding balances, account ledgers and business financial reports."],
  "/solutions/customer-management": ["Water Supplier Customer Management Software | JalVyapar","Manage water supply customer profiles, groups, assigned products and rates, delivery history and payment records."],
  "/privacy-policy": ["Privacy Policy | JalVyapar", "Read the JalVyapar privacy policy and information about personal data handling."],
  "/terms": ["Terms and Conditions | JalVyapar", "Read the terms and conditions for use of JalVyapar water delivery management software."],
  "/refund-cancellation-policy": ["Cancellation & Refund Policy | JalVyapar","Learn about subscription cancellation, payment concerns and refund-review requests."],
  "/cookie-policy": ["Cookie Policy | JalVyapar","Learn how browser storage, preferences and web application caching support JalVyapar."],
  "/acceptable-use-policy": ["Acceptable Use Policy | JalVyapar","Review account responsibilities and permitted and prohibited use of JalVyapar."],
  "/account-deletion": ["Account & Data Deletion | JalVyapar","Learn how to request account closure or review of personal information in JalVyapar."],
  "/about": ["About JalVyapar | JalVyapar","Learn how JalVyapar helps Indian water delivery and distribution businesses organize customers, stock, deliveries and accounts."],
  "/contact": ["Contact JalVyapar | JalVyapar","Find the JalVyapar support contact and links for product, billing and business workspace questions."],
  "/help": ["JalVyapar Help Center | JalVyapar","Find practical answers about managing customers, products, delivery records, billing and your JalVyapar account."],
  "/guides": ["Water Delivery Business Guides | JalVyapar","Explore practical guides for organizing a water supply business, delivery operations, stock and customer billing."]
});

// New policy drafts are accessible locally but excluded from search until reviewed.
export const DRAFT_PUBLIC_ROUTES = Object.freeze(["/refund-cancellation-policy","/cookie-policy","/acceptable-use-policy","/account-deletion"]);

export const normalizePath = (pathname) => (pathname.replace(/\/+$/, '') || '/').toLowerCase();
export const shellName = (pathname) => normalizePath(pathname).slice(1).replaceAll('/', '-') || 'home';
export function getRouteSEO(pathname, origin) {
  const route = normalizePath(pathname);
  const page = Object.hasOwn(PUBLIC_SEO, route) ? PUBLIC_SEO[route] : undefined;
  if (!page) return { title: 'JalVyapar | Secure Workspace', description: null, robots: 'noindex, nofollow', canonical: null, social: null, schema: null };
  const [title, description] = page;
  const canonical = origin + route;
  const logo = origin + '/jalvyapar-icon-512.png';
  const website = origin + '/#website';
  const organization = origin + '/#organization';
  const schema = route === '/' ? {
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'Organization', '@id': organization, name: 'JalVyapar by Amrit Jal', url: origin + '/', logo },
      { '@type': 'WebSite', '@id': website, name: 'JalVyapar', url: origin + '/', publisher: { '@id': organization } },
      { '@type': 'SoftwareApplication', name: 'JalVyapar', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: canonical, description }
    ]
  } : { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, isPartOf: { '@type': 'WebSite', '@id': website, name: 'JalVyapar', url: origin + '/' } };
  return { title, description, robots: DRAFT_PUBLIC_ROUTES.includes(route) ? 'noindex, follow' : 'index, follow', canonical, social: {
    'og:type': 'website', 'og:site_name': 'JalVyapar by Amrit Jal', 'og:title': title, 'og:description': description,
    'og:url': canonical, 'og:locale': 'en_IN', 'og:image': logo, 'og:image:alt': 'JalVyapar logo',
    'twitter:card': 'summary', 'twitter:title': title, 'twitter:description': description, 'twitter:image': logo
  }, schema };
}

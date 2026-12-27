export const PUBLIC_SEO = Object.freeze({
  "/": ["Water Delivery & Billing Software India | Amrit Jal", "Manage water jar, bottle and can deliveries, custom products, stock, customer balances, payments and invoices with Amrit Jal for Indian water suppliers."],
  "/features": ["Water Delivery Management Software Features | Amrit Jal", "Explore water delivery tracking, jar inventory, customer accounts, monthly billing, payment records and business reporting for RO water suppliers."],
  "/pricing": ["Water Delivery Billing Software Plans & Pricing | Amrit Jal", "Compare Amrit Jal plans for water delivery businesses and choose customer management, billing and delivery tools suited to your operation."],
  "/how-it-works": ["How Water Delivery Management Works | Amrit Jal", "Learn how to manage water jar deliveries, customer accounts, returnable containers, invoices and payment records using Amrit Jal."],
  "/dashboard-preview": ["Water Delivery Business Dashboard Preview | Amrit Jal", "Explore a sample Amrit Jal water delivery dashboard with delivery tracking, customer dues, collections and jar management."],
  "/tools": ["Free Water & Water Jar Business Calculators | Amrit Jal", "Try free water expense, TDS, pH and water jar delivery profit calculators for households and water suppliers."],
  "/tools/home-water-expense": ["Home Water Expense Calculator | Amrit Jal", "Estimate household water consumption, monthly jar requirements and water expenses with the free Amrit Jal calculator."],
  "/tools/tds-calculator": ["Water TDS Calculator & Checker | Amrit Jal", "Check a water TDS reading and understand the result with this free calculator. TDS alone cannot determine drinking water safety."],
  "/tools/jar-delivery-profit": ["Water Jar Delivery Profit Calculator | Amrit Jal", "Estimate your 20L water jar delivery revenue, expenses and monthly profit using this free business calculator."],
  "/tools/water-ph-calculator": ["Water pH Calculator & Checker | Amrit Jal", "Check your water pH reading and understand its position on the acidic, neutral and alkaline scale."],
  "/solutions/water-jar-suppliers": ["Water Jar & Bottle Supplier Software | Amrit Jal","Manage water jar, bottle, can and custom-size products, customer rates, delivery records and container stock in Amrit Jal."],
  "/solutions/water-distribution": ["Water Distribution Management Software | Amrit Jal","Manage water products, warehouse inventory, jar movements, customer groups, employee records and event orders."],
  "/solutions/delivery-management": ["Water Delivery Management Software | Amrit Jal","Organize daily and bulk water deliveries, container returns, customer delivery entries and monthly delivery cards."],
  "/solutions/billing-invoices": ["Water Delivery Billing & Invoice Software | Amrit Jal","Manage customer invoices, payments, outstanding balances, account ledgers and business financial reports."],
  "/solutions/customer-management": ["Water Supplier Customer Management Software | Amrit Jal","Manage water supply customer profiles, groups, assigned products and rates, delivery history and payment records."],
  "/privacy-policy": ["Privacy Policy | Amrit Jal", "Read the Amrit Jal privacy policy and information about personal data handling."],
  "/terms": ["Terms and Conditions | Amrit Jal", "Read the terms and conditions for use of Amrit Jal water delivery management software."],
  "/refund-cancellation-policy": ["Cancellation & Refund Policy | Amrit Jal","Learn about subscription cancellation, payment concerns and refund-review requests."],
  "/cookie-policy": ["Cookie Policy | Amrit Jal","Learn how browser storage, preferences and web application caching support Amrit Jal."],
  "/acceptable-use-policy": ["Acceptable Use Policy | Amrit Jal","Review account responsibilities and permitted and prohibited use of Amrit Jal."],
  "/account-deletion": ["Account & Data Deletion | Amrit Jal","Learn how to request account closure or review of personal information in Amrit Jal."],
  "/about": ["About Amrit Jal | Amrit Jal","Learn how Amrit Jal helps Indian water delivery and distribution businesses organize customers, stock, deliveries and accounts."],
  "/contact": ["Contact Amrit Jal | Amrit Jal","Find the Amrit Jal support contact and links for product, billing and business workspace questions."],
  "/help": ["Amrit Jal Help Center | Amrit Jal","Find practical answers about managing customers, products, delivery records, billing and your Amrit Jal account."],
  "/guides": ["Water Delivery Business Guides | Amrit Jal","Explore practical guides for organizing a water supply business, delivery operations, stock and customer billing."]
});

// New policy drafts are accessible locally but excluded from search until reviewed.
export const DRAFT_PUBLIC_ROUTES = Object.freeze(["/refund-cancellation-policy","/cookie-policy","/acceptable-use-policy","/account-deletion"]);

export const normalizePath = (pathname) => (pathname.replace(/\/+$/, '') || '/').toLowerCase();
export const shellName = (pathname) => normalizePath(pathname).slice(1).replaceAll('/', '-') || 'home';
export function getRouteSEO(pathname, origin) {
  const route = normalizePath(pathname);
  const page = Object.hasOwn(PUBLIC_SEO, route) ? PUBLIC_SEO[route] : undefined;
  if (!page) return { title: 'Amrit Jal | Secure Workspace', description: null, robots: 'noindex, nofollow', canonical: null, social: null, schema: null };
  const [title, description] = page;
  const canonical = origin + route;
  const logo = origin + '/amrit-jal-logo-512.png';
  const website = origin + '/#website';
  const organization = origin + '/#organization';
  const schema = route === '/' ? {
    '@context': 'https://schema.org', '@graph': [
      { '@type': 'Organization', '@id': organization, name: 'Amrit Jal', url: origin + '/', logo },
      { '@type': 'WebSite', '@id': website, name: 'Amrit Jal', url: origin + '/', publisher: { '@id': organization } },
      { '@type': 'SoftwareApplication', name: 'Amrit Jal', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', url: canonical, description }
    ]
  } : { '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: canonical, isPartOf: { '@type': 'WebSite', '@id': website, name: 'Amrit Jal', url: origin + '/' } };
  return { title, description, robots: DRAFT_PUBLIC_ROUTES.includes(route) ? 'noindex, follow' : 'index, follow', canonical, social: {
    'og:type': 'website', 'og:site_name': 'Amrit Jal', 'og:title': title, 'og:description': description,
    'og:url': canonical, 'og:locale': 'en_IN', 'og:image': logo, 'og:image:alt': 'Amrit Jal logo',
    'twitter:card': 'summary', 'twitter:title': title, 'twitter:description': description, 'twitter:image': logo
  }, schema };
}

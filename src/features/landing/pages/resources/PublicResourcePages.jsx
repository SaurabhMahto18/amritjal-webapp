import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BookOpen, Box, CalendarDays, ChevronDown, CircleHelp,
  ClipboardCheck, CreditCard, Droplets, FileText, Globe, Headphones, LayoutDashboard,
  Mail, MapPin, MessageCircle, Search, Settings, ShieldCheck, Truck, Users, X,
} from "lucide-react";
import { useLanguage } from "../../../../i18n/LanguageProvider";
import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";
import "../../styles/public-resources.css";

const supportEmail = "care.amritjal@gmail.com";

const topics = [
  { icon: Users, art: "people", title: "Customers & groups", body: "Keep customer profiles, addresses, assigned products and delivery preferences together.", to: "/solutions/customer-management", action: "Explore customer management" },
  { icon: Truck, art: "route", title: "Daily & bulk deliveries", body: "Organise daily deliveries, bulk entries and the return of empty containers.", to: "/solutions/delivery-management", action: "Explore delivery management" },
  { icon: Box, art: "water", title: "Jar & inventory tracking", body: "Maintain jar movements and product stock records for your daily operations.", to: "/solutions/water-jar-suppliers", action: "Explore jar management" },
  { icon: CreditCard, art: "invoice", title: "Billing & payments", body: "Review customer balances, payment history and invoice records in one place.", to: "/solutions/billing-invoices", action: "Explore billing and invoices" },
  { icon: LayoutDashboard, art: "dashboard", title: "Business visibility", body: "Review operational activity, inventory and account records from your workspace.", to: "/dashboard-preview", action: "See the dashboard preview" },
  { icon: Settings, art: "settings", title: "Your business workspace", body: "Manage business preferences, available language options and appearance.", to: "/features", action: "Explore all features" },
];

const faqs = [
  { category: "Getting started", q: "Who is JalVyapar for?", a: "JalVyapar is designed for RO water suppliers, jar, bottle and can delivery businesses, custom water products and water distribution operators.", to: "/features", action: "Explore all features" },
  { category: "Getting started", q: "How do I create a business account?", a: "Use Create account to submit your business registration for review. After approval, sign in with your business account and follow the on-screen instructions.", to: "/signup", action: "Create account" },
  { category: "Getting started", q: "Does JalVyapar support different languages?", a: "The webapp offers English, Hindi and Hinglish, with light and dark appearance settings.", to: "/", action: "Back to home" },
  { category: "Daily operations", q: "Can I record daily and bulk deliveries?", a: "Yes. Customer management, groups and daily or bulk delivery workflows are available. Plan limits may apply.", to: "/solutions/delivery-management", action: "Explore delivery management" },
  { category: "Daily operations", q: "Can I track empty jars and payments?", a: "Yes. The workspace includes jar management, delivery records, customer payments and ledger tools.", to: "/solutions/water-jar-suppliers", action: "Explore jar management" },
  { category: "Daily operations", q: "Can I manage custom water products?", a: "The workspace supports product records and different container types, with assigned customer rates and default quantities. Check the available product and stock settings for your business.", to: "/solutions/water-distribution", action: "Explore water distribution" },
  { category: "Billing & plans", q: "Where can I find pricing?", a: "View the current pricing page to compare available plans, customer limits and the included features.", to: "/pricing", action: "View pricing" },
  { category: "Billing & plans", q: "Can I view customer balances and invoices?", a: "Customer payment records, ledger views and invoice tools help you review billing and balances. Available controls depend on your plan and account access.", to: "/solutions/billing-invoices", action: "Explore billing and invoices" },
  { category: "Accounts & support", q: "Where do I sign in to my business?", a: "Open Business Login and use your own account credentials. The web workspace is for authorized business roles; the separate customer login is not currently available here. Access depends on role, approval and subscription.", to: "/login", action: "Business Login" },
  { category: "Daily operations", q: "Does the web workspace include route planning or load/unload management?", a: "The separate route management and load/unload pages are not yet complete. Use the supported daily and bulk delivery screens for current delivery entry workflows.", to: "/solutions/delivery-management", action: "Explore delivery management" },
  { category: "Daily operations", q: "Can I use automated SMS or WhatsApp messages?", a: "The WhatsApp composer prepares a message and opens the external WhatsApp interface for manual sending. SMS settings and test previews do not guarantee actual automatic message delivery.", to: "/features", action: "Explore all features" },
  { category: "Billing & plans", q: "What reports and printing options are available?", a: "Supported report screens can export available records to Excel or PDF. Invoice pages offer print layouts; printing depends on your browser, supported printer and account settings. The separate bulk-report page is not yet complete.", to: "/solutions/billing-invoices", action: "Explore billing and invoices" },
  { category: "Accounts & support", q: "Can I work offline?", a: "The web workspace should be used with an active connection for business record changes. Do not assume offline entries will synchronize automatically.", to: "/contact", action: "Contact & Support" },
  { category: "Accounts & support", q: "Where can I get product assistance?", a: "Use the published support email for product enquiries and assistance. Include a brief description of the issue and the page or feature affected. Never include your password or one-time code.", to: "/contact", action: "Contact & Support" },
  { category: "Accounts & support", q: "Is the dashboard preview live account data?", a: "No. The public dashboard preview shows the real application interface with illustrative sample records, not live account information.", to: "/dashboard-preview", action: "See the dashboard preview" },
];

const guides = [
  { id: "setup", icon: Settings, art: "settings", title: "Set up your water business", body: "Prepare the essential business records before you start daily entries.", to: "/how-it-works", action: "See how it works", steps: ["Review your business profile and available settings.", "Add the products you actually supply, including their sizes or container types.", "Add customers and check contact information and assigned products. For existing customer records, review supported CSV or JSON imports.", "Verify opening stock and existing balances before recording new business activity."] },
  { id: "deliveries", icon: Truck, art: "route", title: "Organise the daily delivery routine", body: "Keep daily and bulk delivery quantities, returns and monthly delivery cards clear.", to: "/solutions/delivery-management", action: "Explore delivery management", steps: ["Check the date, customer and selected product before recording a delivery.", "Record the actual delivered quantity and returned containers.", "Use available bulk delivery tools for multiple customers. Monthly delivery import accepts supported CSV or Excel files.", "Review the day's records and monthly delivery cards before closing your work."] },
  { id: "inventory", icon: Box, art: "water", title: "Keep jar and stock records organised", body: "Understand where containers move and maintain meaningful stock records.", to: "/solutions/water-jar-suppliers", action: "Explore jar management", steps: ["Check existing product and jar quantities before recording movements.", "Record what leaves the business and what comes back as empty containers.", "Review customer-wise jar history and warehouse records.", "Investigate differences before making corrections; use the supported stock controls."] },
  { id: "billing", icon: FileText, art: "invoice", title: "Keep payment and billing records clear", body: "Review actual customer transactions and understand what remains outstanding.", to: "/solutions/billing-invoices", action: "Explore billing and invoices", steps: ["Review the customer account, actual delivery entries and any opening balance.", "Record payments with the correct customer, amount, date and payment mode.", "Review invoice details and outstanding balances using the available billing tools.", "Before making corrections, check the existing records and use the supported actions."] },

  { id: "review", icon: LayoutDashboard, art: "dashboard", title: "Review your business activity", body: "Use your available reports and business views to understand day-to-day activity.", to: "/dashboard-preview", action: "See the dashboard preview", steps: ["Review recent customer, delivery and stock activity.", "Check payment and expense records for the period you are reviewing.", "Compare your outstanding customer records with the underlying transactions.", "Export supported reports to Excel or PDF when records are available."] },
];

function Art({ kind = "dashboard", Icon = Droplets, hero = false }) {
  return <div className={"arp-art arp-art--" + kind + (hero ? " arp-art--hero" : "")} aria-hidden="true">
    <svg viewBox="0 0 160 160" fill="none" preserveAspectRatio="xMidYMid meet">
      {kind === "water" ? <>
        <path d="M20 118h120M29 127h102" stroke="currentColor" strokeOpacity=".23" strokeWidth="2" strokeLinecap="round"/>
        {[{x:24,y:62,w:28,h:54},{x:61,y:38,w:38,h:78},{x:108,y:73,w:28,h:43}].map(({x,y,w,h})=><g key={x}><rect x={x+w/3} y={y-7} width={w/3} height="8" rx="2" fill="currentColor"/><rect x={x} y={y} width={w} height={h} rx="9" fill="var(--arp-card)" stroke="currentColor" strokeWidth="2"/><rect x={x+4} y={y+h*.43} width={w-8} height={h*.57-4} rx="5" fill="currentColor" fillOpacity=".23"/></g>)}
      </> : kind === "route" ? <>
        <path d="M15 30h130M15 80h130M25 15v130M80 15v130M135 15v130" stroke="currentColor" strokeOpacity=".10"/>
        <path d="M27 110H51L71 46H119L128 106" stroke="currentColor" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" strokeLinejoin="round"/>
        {[{x:27,y:108},{x:74,y:46},{x:128,y:108}].map(({x,y})=><g key={x}><circle cx={x} cy={y} r="9" fill="var(--arp-card)" stroke="currentColor" strokeWidth="2"/><circle cx={x} cy={y} r="3" fill="currentColor"/></g>)}
        <g transform="translate(67 68)"><rect width="50" height="34" rx="8" fill="var(--arp-card)" stroke="currentColor" strokeWidth="1.5"/><path d="M8 9h20v15H8zM28 14h10l5 5v5H28" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><circle cx="17" cy="26" r="3.5" fill="currentColor"/><circle cx="36" cy="26" r="3.5" fill="currentColor"/></g>
      </> : kind === "people" ? <>
        <rect x="16" y="28" width="110" height="40" rx="12" transform="rotate(-7 16 28)" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".22"/>
        <rect x="33" y="84" width="110" height="40" rx="12" transform="rotate(6 33 84)" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".22"/>
        {[{x:23,y:45},{x:35,y:91}].map(({x,y},i)=><g key={x}><circle cx={x+15} cy={y+10} r="12" fill="currentColor" fillOpacity=".14"/><circle cx={x+15} cy={y+7} r="4" fill="currentColor"/><path d={`M${x+8} ${y+16}q7-9 14 0`} stroke="currentColor" strokeWidth="2"/><rect x={x+37} y={y+3} width="55" height="5" rx="2.5" fill="currentColor" fillOpacity=".35"/><rect x={x+37} y={y+13} width="35" height="4" rx="2" fill="currentColor" fillOpacity=".14"/></g>)}
        <circle cx="130" cy="72" r="16" fill="currentColor"/><path d="M123 72l5 5 8-10" stroke="var(--arp-art-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      </> : kind === "invoice" ? <>
        <rect x="44" y="27" width="78" height="112" rx="9" transform="rotate(8 44 27)" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeOpacity=".30"/>
        <rect x="31" y="19" width="78" height="113" rx="9" fill="var(--arp-card)" stroke="currentColor" strokeWidth="1.5"/>
        <rect x="43" y="32" width="25" height="5" rx="2.5" fill="currentColor"/><rect x="43" y="45" width="52" height="4" rx="2" fill="currentColor" fillOpacity=".28"/>
        {[60,72,84,96].map(y=><g key={y}><path d={`M43 ${y}h31m10 0h11`} stroke="currentColor" strokeWidth="3" strokeOpacity=".32" strokeLinecap="round"/></g>)}
        <path d="M42 109h55" stroke="currentColor" strokeDasharray="3 4" strokeOpacity=".55"/>
        <circle cx="116" cy="116" r="20" fill="currentColor"/><path d="M107 116l6 6 11-15" stroke="var(--arp-art-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </> : kind === "dashboard" ? <>
        <rect x="15" y="25" width="130" height="108" rx="13" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".4"/>
        <rect x="15" y="25" width="130" height="22" rx="11" fill="currentColor" fillOpacity=".13"/><circle cx="26" cy="36" r="2.5" fill="currentColor"/><circle cx="34" cy="36" r="2.5" fill="currentColor" fillOpacity=".5"/>
        <rect x="26" y="57" width="35" height="23" rx="5" fill="currentColor" fillOpacity=".16"/><rect x="68" y="57" width="29" height="23" rx="5" fill="currentColor" fillOpacity=".1"/><rect x="104" y="57" width="29" height="23" rx="5" fill="currentColor" fillOpacity=".16"/>
        {[14,25,19,34,28].map((h,i)=><rect key={i} x={29+i*14} y={121-h} width="9" height={h} rx="3" fill="currentColor" fillOpacity={.45+i*.1}/>)}
        <circle cx="117" cy="104" r="15" stroke="currentColor" strokeOpacity=".18" strokeWidth="6"/><path d="M117 89a15 15 0 0 1 15 15h-15" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/>
      </> : kind === "mail" || kind === "support" ? <>
        <path d="M28 41h96a12 12 0 0 1 12 12v50a12 12 0 0 1-12 12H28a12 12 0 0 1-12-12V53a12 12 0 0 1 12-12Z" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" />
        <path d="m19 48 48 37a16 16 0 0 0 19 0l47-37M20 110l35-30m78 30L100 80" stroke="currentColor" strokeWidth="2" strokeOpacity=".45" strokeLinecap="round"/>
        <rect x="94" y="93" width="46" height="37" rx="11" fill="currentColor"/><path d="M105 109h23M105 116h16" stroke="var(--arp-art-ink)" strokeWidth="2.5" strokeLinecap="round"/>
      </> : kind === "guide" ? <>
        <path d="M80 45Q52 23 18 37v84q33-17 62 9 29-26 62-9V37Q108 23 80 45Z" fill="var(--arp-card)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M80 45v84M30 54q19-6 37 5m-37 8q19-6 37 5m-37 8q19-6 37 5m26-26q18-11 37-5m-37 18q18-11 37-5m-37 18q18-11 37-5" stroke="currentColor" strokeOpacity=".42" strokeWidth="2.5" strokeLinecap="round"/>
        <circle cx="123" cy="115" r="15" fill="currentColor"/><path d="m117 115 4 4 8-9" stroke="var(--arp-art-ink)" strokeWidth="2.5" strokeLinecap="round"/>
      </> : kind === "question" ? <>
        <rect x="20" y="29" width="101" height="77" rx="14" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".4"/><path d="m39 106 0 13 17-13" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".4"/>
        <path d="M52 56c0-15 29-15 29 0 0 11-14 12-14 20" stroke="currentColor" strokeWidth="6" strokeLinecap="round"/><circle cx="67" cy="87" r="3.8" fill="currentColor"/>
        <rect x="92" y="85" width="48" height="34" rx="11" fill="currentColor"/><path d="M103 97h25M103 105h18" stroke="var(--arp-art-ink)" strokeWidth="2.5" strokeLinecap="round"/>
      </> : <>
        <rect x="17" y="30" width="126" height="101" rx="13" fill="var(--arp-card)" stroke="currentColor" strokeOpacity=".4"/>
        {[48,74,100].map((y,i)=><g key={y}><rect x="29" y={y} width="44" height="5" rx="2.5" fill="currentColor" fillOpacity={i===1?".24":".42"}/><rect x="92" y={y-5} width="36" height="15" rx="8" fill="currentColor" fillOpacity={i===1?".18":".8"}/><circle cx={i===1?99:121} cy={y+2.5} r="5" fill="var(--arp-card)"/></g>)}
      </>}
    </svg>
    <span className="arp-art-icon"><Icon size={19}/></span>
  </div>;
}

function PageFrame({ title, kicker, lead, art, Icon, children }) {

  const { t } = useLanguage();
  return <div className="al-home arp-page min-h-screen w-full" data-resource={art}>
    <LandingNavbar/>
    <main id="main-content">
      <section className="arp-hero">
        <div className="arp-shell arp-hero-grid">
          <div><Link className="arp-breadcrumb" to="/">{t("Home")} / <span>{t(kicker)}</span></Link><p className="arp-kicker"><Icon size={15}/>{t(kicker)}</p><h1>{t(title)}</h1><p className="arp-lead">{t(lead)}</p></div>
          <Art kind={art} Icon={Icon} hero/>
        </div>
      </section>
      <div className="jv-resource-directory"><nav className="arp-shell" aria-label={t("Company & Help")}>{[["About","/about","water"],["Contact","/contact","mail"],["Help Center","/help","question"],["Business Guides","/guides","guide"]].map(([name,path,key])=><Link key={path} className="jv-resource-tab" aria-current={art===key?"page":undefined} to={path}>{t(name)}<ArrowRight size={15}/></Link>)}</nav></div>
      {children}
    </main>
    <LandingFooter/>
  </div>;
}
function Section({ title, subtitle, tone = "plain", children, id }) {
  const { t } = useLanguage();
  return <section className={"arp-section arp-section--" + tone} id={id}><div className="arp-shell"><header className="arp-section-heading min-w-0"><h2>{t(title)}</h2>{subtitle && <p>{t(subtitle)}</p>}</header>{children}</div></section>;
}
function ResourceCard({ icon: Icon, art, title, body, to, action }) {
  const { t } = useLanguage();
  return <article className="arp-card relative min-w-0 overflow-hidden"><div className="arp-card-icon"><Icon size={19}/></div><div className="arp-card-copy min-w-0"><h3>{t(title)}</h3><p>{t(body)}</p>{to && <Link className="arp-link" to={to}>{t(action)} <ArrowRight size={15}/></Link>}</div><Art kind={art} Icon={Icon}/></article>;
}
function EndPanel({ title, body, to, action, secondaryTo, secondaryAction }) {
  const { t } = useLanguage();
  return <section className="arp-section arp-section--plain"><div className="arp-shell"><div className="arp-end"><div><p className="arp-kicker"><Droplets size={16}/> {t("JalVyapar")}</p><h2>{t(title)}</h2><p>{t(body)}</p></div><div className="arp-actions"><Link className="al-button primary" to={to}>{t(action)} <ArrowRight size={17}/></Link>{secondaryTo && <Link className="al-button secondary" to={secondaryTo}>{t(secondaryAction)}</Link>}</div></div></div></section>;
}

export function AboutPage() {
  const { t } = useLanguage();
  return <PageFrame title="About JalVyapar" kicker="About" lead="A business management workspace built around the real daily needs of water suppliers and water delivery teams." art="water" Icon={Droplets}>
    <Section title="Business records, not scattered registers" subtitle="JalVyapar brings everyday water supply operations into one organised workspace.">
      <div className="arp-story">
        <div className="arp-story-copy"><h3>{t("Designed around water delivery businesses")}</h3><p>{t("From customer profiles and daily delivery entries to empty jars, billing, collections and operating expenses, water businesses need records that connect to each other.")}</p><p>{t("JalVyapar is a business software platform that helps organise those activities. The public website explains the product; the account workspace is where business records are maintained.")}</p><Link to="/how-it-works" className="arp-link">{t("See how it works")} <ArrowRight size={15}/></Link></div>
        <Art kind="dashboard" Icon={LayoutDashboard} hero/>
      </div>
    </Section>
    <Section title="What the workspace brings together" subtitle="Explore the tools available for water jar, bottle, can and other water product businesses." tone="blue"><div className="arp-grid grid gap-3 min-w-0">{topics.map(topic=><ResourceCard key={topic.title} {...topic}/>)}</div></Section>
    <Section title="Explore before you decide" subtitle="Get a better feel for what JalVyapar offers and find the plan that suits your needs.">
      <div className="arp-grid grid gap-3 min-w-0">
        <ResourceCard icon={LayoutDashboard} art="dashboard" title="Dashboard Preview" body="Look around the illustrative customer, delivery and inventory views." to="/dashboard-preview" action="Explore dashboard preview"/>
        <ResourceCard icon={BookOpen} art="guide" title="Business Guides" body="Find practical ways to organise your everyday water business records." to="/guides" action="Read business guides"/>
        <ResourceCard icon={CircleHelp} art="question" title="Help Center" body="Find answers to frequently asked questions about the workspace." to="/help" action="Explore help"/>
      </div>
    </Section>
    <EndPanel title="Find the right plan for your business" body="Review current features, plan limits and available pricing before joining." to="/pricing" action="View pricing" secondaryTo="/signup" secondaryAction="Create account"/>
  </PageFrame>;
}

export function ContactPage() {
  const { t } = useLanguage();
  const mailHref = "mailto:" + supportEmail;
  return <PageFrame title="Get in touch with JalVyapar" kicker="Contact & Support" lead="Have a question about the product or need help with your workspace? Use the available support channel below." art="mail" Icon={Headphones}>
    <Section title="Contact channel" subtitle="Contact the team directly using the published email address." tone="blue">
      <div className="arp-contact">
        <div><span className="arp-contact-label"><Mail size={17}/> {t("Email Support")}</span><h3><a href={mailHref}>{supportEmail}</a></h3><p>{t("Product enquiries and assistance")}</p><a className="al-button primary" href={mailHref}>{t("Compose email")} <ArrowUpRight size={16}/></a><p className="arp-note">{t("Opens your email application. No message is sent automatically.")}</p></div>
        <Art kind="mail" Icon={Mail} hero/>
      </div>
    </Section>
    <Section title="What can we help with?" subtitle="Choose a starting point for your question or look at the relevant product information.">
      <div className="arp-grid grid gap-3 min-w-0">
        <ResourceCard icon={Globe} art="dashboard" title="Product enquiries" body="Learn about the software and available business features before creating an account." to="/features" action="Explore all features"/>
        <ResourceCard icon={CreditCard} art="invoice" title="Subscription & pricing" body="Compare available plans, customer limits and features on the pricing page." to="/pricing" action="View pricing"/>
        <ResourceCard icon={CircleHelp} art="question" title="Account & technical help" body="Find answers to common account and workspace questions." to="/help" action="Explore help"/>
      </div>
    </Section>
    <Section title="Before writing to support" subtitle="A clear description can help the team understand your enquiry." tone="teal">
      <div className="arp-story arp-story--tips"><div><h3>{t("Include relevant details")}</h3><ul className="arp-checklist">{["The feature or page you are using.", "A short description of what you expected and what happened.", "Any error message shown, without sensitive account or customer information.", "Never share your password, one-time code or payment credentials."].map(item=><li key={item}><ClipboardCheck size={17}/>{t(item)}</li>)}</ul></div><Art kind="support" Icon={ShieldCheck} hero/></div>
    </Section>
    <EndPanel title="Looking for an answer right now?" body="Explore the public frequently asked questions and practical business guides." to="/help" action="Help Center" secondaryTo="/guides" secondaryAction="Business Guides"/>
  </PageFrame>;
}

export function HelpCenterPage() {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(faqs.map(faq=>faq.category))];
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return faqs.filter(faq=>(!category || faq.category===category) && (!term || [faq.q,faq.a,faq.category,t(faq.q),t(faq.a),t(faq.category)].join(" ").toLowerCase().includes(term)));
  }, [query,category,t]);

  return <PageFrame title="JalVyapar Help Center" kicker="Help Center" lead="Find practical answers about the water business workspace, getting started, daily entries, billing and account support." art="question" Icon={CircleHelp}>
    <Section title="Find an answer" subtitle="Search the questions below or select a category." tone="blue">
      <div className="arp-search"><div className="arp-search-field"><Search size={19}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={t("Search questions")} placeholder={t("Search questions")}/>{query&&<button type="button" aria-label={t("Clear search")} onClick={()=>setQuery("")}><X size={18}/></button>}</div>
      <div className="arp-category-group" aria-label={t("Question categories")}>{[["","All"],...categories.map(c=>[c,c])].map(([value,label])=><button key={label} type="button" aria-pressed={category===value} className={category===value?"arp-chip arp-chip--active":"arp-chip"} onClick={()=>setCategory(value)}>{t(label)}</button>)}</div></div>
      <div className="arp-faq-list grid gap-3">
        {filtered.length ? filtered.map(faq=><details key={faq.q}><summary><span><small>{t(faq.category)}</small><strong>{t(faq.q)}</strong></span><ChevronDown size={20}/></summary><p>{t(faq.a)}</p><Link className="arp-link" to={faq.to}>{t(faq.action)} <ArrowRight size={15}/></Link></details>) : <div className="arp-empty" role="status"><Search size={25}/><h3>{t("No matching questions")}</h3><p>{t("Try another word or clear the search and category.")}</p><button type="button" className="al-button secondary" onClick={()=>{setQuery("");setCategory("");}}>{t("Clear filters")}</button></div>}
      </div>
    </Section>
    <Section title="More resources" subtitle="Explore product information, tools and business guidance." tone="plain"><div className="arp-grid grid gap-3 min-w-0">
      <ResourceCard icon={BookOpen} art="guide" title="Business Guides" body="Learn practical ways to organise your business records." to="/guides" action="Read business guides"/>
      <ResourceCard icon={Droplets} art="water" title="Tools & Resources" body="Explore water business calculators and their available inputs." to="/tools" action="Explore free tools"/>
      <ResourceCard icon={Headphones} art="support" title="Contact & Support" body="Use the published support channel if you still need assistance." to="/contact" action="Contact Us"/>
    </div></Section>
    <EndPanel title="Ready to review the product?" body="Explore the workspace preview and available features before joining." to="/dashboard-preview" action="Dashboard Preview" secondaryTo="/features" secondaryAction="Explore all features"/>
  </PageFrame>;
}

export function BusinessGuidesPage() {
  const { t } = useLanguage();
  return <PageFrame title="Guides for your water delivery business" kicker="Business Guides" lead="Practical checklists for organising customers, delivery work, container movements, billing and business reviews." art="guide" Icon={BookOpen}>
    <Section title="Choose a guide" subtitle="Each guide is a practical starting point. Available workflows may depend on your plan and account access." tone="blue">
      <nav aria-label={t("Business Guides")} className="arp-guide-nav">{guides.map(({id,title,icon:Icon})=><a href={"#guide-"+id} key={id}><Icon size={17}/>{t(title)} <ArrowRight size={14}/></a>)}</nav>
      <div className="arp-guide-list">{guides.map(({id,title,body,steps,to,action,art,icon:Icon},index)=><article id={"guide-"+id} className="arp-guide" key={id}><div className="arp-guide-title"><span className="arp-guide-number">{String(index+1).padStart(2,"0")}</span><h3>{t(title)}</h3><p>{t(body)}</p><Art kind={art} Icon={Icon}/></div><ol>{steps.map(step=><li key={step}>{t(step)}</li>)}</ol><Link className="arp-link" to={to}>{t(action)} <ArrowRight size={15}/></Link></article>)}</div>
    </Section>
    <Section title="Useful calculators" subtitle="Explore the available calculators to estimate water-related values using your own inputs." tone="teal">
      <div className="arp-grid grid gap-3 min-w-0">
        <ResourceCard icon={Droplets} art="water" title="Home Water Expense" body="Review an estimated household water expense using quantity and price inputs." to="/tools/home-water-expense" action="Open calculator"/>
        <ResourceCard icon={CreditCard} art="invoice" title="Jar Delivery Profit" body="Compare estimated delivery revenue and expenses using your inputs." to="/tools/jar-delivery-profit" action="Open calculator"/>
        <ResourceCard icon={Droplets} art="settings" title="Water TDS & pH tools" body="Explore the available water reading tools and their explanations." to="/tools" action="Explore free tools"/>
      </div>
    </Section>
    <EndPanel title="Put the daily routine into one workspace" body="Review actual product features, plans and the dashboard preview." to="/features" action="Explore all features" secondaryTo="/pricing" secondaryAction="View pricing"/>
  </PageFrame>;
}

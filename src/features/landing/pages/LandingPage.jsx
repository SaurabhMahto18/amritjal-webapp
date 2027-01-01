import SoftwareSnapshot from "../components/SoftwareSnapshot";
import FeatureShowcase from "../components/FeatureShowcase";
import { ModuleStrip, WorkflowShowcase, AudienceShowcase, SolutionsShowcase, CalculatorShowcase, PricingPreview, FAQArt, CTAArt } from "../components/LandingIllustrations";
import LandingNavbar from "../../../components/landing/LandingNavbar";
import LandingFooter from "../../../components/landing/LandingFooter";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Box, CalendarDays, Check, ChevronDown, ClipboardList, CreditCard, Droplets, FileText, Globe, LayoutDashboard, Menu, Package, Settings, Truck, Users, Wallet, X } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import "../styles/landing-home.css";
import "../styles/landing-home-v3.css";
import "../styles/landing-signature.css";

const features = [
  [Truck, "Daily & bulk deliveries", "Record delivered and returned quantities, individual or bulk delivery entries, and monthly delivery cards.", "blue"],
  [Users, "Customers & groups", "Organize customer profiles, groups, assigned products, customer rates and account details.", "violet"],
  [Box, "Jar & inventory tracking", "Track filled and empty containers, custom product stock and warehouse movements.", "cyan"],
  [CreditCard, "Payments & ledger", "Keep customer payments, outstanding balances and account history in one place.", "green"],
  [FileText, "Billing & invoices", "Create customer invoices, view billing records and access available print layouts.", "amber"],
  [CalendarDays, "Event management", "Maintain event booking details and related records where the supported workflow is available.", "pink"],
  [ClipboardList, "Employee management", "Maintain employee profiles, attendance, salary and wallet records within employee details.", "violet"],
  [Wallet, "Expenses & reports", "Record expenses, review financial summaries and export supported reports to Excel or PDF.", "green"],
  [Settings, "Business settings", "Manage business preferences, language and appearance across your workspace.", "blue"]
];
const steps = [
  ["01", Users, "Set up your business", "After business approval, add customers, products, sizes and groups in your workspace."],
  ["02", Truck, "Record the daily work", "Log deliveries, jar returns, events and customer payments."],
  ["03", LayoutDashboard, "Review your business", "View stock, outstanding balances, invoices and reports."]
];
const faqs = [
  ["Who is JalVyapar for?", "JalVyapar is designed for RO water suppliers, jar, bottle and can delivery businesses, custom water products and water distribution operators."],
  ["Can I track empty jars and payments?", "Yes. The workspace includes jar management, delivery records, customer payments and ledger tools."],
  ["Can I manage multiple customers and delivery entries?", "Yes. Customer management, groups and daily or bulk delivery workflows are available. Plan limits may apply."],
  ["Does JalVyapar support different languages?", "The webapp supports eight languages, with light and dark appearance settings."],
  ["Where can I find pricing?", "View the current pricing page to compare available plans and the included features."]
];

function SectionIntro({ t, number, kicker, title, body, children }) {
  return <div className="jv-section-intro">
    <div className="jv-section-title min-w-0">
      <span className="jv-section-kicker"><span aria-hidden="true">{number}</span>{t(kicker)}</span>
      <h2>{t(title)}</h2>
    </div>
    <div className="jv-section-description min-w-0">
      {body && <p>{t(body)}</p>}
      {children}
    </div>
  </div>;
}

export default function LandingPage() {
  const { t } = useLanguage();
  return <div className="al-home jv-home-v3 jv-signature-home min-h-screen w-full">
    <a className="al-skip" href="#main-content">{t("Skip to content")}</a>
    <LandingNavbar />
    <main className="relative min-w-0" id="main-content">
      <section className="al-hero jv-hero" id="home">
        <div className="al-shell jv-hero-frame">
          <div className="jv-hero-orbits" aria-hidden="true"><i/><i/><i/></div>
          <div className="al-hero-copy jv-hero-copy">
            <span className="al-eyebrow jv-hero-badge"><Droplets size={16}/>{t("Built for Indian water suppliers")}</span>
            <h1>{t("Run your water delivery business.")} <span>{t("Simply.")}</span></h1>
            <p>{t("JalVyapar brings customers, water jar, bottle and can deliveries, custom products, billing and payments into one organized workspace.")}</p>
            <div className="al-actions jv-primary-actions">
              <Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={19}/></Link>
              <Link className="al-button secondary" to="/dashboard-preview"><LayoutDashboard size={17}/>{t("Explore dashboard")}</Link>
            </div>
            <div className="al-proof jv-hero-proof">{["Customer records","Daily delivery records","Jar tracking"].map(label=><span key={label}><Check size={14}/>{t(label)}</span>)}</div>
          </div>
          <div className="jv-hero-device">
            <div className="jv-device-label"><img src="/jalvyapar-mark.svg" alt="" width="33" height="33"/><span>{t("Dashboard Preview")}</span><span className="jv-device-dot" aria-hidden="true"/></div>
            <SoftwareSnapshot priority />
          </div>
        </div>
      </section>
      <div className="jv-module-band"><ModuleStrip t={t}/></div>

      <section id="features" className="al-shell al-section jv-feature-section">
        <SectionIntro t={t} number="01" kicker="ONE CONNECTED WORKSPACE" title="Everything your water business needs" body="From the first delivery to the monthly bill, keep the daily work connected. Availability depends on your account, plan and supported workflows.">
          <Link className="jv-section-link" to="/features">{t("Explore all features")}<ArrowUpRight size={17}/></Link>
        </SectionIntro>
        <FeatureShowcase features={features} t={t}/>
      </section>

      <section id="how-it-works" className="jv-workflow-wrap">
        <div className="al-shell al-section jv-workflow-panel">
          <div className="jv-workflow-lead min-w-0">
            <span className="jv-section-kicker"><span aria-hidden="true">02</span>{t("A SIMPLE DAILY WORKFLOW")}</span>
            <h2>{t("Start organized. Stay in control.")}</h2>
            <p>{t("Manage your operations in three practical steps.")}</p>
            <Link className="jv-section-link" to="/how-it-works">{t("See how it works")}<ArrowUpRight size={17}/></Link>
            <div className="jv-workflow-deco" aria-hidden="true"><img src="/jalvyapar-mark.svg" alt=""/><i/><i/></div>
          </div>
          <div className="jv-stream-stations"><svg className="jv-stream-circuit" viewBox="0 0 1000 280" preserveAspectRatio="none" aria-hidden="true"><path d="M0 160 C130 10 240 265 390 155 S650 15 760 115 S915 245 1000 135"/></svg><WorkflowShowcase steps={steps} t={t}/></div>
        </div>
      </section>

      <section id="who-its-for" className="al-shell al-section jv-audience-panel">
        <div className="jv-audience-copy min-w-0">
          <span className="jv-section-kicker"><span aria-hidden="true">03</span>{t("MADE FOR YOUR BUSINESS")}</span>
          <h2>{t("From local jar suppliers to growing distribution teams.")}</h2>
          <p>{t("Whether you serve homes, shops, offices or events, keep customers and returnable jars organized.")}</p>
        </div>
        <div className="jv-audience-orbit"><AudienceShowcase t={t}/><div className="jv-audience-hub" aria-hidden="true"><img src="/jalvyapar-mark.svg" alt="" width="51" height="51"/></div></div>
      </section>

      <section className="jv-solutions-wrap" id="solutions">
        <div className="al-shell al-section">
          <SectionIntro t={t} number="04" kicker="EXPLORE MORE SOLUTIONS" title="Find the right tools for your business"/>
          <SolutionsShowcase t={t}/>
        </div>
      </section>
      <section className="al-shell al-section jv-tools-section">
        <SectionIntro t={t} number="05" kicker="FREE BUSINESS TOOLS" title="Useful calculators for water businesses" body="Estimate expenses and profit or explore TDS and pH readings.">
          <Link to="/tools" className="jv-section-link">{t("Explore free tools")}<ArrowUpRight size={17}/></Link>
        </SectionIntro>
        <CalculatorShowcase t={t}/>
      </section>

      <section id="pricing" className="al-shell jv-pricing-wrap">
        <div className="al-pricing ali-pricing jv-pricing-panel"><div>
          <span className="jv-section-kicker"><span aria-hidden="true">06</span>{t("PLANS & PRICING")}</span>
          <h2>{t("Choose a plan for your business")}</h2>
          <p>{t("Compare the available plans, customer limits and included features before signing up.")}</p>
          <div className="al-actions"><Link className="al-button primary" to="/pricing">{t("View pricing")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/signup">{t("Create account")}</Link></div>
        </div><PricingPreview/></div>
      </section>

      <section id="faq" className="al-shell al-section al-faq jv-faq-section">
        <div className="jv-faq-lead">
          <span className="jv-section-kicker"><span aria-hidden="true">07</span>{t("QUESTIONS & ANSWERS")}</span>
          <h2>{t("Frequently asked questions")}</h2>
          <p>{t("Learn more before you get started.")}</p><FAQArt/>
          <Link className="jv-section-link" to="/help">{t("Help Center")}<ArrowUpRight size={17}/></Link>
        </div>
        <div className="al-faq-list">{faqs.map(([q,a],index)=><details key={q}>
          <summary><span className="jv-faq-number" aria-hidden="true">{String(index+1).padStart(2,"0")}</span><span>{t(q)}</span><ChevronDown size={18}/></summary>
          <p>{t(a)}{q==="Where can I find pricing?"&&<> <Link to="/pricing">{t("View pricing")}</Link></>}</p>
        </details>)}</div>
      </section>
      <section id="about" className="al-shell al-bottom jv-bottom-panel">
        <div><span className="al-kicker">{t("YOUR BUSINESS, BETTER ORGANIZED")}</span>
          <h2>{t("Every jar. Every delivery. Every payment.")}</h2>
          <p>{t("Give your water business a workspace designed around its daily needs.")}</p>
          <div className="al-actions"><Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/tools">{t("Explore free tools")}</Link></div>
        </div><svg className="jv-bottom-wave" viewBox="0 0 700 300" preserveAspectRatio="none" aria-hidden="true"><path d="M30 320 C210 30 310 315 700 35"/><path d="M45 330 C225 45 325 330 700 50"/><path d="M60 340 C240 60 340 345 700 65"/></svg><CTAArt/>
      </section>
    </main>
    <LandingFooter />
  </div>;
}

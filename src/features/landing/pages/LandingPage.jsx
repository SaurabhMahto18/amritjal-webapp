import SoftwareSnapshot from "../components/SoftwareSnapshot";
import FeatureShowcase from "../components/FeatureShowcase";
import { ModuleStrip, WorkflowShowcase, AudienceShowcase, SolutionsShowcase, CalculatorShowcase, PricingPreview, FAQArt, CTAArt } from "../components/LandingIllustrations";
import LandingNavbar from "../../../components/landing/LandingNavbar";
import LandingFooter from "../../../components/landing/LandingFooter";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Box, CalendarDays, Check, ChevronDown, ClipboardList, CreditCard, Droplets, FileText, Globe, LayoutDashboard, Menu, Package, Settings, Truck, Users, Wallet, X } from "lucide-react";
import { useLanguage } from "../../../i18n/LanguageProvider";
import "../styles/landing-home.css";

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
  ["Who is Amrit Jal for?", "Amrit Jal is designed for RO water suppliers, jar, bottle and can delivery businesses, custom water products and water distribution operators."],
  ["Can I track empty jars and payments?", "Yes. The workspace includes jar management, delivery records, customer payments and ledger tools."],
  ["Can I manage multiple customers and delivery entries?", "Yes. Customer management, groups and daily or bulk delivery workflows are available. Plan limits may apply."],
  ["Does Amrit Jal support different languages?", "The webapp offers English, Hindi and Hinglish, with light and dark appearance settings."],
  ["Where can I find pricing?", "View the current pricing page to compare available plans and the included features."]
];

export default function LandingPage() {
  const { t } = useLanguage();
  return <div className="al-home min-h-screen w-full">
    <a className="al-skip" href="#main-content">{t("Skip to content")}</a>
    <LandingNavbar />
    <main className="relative min-w-0" id="main-content">
      <section className="al-hero" id="home"><div className="al-shell al-hero-grid">
        <div className="al-hero-copy"><span className="al-eyebrow"><Droplets size={16}/>{t("Built for Indian water suppliers")}</span><h1>{t("Run your water delivery business.")} <span>{t("Simply.")}</span></h1>
          <p>{t("Amrit Jal brings customers, water jar, bottle and can deliveries, custom products, billing and payments into one organized workspace.")}</p>
          <div className="al-actions"><Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={19}/></Link><Link className="al-button secondary" to="/dashboard-preview"><LayoutDashboard size={17}/>{t("Explore dashboard")}</Link></div>
          <div className="al-proof">{["Customer records","Daily delivery records","Jar tracking"].map(label=><span key={label}><Check size={15}/>{t(label)}</span>)}</div>
        </div><SoftwareSnapshot priority />
      </div></section>
      <ModuleStrip t={t}/>
      <section id="features" className="al-section al-shell"><div className="al-section-head"><span className="al-kicker">{t("ONE CONNECTED WORKSPACE")}</span><h2>{t("Everything your water business needs")}</h2><p>{t("From the first delivery to the monthly bill, keep the daily work connected. Availability depends on your account, plan and supported workflows.")}</p></div>
        <FeatureShowcase features={features} t={t} /><div className="al-center"><Link className="al-text-link" to="/features">{t("Explore all features")}<ArrowRight size={17}/></Link></div>
      </section>
      <section id="how-it-works" className="al-workflow"><div className="al-shell al-section"><div className="al-section-head"><span className="al-kicker">{t("A SIMPLE DAILY WORKFLOW")}</span><h2>{t("Start organized. Stay in control.")}</h2><p>{t("Manage your operations in three practical steps.")}</p></div>
        <WorkflowShowcase steps={steps} t={t}/><div className="al-center"><Link className="al-text-link" to="/how-it-works">{t("See how it works")}<ArrowRight size={17}/></Link></div>
      </div></section>
      <section id="who-its-for" className="al-shell al-section al-audience"><div><span className="al-kicker">{t("MADE FOR YOUR BUSINESS")}</span><h2>{t("From local jar suppliers to growing distribution teams.")}</h2><p>{t("Whether you serve homes, shops, offices or events, keep customers and returnable jars organized.")}</p></div><AudienceShowcase t={t}/></section>
<section className="al-shell al-section" id="solutions"><div className="al-section-head"><span className="al-kicker">{t("EXPLORE MORE SOLUTIONS")}</span><h2>{t("Find the right tools for your business")}</h2></div><SolutionsShowcase t={t}/></section><section className="al-workflow"><div className="al-shell al-section"><div className="al-section-head"><span className="al-kicker">{t("FREE BUSINESS TOOLS")}</span><h2>{t("Useful calculators for water businesses")}</h2><p>{t("Estimate expenses and profit or explore TDS and pH readings.")}</p></div><CalculatorShowcase t={t}/><div className="al-center"><Link to="/tools" className="al-text-link">{t("Explore free tools")}<ArrowRight size={15}/></Link></div></div></section>
      <section id="pricing" className="al-shell"><div className="al-pricing ali-pricing"><div><span className="al-kicker">{t("PLANS & PRICING")}</span><h2>{t("Choose a plan for your business")}</h2><p>{t("Compare the available plans, customer limits and included features before signing up.")}</p><div className="al-actions"><Link className="al-button primary" to="/pricing">{t("View pricing")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/signup">{t("Create account")}</Link></div></div><PricingPreview/></div></section>
      <section id="faq" className="al-shell al-section al-faq"><div><span className="al-kicker">{t("QUESTIONS & ANSWERS")}</span><h2>{t("Frequently asked questions")}</h2><p>{t("Learn more before you get started.")}</p><FAQArt/></div><div className="al-faq-list">{faqs.map(([q,a])=><details key={q}><summary>{t(q)}<ChevronDown size={18}/></summary><p>{t(a)}{q==="Where can I find pricing?"&&<> <Link to="/pricing">{t("View pricing")}</Link></>}</p></details>)}</div></section>
      <section id="about" className="al-shell al-bottom"><div><span className="al-kicker">{t("YOUR BUSINESS, BETTER ORGANIZED")}</span><h2>{t("Every jar. Every delivery. Every payment.")}</h2><p>{t("Give your water business a workspace designed around its daily needs.")}</p><div className="al-actions"><Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/tools">{t("Explore free tools")}</Link></div></div><CTAArt/></section>
    </main>
    <LandingFooter />
  </div>;
}

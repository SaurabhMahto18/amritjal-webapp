import { Link } from "react-router-dom";
import { ArrowRight, Box, CreditCard, Droplets, LayoutDashboard, Truck, Users, Check, ChevronDown, Smartphone, Monitor } from "lucide-react";
import { useLanguage } from "../../../../i18n/LanguageProvider";
import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";
import SoftwareSnapshot from "../../components/SoftwareSnapshot";
import FeatureShowcase from "../../components/FeatureShowcase";
import { ModuleStrip, WorkflowShowcase, FAQArt, CTAArt } from "../../components/LandingIllustrations";
import "../../styles/landing-home.css";
import "../../styles/dashboard-preview.css";

const features=[
  [Truck,"Delivery Visibility","Review delivery activity and keep track of your daily water jar distribution records.","blue"],
  [Users,"Business at a Glance","Review the business dashboard summary, then use customer, delivery, payment and inventory pages to view details.","violet"],
  [Box,"Inventory Tracking","Monitor jar-related records and understand the movement of jars in your business.","cyan"],
  [CreditCard,"Payment Overview","Keep payment records organized and review customer balances and collections.","green"]
];
const steps=[
  ["01",Users,"Set up your business","After business approval, add customers, products, sizes and groups in your workspace."],
  ["02",Truck,"Record the daily work","Log deliveries, jar returns, events and customer payments."],
  ["03",LayoutDashboard,"Review your business","View stock, outstanding balances, invoices and reports."]
];
const faqs=[
 ["Is this a live dashboard?","This page shows the real application interface with illustrative sample records, not live account information. Your own figures and available modules depend on your account and plan."],
 ["What information can I manage from the dashboard?","The dashboard summarizes business activity. Use the workspace pages for customer records, deliveries, jar inventory, payments, invoices, expenses and supported reports. Availability depends on your plan and account."],
 ["Can I manage daily deliveries?","Yes. Amrit Jal provides delivery management functionality to help you maintain and review daily delivery records."],
 ["Can I track payments and outstanding balances?","You can maintain payment records and monitor customer balances through the available payment management functionality."]
];

export default function DashboardPreviewPage(){
 const {t}=useLanguage();
 return <div className="al-home min-h-screen w-full adp-page">
 <LandingNavbar/>
 <main className="relative min-w-0" id="main-content">
  <section className="al-hero adp-hero"><div className="al-shell adp-hero-inner">
    <div className="al-hero-copy adp-heading"><span className="al-eyebrow"><Droplets size={16}/>{t("Dashboard Preview")}</span>
    <h1>{t("Your Entire")} <span>{t("Water Business.")}</span> {t("One Dashboard.")}</h1>
    <p>{t("A clear view of your customers, deliveries, jar inventory and payments. Explore how Amrit Jal brings your water delivery business records together.")}</p>
    <div className="al-actions"><Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/features">{t("Explore all features")}</Link></div></div>
    <SoftwareSnapshot priority/>
   </div></section>
   <ModuleStrip t={t}/>
   <section className="al-shell al-section adp-capabilities"><div className="al-section-head"><span className="al-kicker">{t("Dashboard capabilities")}</span><h2>{t("Everything important,")} {t("within your reach.")}</h2></div><FeatureShowcase features={features} t={t}/></section>
   <section className="al-workflow"><div className="al-shell al-section"><div className="al-section-head"><span className="al-kicker">{t("A SIMPLE DAILY WORKFLOW")}</span><h2>{t("From daily activity")} {t("to business clarity.")}</h2></div><WorkflowShowcase steps={steps} t={t}/><div className="al-center"><Link className="al-text-link" to="/how-it-works">{t("See how it works")}<ArrowRight size={17}/></Link></div></div></section>
   <section className="al-shell al-section al-faq"><div><span className="al-kicker">{t("Need to know more?")}</span><h2>{t("Dashboard Preview FAQs")}</h2><p>{t("Understand what the dashboard preview shows and how Amrit Jal supports your business workflow.")}</p><FAQArt/></div><div className="al-faq-list">{faqs.map(([q,a])=><details key={q}><summary>{t(q)}<ChevronDown size={18}/></summary><p>{t(a)}</p></details>)}</div></section>
   <section className="al-shell al-bottom"><div><span className="al-kicker">{t("YOUR BUSINESS, BETTER ORGANIZED")}</span><h2>{t("Bring Your Water Business Together.")}</h2><p>{t("Give your water business a workspace designed around its daily needs.")}</p><div className="al-actions"><Link className="al-button primary" to="/signup">{t("Get started")}<ArrowRight size={18}/></Link><Link className="al-button secondary" to="/pricing">{t("View pricing")}</Link></div></div><CTAArt/></section>
 </main><LandingFooter/></div>
}

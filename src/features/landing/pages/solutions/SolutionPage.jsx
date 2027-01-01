import SubpageIllustration from "../../components/SubpageIllustration";
import { CTAArt } from "../../components/LandingIllustrations";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Box, CalendarDays, Check, ClipboardList, CreditCard, Droplets, FileText, LayoutDashboard, Truck, Users, Wallet } from "lucide-react";
import { useLanguage } from "../../../../i18n/LanguageProvider";
import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";
import "../../styles/landing-home.css";

export const solutions = {
  suppliers: { icon: Droplets, label: "Water jar & bottle suppliers", title: "Manage every water product in one workspace", description: "Organize jar, bottle, can and custom-size products, customer records, returnable stock and regular deliveries.", features: [
    [Box, "Product catalog", "Create products for the water sizes and types you sell."],
    [Users, "Customer-specific products", "Assign products and rates to customer accounts."],
    [Truck, "Delivery and return records", "Record delivered quantities and returned containers."],
    [Wallet, "Payment history", "Review payments and outstanding customer balances."]
  ] },
  distribution: { icon: Box, label: "Water distribution", title: "Keep your warehouse and delivery business connected", description: "Manage products, inventory, jar movements, customer groups and the people handling your daily operations.", features: [
    [Box, "Warehouse stock", "Review available product stock and track container movements."],
    [Truck, "Delivery workflow", "Use the daily and bulk delivery workspaces; a separate load/unload module is not yet available."],
    [Users, "Employee records", "Maintain employee profiles, attendance and salary or wallet entries from employee details."],
    [CalendarDays, "Event orders", "Maintain event booking details and related records where the supported workflow is available."]
  ] },
  delivery: { icon: Truck, label: "Delivery management", title: "Record daily deliveries with less manual tracking", description: "Keep customer deliveries, bulk entries, jar returns and monthly delivery records in one connected workflow.", features: [
    [Truck, "Daily delivery", "Record a customer delivery and quantities using available products."],
    [ClipboardList, "Bulk delivery", "Enter multiple customer delivery records from the bulk workspace."],
    [Box, "Returnable containers", "Track delivered and returned jars through jar management."],
    [CalendarDays, "Monthly delivery card", "Review customer daily entries by month."]
  ] },
  billing: { icon: FileText, label: "Billing & invoices", title: "Keep billing and payment records organized", description: "Maintain customer invoices, payment records, account balances, expense entries and financial reports in one workspace.", features: [
    [FileText, "Customer invoices", "Create and view invoices with available print layouts."],
    [CreditCard, "Customer payments", "Record payments and review payment history."],
    [Wallet, "Customer ledger", "View customer account balances and transaction records."],
    [LayoutDashboard, "Financial reports", "Review expenses and export supported reports to Excel or PDF."]
  ] },
  customers: { icon: Users, label: "Customer management", title: "Give every customer a complete account", description: "Keep customer profiles, groups, assigned products, pricing and delivery and payment history easy to find.", features: [
    [Users, "Customer profiles", "Maintain contact details, customer settings and CSV or JSON customer imports."],
    [Box, "Assigned products", "Manage customer product selections, rates and default quantities."],
    [ClipboardList, "Customer groups", "Organize customers into groups for easier management."],
    [Wallet, "Account history", "Review payments, invoices, deliveries and ledger records."]
  ] }
};
const links = [
  ["suppliers", "/solutions/water-jar-suppliers"],
  ["distribution", "/solutions/water-distribution"],
  ["delivery", "/solutions/delivery-management"],
  ["billing", "/solutions/billing-invoices"],
  ["customers", "/solutions/customer-management"]
];
export default function SolutionPage({ kind }) {
  const { t } = useLanguage();
  const item = solutions[kind];
  const Icon = item.icon;
  return <div className="al-home min-h-screen w-full jv-solution-page" data-solution={kind}>
    <LandingNavbar />
    <main className="relative min-w-0"><section className="al-hero al-solution-hero ap-solution-hero"><div className="al-shell al-hero-grid"><div className="al-hero-copy"><Link to="/" className="al-text-link"><ArrowLeft size={17}/>{t("Back to home")}</Link><div className="al-solution-kicker"><span className="al-eyebrow"><Icon size={15}/>{t(item.label)}</span></div><h1>{t(item.title)}</h1><p>{t(item.description)}</p><div className="al-actions"><Link to="/signup" className="al-button primary">{t("Get started")}<ArrowRight size={18}/></Link><Link to="/dashboard-preview" className="al-button secondary">{t("Explore dashboard")}</Link></div></div><div className="al-solution-demo"><span className="al-icon cyan"><Icon size={28}/></span><h2>{t(item.label)}</h2><SubpageIllustration kind={({suppliers:"water",distribution:"distribution",delivery:"delivery",billing:"invoice",customers:"customer"})[kind]}/>{item.features.map(([FeatureIcon,title])=><div className="al-solution-row" key={title}><FeatureIcon size={20}/><strong>{t(title)}</strong><Check size={15}/></div>)}<p>{t("Illustrative preview of workspace modules. Availability depends on account access, plan and supported workflows.")}</p></div></div></section>
    <section className="al-shell al-section"><div className="al-section-head"><span className="al-kicker">{t("ONE CONNECTED WORKSPACE")}</span><h2>{t("Tools for your daily operations")}</h2></div><div className="ap-solution-features">{item.features.map(([FeatureIcon,title,desc],i)=><article className="al-feature" key={title}><span className={"al-icon "+["blue","cyan","green","violet"][i]}><FeatureIcon size={23}/></span><h3>{t(title)}</h3><p>{t(desc)}</p><SubpageIllustration kind={["setup","customer","delivery","reports"][i]}/></article>)}</div></section>
    <section className="al-shell al-section"><div className="al-section-head"><span className="al-kicker">{t("EXPLORE MORE SOLUTIONS")}</span><h2>{t("Find the right tools for your business")}</h2></div><div className="al-steps">{links.filter(([key])=>key!==kind).map(([key,href])=><Link key={key} to={href} className="al-feature"><span className="al-icon cyan">{(() => { const ItemIcon=solutions[key].icon; return <ItemIcon size={22}/>; })()}</span><SubpageIllustration compact kind={({suppliers:"water",distribution:"distribution",delivery:"delivery",billing:"invoice",customers:"customer"})[key]}/><h3>{t(solutions[key].label)}</h3><span className="al-text-link">{t("Learn more")}<ArrowRight size={15}/></span></Link>)}</div></section>
    <section className="al-shell al-bottom"><h2>{t("Choose a plan for your business")}</h2><p>{t("Compare the available plans, customer limits and included features before signing up.")}</p><div className="al-actions"><Link to="/pricing" className="al-button primary">{t("View pricing")}<ArrowRight size={17}/></Link><Link to="/signup" className="al-button secondary">{t("Create account")}</Link></div><CTAArt/></section></main>
    <LandingFooter />
  </div>;
}

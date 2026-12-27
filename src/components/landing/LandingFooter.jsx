import { ArrowRight, Building2, Calculator, Globe, LayoutDashboard, LifeBuoy, ShieldCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageProvider";
import { LandingBrand } from "./LandingNavbar";
import "../../features/landing/styles/landing-home.css";
import "../../features/landing/styles/public-footer.css";

const groups=[
 {title:"Product",Icon:LayoutDashboard,tone:"blue",links:[
  ["Features","/features"],["How It Works","/how-it-works"],["Dashboard Preview","/dashboard-preview"],["Pricing","/pricing"],["FAQ","/#faq"]
 ]},
 {title:"Solutions",Icon:Building2,tone:"cyan",links:[
  ["Water jar & bottle suppliers","/solutions/water-jar-suppliers"],["Water distribution","/solutions/water-distribution"],["Delivery management","/solutions/delivery-management"],["Billing & invoices","/solutions/billing-invoices"],["Customer management","/solutions/customer-management"]
 ]},
 {title:"Free Tools",Icon:Calculator,tone:"green",links:[
  ["Tools & Resources","/tools"],["Home Water Expense Calculator","/tools/home-water-expense"],["Water Jar Delivery Profit Calculator","/tools/jar-delivery-profit"],["Water TDS Calculator","/tools/tds-calculator"],["Water pH Calculator","/tools/water-ph-calculator"]
 ]},
 {title:"Company & Help",Icon:LifeBuoy,tone:"violet",links:[
  ["About","/about"],["Contact","/contact"],["Help Center","/help"],["Business Guides","/guides"]
 ]},
 {title:"Legal",Icon:ShieldCheck,tone:"amber",links:[
  ["Privacy Policy","/privacy-policy"],["Terms & Conditions","/terms"],["Cancellation & Refund Policy","/refund-cancellation-policy"],["Cookie Policy","/cookie-policy"],["Acceptable Use Policy","/acceptable-use-policy"],["Account & Data Deletion","/account-deletion"]
 ]}
];

export default function LandingFooter(){
 const {t}=useLanguage();const {pathname}=useLocation();const isHome=pathname==="/";
 return <footer className="al-footer al-public-chrome al-directory-footer" id="contact">
  <div className="al-shell">
   <div className="al-footer-brand-row flex flex-wrap items-center justify-between gap-4">
    <div className="flex flex-wrap items-center gap-4 min-w-0"><LandingBrand/><p>{t("Water jar, bottle and can delivery management software.")}</p></div>
    <div className="al-footer-actions flex items-center gap-2 flex-wrap"><Link className="al-button secondary" to="/login">{t("Business Login")}</Link><Link className="al-button secondary" to="/customer/login">{t("Customer Login")}</Link><Link className="al-button primary" to="/signup">{t("Create account")}<ArrowRight size={16}/></Link></div>
   </div>
   <div className="al-footer-categories grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-6">
    {groups.map(({title,Icon,tone,links})=><nav className={"al-footer-category al-footer-category-"+tone+" min-w-0"} key={title} aria-label={t(title)}>
      <h3 className="al-footer-category-title flex items-center gap-2"><span className="al-footer-category-icon grid place-items-center shrink-0"><Icon size={16} aria-hidden="true"/></span>{t(title)}</h3>
      <ul className="grid gap-2">{links.map(([label,url])=><li key={url}>{url.includes("#")?<a href={isHome?url.slice(1):url}>{t(label)}</a>:<Link to={url} aria-current={pathname===url?"page":undefined}>{t(label)}</Link>}</li>)}</ul>
    </nav>)}
   </div>
   <div className="al-footer-bottom"><span>&copy; {new Date().getFullYear()} Amrit Jal</span><span><Globe size={15} aria-hidden="true"/>{t("Made for Indian water businesses")}</span></div>
  </div>
 </footer>;
}

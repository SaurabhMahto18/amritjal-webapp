import { useState } from "react";
import { ArrowRight, ArrowUpRight, Building2, Calculator, ChevronDown, Globe, LayoutDashboard, LifeBuoy, Mail, ShieldCheck } from "lucide-react";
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
 const {t}=useLanguage();const {pathname}=useLocation();const isHome=pathname==="/";const [expanded,setExpanded]=useState({});
 return <footer className="al-footer al-public-chrome al-directory-footer" id="contact">
  <div className="al-shell">
   <div className="al-footer-brand-row flex flex-wrap items-center justify-between gap-4">
    <div className="jv-footer-identity"><LandingBrand/><div className="jv-footer-note"><strong>{t("Made for Indian water businesses")}</strong><p>{t("Water jar, bottle and can delivery management software.")}</p></div></div>
    <div className="al-footer-actions flex items-center gap-2 flex-wrap"><Link className="al-button secondary" to="/login">{t("Business Login")}</Link><Link className="al-button secondary" to="/customer/login">{t("Customer Login")}</Link><Link className="al-button primary" to="/signup">{t("Create account")}<ArrowRight size={16}/></Link></div>
   </div>
   <div className="al-footer-categories grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-6">
    {groups.map(({title,Icon,tone,links})=><nav className={"al-footer-category al-footer-category-"+tone+" min-w-0"} key={title} aria-label={t(title)}>
      <h3 className="al-footer-category-title"><span className="jv-footer-desktop-title"><span className="al-footer-category-icon"><Icon size={16} aria-hidden="true"/></span>{t(title)}</span><button type="button" className="jv-footer-disclosure" aria-expanded={Boolean(expanded[tone])} aria-controls={"jv-footer-links-"+tone} onClick={()=>setExpanded(prev=>({...prev,[tone]:!prev[tone]}))}><span className="al-footer-category-icon"><Icon size={16} aria-hidden="true"/></span><span>{t(title)}</span><ChevronDown size={16} aria-hidden="true"/></button></h3>
      <ul id={"jv-footer-links-"+tone} className={"grid gap-2 "+(expanded[tone]?"jv-footer-expanded":"jv-footer-collapsed")}>{links.map(([label,url])=><li key={url}>{url.includes("#")?<a href={isHome?url.slice(1):url}><span>{t(label)}</span><ArrowUpRight size={12} aria-hidden="true"/></a>:<Link to={url} aria-current={pathname===url?"page":undefined}><span>{t(label)}</span><ArrowUpRight size={12} aria-hidden="true"/></Link>}</li>)}</ul>
    </nav>)}
   </div>
   <div className="al-footer-bottom"><span>&copy; {new Date().getFullYear()} JalVyapar by Amrit Jal</span><div className="jv-footer-help"><span><Globe size={15} aria-hidden="true"/>{t("Made for Indian water businesses")}</span><a href="mailto:care.amritjal@gmail.com"><Mail size={14} aria-hidden="true"/>care.amritjal@gmail.com</a></div></div>
  </div>
 </footer>;
}

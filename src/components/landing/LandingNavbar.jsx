import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Building2, Calculator, ChevronDown, LayoutDashboard, LifeBuoy, Menu, UserRound, X } from "lucide-react";
import LanguageToggle from "../common/LanguageToggle";
import ThemeToggle from "../common/ThemeToggle";
import { BrandLogo, BRAND_LABEL } from "../common/BrandLogo";
import { useLanguage } from "../../i18n/LanguageProvider";
import "../../features/landing/styles/landing-home.css";
import "../../features/landing/styles/public-section-design.css";
import "../../features/landing/styles/public-header.css";
import "../../features/landing/styles/jalvyapar-public-pages.css";
import "../../features/landing/styles/public-editorial-motion.css";
import "../../features/landing/styles/company-legal-redesign.css";

const groups=[
 {label:"Product",Icon:LayoutDashboard,tone:"blue",links:[["Features","/features"],["How It Works","/how-it-works"],["Dashboard Preview","/dashboard-preview"]]},
 {label:"Solutions",Icon:Building2,tone:"cyan",links:[["Water jar & bottle suppliers","/solutions/water-jar-suppliers"],["Water distribution","/solutions/water-distribution"],["Delivery management","/solutions/delivery-management"],["Billing & invoices","/solutions/billing-invoices"],["Customer management","/solutions/customer-management"]]},
 {label:"Free Tools",Icon:Calculator,tone:"green",links:[["Tools & Resources","/tools"],["Home Water Expense Calculator","/tools/home-water-expense"],["Water Jar Delivery Profit Calculator","/tools/jar-delivery-profit"],["Water TDS Calculator","/tools/tds-calculator"],["Water pH Calculator","/tools/water-ph-calculator"]]},
 {label:"Resources",Icon:LifeBuoy,tone:"violet",links:[["About","/about"],["Contact","/contact"],["Help Center","/help"],["Business Guides","/guides"],["FAQ","/#faq"]]}
];

export function LandingBrand({onClick}){
 return <Link to="/" className="al-brand" aria-label={BRAND_LABEL} onClick={onClick}>
   <BrandLogo decorative/>
 </Link>;
}
function NavItem({entry,isHome,pathname,onClick}){
 const {t}=useLanguage();const [label,to]=entry;
 const children=<><span>{t(label)}</span><ArrowUpRight size={14} aria-hidden="true"/></>;
 if(to.includes("#"))return <a href={isHome?to.slice(1):to} onClick={onClick}>{children}</a>;
 return <Link to={to} onClick={onClick} aria-current={pathname===to?"page":undefined}>{children}</Link>;
}

export default function LandingNavbar(){
 const {t}=useLanguage();const {pathname,hash}=useLocation();
 const [mobileOpen,setMobileOpen]=useState(false);const [active,setActive]=useState(null);
 const header=useRef(null),toggle=useRef(null);const id=useId();
 const isHome=pathname==="/";
 const close=()=>{setMobileOpen(false);setActive(null)};
 useEffect(close,[pathname,hash]);
 useEffect(()=>{
  if(!mobileOpen&&active===null)return;
  const outside=e=>{if(!header.current?.contains(e.target))close()};
  const escape=e=>{if(e.key==="Escape"){if(mobileOpen)toggle.current?.focus();else header.current?.querySelector('[data-nav-trigger="'+active+'"]')?.focus();close();}};
  document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape)};
 },[mobileOpen,active]);
 return <header className="al-header al-public-chrome aj-public-header" ref={header}>
  <div className="al-shell al-nav flex items-center justify-between gap-3">
   <LandingBrand onClick={close}/>
   <nav className="al-nav-links aj-desktop-navigation" aria-label={t("Main navigation")}>
    {groups.slice(0,2).map(g=><div className="aj-navigation-group" key={g.label}>
      <button type="button" className="aj-nav-trigger" aria-expanded={active===g.label} aria-controls={id+g.tone} data-nav-trigger={g.label} data-current={g.links.some(([,to])=>to===pathname)} onClick={()=>setActive(active===g.label?null:g.label)}>{t(g.label)}<ChevronDown size={15}/></button>
      {active===g.label&&<div id={id+g.tone} className={"aj-dropdown aj-menu-"+g.tone} role="group" aria-label={t(g.label)}><div className="aj-dropdown-heading"><span className="aj-dropdown-icon"><g.Icon size={20}/></span><strong>{t(g.label)}</strong></div><div className="aj-dropdown-links">{g.links.map(entry=><NavItem key={entry[1]} {...{entry,isHome,pathname,onClick:close}}/>)}</div></div>}
    </div>)}
    <Link to="/pricing" className="aj-nav-trigger aj-nav-link" aria-current={pathname==="/pricing"?"page":undefined} onClick={close}>{t("Pricing")}</Link>
    {groups.slice(2).map(g=><div className="aj-navigation-group" key={g.label}>
      <button type="button" className="aj-nav-trigger" aria-expanded={active===g.label} aria-controls={id+g.tone} data-nav-trigger={g.label} data-current={g.links.some(([,to])=>to===pathname)} onClick={()=>setActive(active===g.label?null:g.label)}>{t(g.label)}<ChevronDown size={15}/></button>
      {active===g.label&&<div id={id+g.tone} className={"aj-dropdown aj-menu-"+g.tone} role="group" aria-label={t(g.label)}><div className="aj-dropdown-heading"><span className="aj-dropdown-icon"><g.Icon size={20}/></span><strong>{t(g.label)}</strong></div><div className="aj-dropdown-links">{g.links.map(entry=><NavItem key={entry[1]} {...{entry,isHome,pathname,onClick:close}}/>)}</div></div>}
    </div>)}
   </nav>
   <div className="al-nav-actions aj-header-actions flex items-center gap-2">
    <div className="aj-utilities"><div className="al-nav-lang"><LanguageToggle compact/></div><ThemeToggle/></div>
    <Link className="aj-business-login al-signin" to="/login" onClick={close}><Building2 size={16}/><span>{t("Business Login")}</span></Link>
    <Link className="aj-customer-login" to="/customer/login" aria-label={t("Customer Login")} onClick={close}><UserRound size={16}/><span className="aj-customer-full">{t("Customer Login")}</span><span className="aj-customer-short">{t("Customer")}</span></Link>
    <Link className="al-button primary al-nav-start" to="/signup" onClick={close}>{t("Get started")}<ArrowRight size={16} aria-hidden="true"/></Link>
    <button ref={toggle} type="button" className="al-menu-toggle" aria-expanded={mobileOpen} aria-controls={id+"mobile"} aria-label={t(mobileOpen?"Close menu":"Open menu")} onClick={()=>{setActive(null);setMobileOpen(v=>!v)}}>{mobileOpen?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}</button>
   </div>
  </div>
  <nav id={id+"mobile"} hidden={!mobileOpen} className={mobileOpen?"al-mobile-nav al-mobile-nav-open aj-mobile-menu":"al-mobile-nav aj-mobile-menu"} aria-label={t("Main navigation")}>
   <div className="aj-mobile-auth grid grid-cols-2 gap-2"><Link className="al-button secondary" to="/login" onClick={close}><Building2 size={17}/>{t("Business Login")}</Link><Link className="al-button secondary" to="/customer/login" onClick={close}><UserRound size={17}/>{t("Customer Login")}</Link></div>
   {groups.map(g=><details className={"aj-mobile-category aj-menu-"+g.tone} key={g.label}><summary><span className="aj-dropdown-icon"><g.Icon size={18}/></span><strong>{t(g.label)}</strong><ChevronDown size={16}/></summary><div className="aj-dropdown-links">{g.links.map(entry=><NavItem key={entry[1]} {...{entry,isHome,pathname,onClick:close}}/>)}</div></details>)}
   <Link className="aj-mobile-pricing" to="/pricing" onClick={close}>{t("Pricing")}<ArrowUpRight size={15}/></Link>
   <LanguageToggle compact/>
   <Link className="al-button primary" to="/signup" onClick={close}>{t("Get started")}<ArrowRight size={15} aria-hidden="true"/></Link>
  </nav>
 </header>;
}

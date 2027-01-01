import { useRef } from "react";
import { BookOpen, ChevronDown, ArrowUpRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../../../i18n/LanguageProvider";

const policies=[["Privacy Policy","/privacy-policy"],["Terms & Conditions","/terms"],["Cancellation & Refund Policy","/refund-cancellation-policy"],["Cookie Policy","/cookie-policy"],["Acceptable Use Policy","/acceptable-use-policy"],["Account & Data Deletion","/account-deletion"]];

export default function LegalContents({sections,children}){
 const {t}=useLanguage();const {pathname}=useLocation();const mobile=useRef(null);
 const sectionLinks=sections.map((s,i)=><a key={i} href={"#policy-section-"+(i+1)} onClick={()=>{if(mobile.current)mobile.current.open=false}}><span className="jv-legal-index">{String(i+1).padStart(2,"0")}</span><span>{t(s.title.replace(/^\d+\.\s*/,""))}</span></a>);
 return <div className="jv-legal-reading">
   <aside className="jv-legal-sidebar">
     <nav className="jv-legal-desktop-toc" aria-label={t("Contents")}><h2><BookOpen size={18}/>{t("Contents")}</h2>{sectionLinks}</nav>
     <details ref={mobile} className="jv-legal-mobile-toc"><summary><BookOpen size={17}/><strong>{t("Contents")}</strong><ChevronDown size={16}/></summary><nav aria-label={t("Contents")}>{sectionLinks}</nav></details>
     <nav className="jv-legal-related" aria-label={t("Legal Information")}><h2>{t("Legal Information")}</h2>{policies.map(([label,path])=><Link key={path} to={path} aria-current={pathname===path?"page":undefined}>{t(label)}<ArrowUpRight size={13}/></Link>)}</nav>
   </aside>
   <div className="jv-legal-body">{children}</div>
 </div>;
}
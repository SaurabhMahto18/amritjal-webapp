import { ArrowLeft, Building2, LockKeyhole, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/LanguageProvider";
import LandingNavbar from "../../components/landing/LandingNavbar";
import LandingFooter from "../../components/landing/LandingFooter";

export default function CustomerAccessPage(){
 const {t}=useLanguage();
 return <div className="al-home min-h-screen w-full ap-public">
  <LandingNavbar/>
  <main className="relative min-w-0">
   <section className="ap-legal px-5 py-9 sm:px-8 sm:py-12 lg:px-10">
    <div className="mx-auto max-w-[1080px]">
     <div className="ap-legal-head text-center">
      <span className="al-icon cyan inline-flex mx-auto"><UserRound size={28}/></span>
      <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[#087E85]">{t("Customer account access")}</p>
      <h1 className="mt-3 text-[27px] font-bold text-[#173451] sm:text-[32px]">{t("Customer Login")}</h1>
      <p className="mt-4 max-w-xl mx-auto text-[14px] leading-7 text-[#405168]">{t("Customer web sign-in is not available yet.")}</p>
     </div>
     <div className="mt-6 rounded-xl border border-[#E2E8E8] bg-[#F7F8F5] p-5">
      <div className="flex gap-3 items-start"><LockKeyhole className="shrink-0 text-[#087E85]" size={23}/><div><h2 className="text-base font-bold text-[#173451]">{t("Continue via your water supplier")}</h2><p className="mt-2 text-sm leading-6 text-[#64748B]">{t("Please contact your water supplier for the account access method they provide. Do not enter or share your password on an unsupported page.")}</p></div></div>
     </div>
     <div className="mt-5 flex flex-wrap items-center gap-3 justify-center"><Link to="/contact" className="al-button primary">{t("Contact support")}</Link><Link to="/login" className="al-button secondary"><Building2 size={17}/>{t("Business Login")}</Link></div>
     <div className="mt-8 border-t border-[#E5E9ED] pt-5"><Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#087E85] hover:underline"><ArrowLeft size={16}/>{t("Back to Amrit Jal")}</Link></div>
    </div>
   </section>
  </main>
  <LandingFooter/>
 </div>;
}

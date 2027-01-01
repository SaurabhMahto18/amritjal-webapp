import {createContext,useContext,useEffect,useCallback,useMemo,useState} from "react";
import {Navigate,useLocation} from "react-router-dom";
import {LoaderCircle} from "lucide-react";
import {supabase} from "../../../lib/supabase/client";
import {useLanguage} from "../../../i18n/LanguageProvider";
import {resolveFeatureTier,canAccessFeature,canAccessDashboardTab,canAccessCustomerSection} from "./featureAccess";

const defaultAccess={tier:"restricted",loading:false,canAccess:path=>canAccessFeature("restricted",path),canTab:tab=>canAccessDashboardTab("restricted",tab),canSection:section=>canAccessCustomerSection("restricted",section)};
const FeatureContext=createContext(defaultAccess);
export const useFeatureAccess=()=>useContext(FeatureContext);

export default function FeatureAccessBoundary({businessId,children}){
  const {t}=useLanguage();
  const location=useLocation();
  const [state,setState]=useState({subscription:null,loading:true});
  const [revision,setRevision]=useState(0);
  const refresh=useCallback(()=>setRevision(value=>value+1),[]);
  useEffect(()=>{
    let active=true, sequence=0;
    const load=async()=>{
      const request=++sequence;
      try{
        const {data,error}=await supabase.from("business_subscriptions")
          .select("business_id,status,starts_at,ends_at,trial_ends_at,full_access_override,access_expires_at,subscription_plans(code)")
          .eq("business_id",businessId).maybeSingle();
        if(error)throw error;
        if(active&&request===sequence)setState({subscription:data?.business_id===businessId?data:null,loading:false});
      }catch{if(active&&request===sequence)setState({subscription:null,loading:false});}
    };
    load();
    const timer=window.setInterval(load,30000);
    window.addEventListener("focus",load);
    return()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",load);};
  },[businessId,revision]);
  const tier=resolveFeatureTier(state.subscription);
  const value=useMemo(()=>({tier,loading:state.loading,refresh,canAccess:path=>canAccessFeature(tier,path),canTab:tab=>canAccessDashboardTab(tier,tab),canSection:section=>canAccessCustomerSection(tier,section)}),[tier,state.loading,refresh]);
  if(!value.canAccess(location.pathname)){
    if(state.loading)return <main className="flex min-h-screen items-center justify-center gap-2 text-sm"><LoaderCircle className="animate-spin" size={20}/>{t("Checking plan.")}</main>;
    return <Navigate to="/subscription" replace state={{lockedFeature:location.pathname}}/>;
  }
  return <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>;
}
import { useLanguage } from "../../i18n/LanguageProvider";
import "./loading-state.css";

// Lightweight branded status; it exists only while a real request or lazy module is pending.
export default function LoadingState({message="Loading page",fullScreen=false,compact=false}){
  const {t}=useLanguage();
  return <div role="status" aria-live="polite" aria-busy="true" className={"jv-loading-state"+(fullScreen?" jv-loading-screen":compact?" jv-loading-compact":"")}>
    <span className="jv-loading-emblem" aria-hidden="true"><img width="48" height="48" src="/jalvyapar-icon.svg" alt=""/><span className="jv-loading-orbit"/><span className="jv-loading-drop"/></span>
    <div className="jv-loading-copy"><strong>{t(message)}</strong><span className="jv-loading-track" aria-hidden="true"><i/></span>{fullScreen&&<small>JalVyapar <span>by Amrit Jal</span></small>}</div>
  </div>;
}

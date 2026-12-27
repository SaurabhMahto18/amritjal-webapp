import PublicScene from "./PublicScenes";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Box, CalendarDays, Check, ClipboardList, CreditCard, Droplets, FileText, LayoutDashboard, Package, Truck, Users, Wallet, HelpCircle, Settings, ChevronRight, Home, Gauge, CircleDollarSign } from "lucide-react";
import "../styles/landing-illustrations.css";

const moduleItems=[[Truck,"Delivery"],[Box,"Inventory"],[CreditCard,"Payments"],[FileText,"Invoices"],[Users,"Customers"]];
const audienceItems=[[Droplets,"RO water suppliers"],[Package,"Jar, bottle & can delivery"],[Truck,"Water distribution teams"],[CalendarDays,"Event water orders"]];
const solutionItems=[[Droplets,"Water jar & bottle suppliers","/solutions/water-jar-suppliers"],[Box,"Water distribution","/solutions/water-distribution"],[Truck,"Delivery management","/solutions/delivery-management"],[FileText,"Billing & invoices","/solutions/billing-invoices"],[Users,"Customer management","/solutions/customer-management"]];
const calculatorItems=[[Wallet,"Home Water Expense Calculator","/tools/home-water-expense"],[Wallet,"Water Jar Delivery Profit Calculator","/tools/jar-delivery-profit"],[Droplets,"Water TDS Calculator","/tools/tds-calculator"],[Droplets,"Water pH Calculator","/tools/water-ph-calculator"]];

function Lines({count=3}) {return <span className="ali-lines">{Array.from({length:count},(_,i)=><i key={i}/>)}</span>}
function Bars({values=[45,72,55,91,74]}) {return <div className="ali-bars">{values.map((v,i)=><span style={{height:v+"%",animationDelay:i*75+"ms"}} key={i}/>)}</div>}
function Vessels() {return <div className="ali-vessels">{["bottle","jar","can"].map(k=><div className={"ali-vessel "+k} key={k}><i/><b/></div>)}</div>}
function RouteArt(){return <div className="ali-route"><svg viewBox="0 0 210 74" preserveAspectRatio="none"><path d="M12 56L48 56Q64 56 68 37L76 20Q80 13 93 13H128Q143 13 149 28L156 46Q160 54 174 54H198" stroke="currentColor" strokeDasharray="7 5" strokeWidth="2.8" fill="none" className="ali-dash"/><circle cx="12" cy="56" r="5" fill="currentColor"/><circle cx="93" cy="13" r="5" fill="currentColor"/><circle cx="198" cy="54" r="5" fill="currentColor"/></svg><span><Truck size={26}/></span></div>}
function People(){return <div className="ali-people">{[0,1,2].map(i=><span key={i}><Users size={24}/><Check size={11}/></span>)}</div>}
function Sheet(){return <div className="ali-paper"><FileText size={24}/><Lines count={4}/><span className="ali-paper-check"><Check size={13}/></span></div>}
function Calendar(){return <div className="ali-calendar"><CalendarDays size={19}/><div>{Array.from({length:15},(_,i)=><i className={[3,7,11].includes(i)?"on":""} key={i}/>)}</div></div>}

export function ModuleStrip({t}) {return <div className="al-shell ali-modules">{moduleItems.map(([Icon,label],i)=><div key={label} className={"ali-module ali-tone-"+i}><span className="ali-module-icon"><Icon aria-hidden="true" size={23}/></span><strong>{t(label)}</strong>{i!==moduleItems.length-1&&<ChevronRight aria-hidden="true" className="ali-module-arrow" size={17}/>}</div>)}</div>}

function StepArt({index}) {return <div className={"ali-step-art ali-scene-tile ali-art-"+index} aria-hidden="true"><PublicScene kind={["customer","delivery","reports"][index]}/></div>}

export function WorkflowShowcase({steps,t}) {return <div className="ali-steps grid gap-3">{steps.map(([number,Icon,title,desc],index)=><article key={number} className={"ali-step ali-tone-"+index}><div className="ali-step-top"><span className="al-icon blue"><Icon size={22}/></span><span>{number}</span></div><StepArt index={index}/><h3>{t(title)}</h3><p>{t(desc)}</p></article>)}</div>}

function AudienceArt({index}) {return <div className="ali-audience-art ali-scene-tile relative overflow-hidden" aria-hidden="true"><PublicScene kind={["water","stock","delivery","event"][index]}/></div>}

export function AudienceShowcase({t}) {return <div className="ali-audience-grid grid grid-cols-2 gap-2.5">{audienceItems.map(([Icon,label],index)=><article className={"ali-audience-card ali-tone-"+index} key={label}><span className="ali-audience-title"><Icon size={18}/><strong>{t(label)}</strong></span><AudienceArt index={index}/></article>)}</div>}

function SolutionArt({index}) {return <div className={"ali-solution-art ali-scene-tile ali-sol-art-"+index} aria-hidden="true"><PublicScene kind={["stock","distribution","delivery","invoice","customer"][index]}/></div>}

export function SolutionsShowcase({t}) {return <div className="ali-solutions grid gap-3">{solutionItems.map(([Icon,label,url],index)=><Link to={url} className={"ali-solution ali-tone-"+index} key={url}><div className="ali-sol-copy"><span className="ali-chip-icon"><Icon size={22}/></span><h3>{t(label)}</h3><span className="al-text-link">{t("Learn more")}<ArrowRight size={15}/></span></div><SolutionArt index={index}/></Link>)}</div>}

function CalculatorArt({index}) {return <div className={"ali-calc-art ali-scene-tile ali-calc-"+index} aria-hidden="true"><PublicScene kind={["home","reports","tools","ph"][index]}/></div>}

export function CalculatorShowcase({t}) {return <div className="ali-calculators grid gap-3">{calculatorItems.map(([Icon,label,url],index)=><Link to={url} className={"ali-calculator ali-tone-"+index} key={url}><CalculatorArt index={index}/><div className="ali-calc-copy"><span className="ali-chip-icon"><Icon size={19}/></span><h3>{t(label)}</h3><span className="al-text-link">{t("Open calculator")}<ArrowUpRight size={15}/></span></div></Link>)}</div>}

export function PricingPreview(){return <div className="ali-pricing-preview flex items-center justify-center gap-2 min-w-0" aria-hidden="true">{[0,1,2].map(i=><div key={i} className={"ali-price-card price-"+i}><span>{i===0?<Package size={21}/>:i===1?<LayoutDashboard size={22}/>:<Settings size={21}/>}</span><Lines count={2}/>{[0,1,2].map(x=><div className="ali-price-check" key={x}><Check size={13}/><i/></div>)}</div>)}</div>}

export function FAQArt(){return <div className="ali-faq-art" aria-hidden="true"><span className="ali-faq-orbit"/><div className="ali-faq-card"><HelpCircle size={36}/><Lines count={2}/></div><span className="ali-faq-check"><Check size={23}/></span><span className="ali-faq-dots"><i/><i/><i/></span></div>}
export function CTAArt(){return <div className="ali-cta-art" aria-hidden="true"><div className="ali-cta-orbit orbit-one"/><div className="ali-cta-orbit orbit-two"/><div className="ali-cta-orbit orbit-three"/><span className="ali-cta-drop"><Droplets size={86}/></span><span className="ali-cta-icon cta-truck"><Truck size={25}/></span><span className="ali-cta-icon cta-invoice"><FileText size={25}/></span><span className="ali-cta-icon cta-user"><Users size={25}/></span></div>}

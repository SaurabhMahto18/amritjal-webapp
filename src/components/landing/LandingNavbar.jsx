import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";
import LanguageToggle from "../common/LanguageToggle";
import ThemeToggle from "../common/ThemeToggle";
import { useLanguage } from "../../i18n/LanguageProvider";
import "../../features/landing/styles/landing-home.css";
import "../../features/landing/styles/public-section-design.css";

const nav = [
  ["Features", "/features", "#features"],
  ["Solutions", "/#solutions", "#solutions"],
  ["How It Works", "/how-it-works", "#how-it-works"],
  ["Pricing", "/pricing", "#pricing"],
  ["FAQ", "/#faq", "#faq"],
  ["Tools & Resources", "/tools", null],
];

export function LandingBrand({ onClick }) {
  const { t } = useLanguage();
  return <Link to="/" className="al-brand" aria-label="Amrit Jal" onClick={onClick}>
    <img src="/amrit-jal-logo-32.png" width="42" height="42" alt=""/>
    <span><strong>Amrit <b>Jal</b></strong><small>{t("Water delivery software")}</small></span>
  </Link>;
}

function PublicNavLink({ entry, isHome, pathname, onClick, mobile }) {
  const { t } = useLanguage();
  const [label, route, anchor] = entry;
  const content = <>{t(label)}{mobile && <ArrowUpRight size={15} aria-hidden="true"/>}</>;
  if (isHome && anchor) return <a href={anchor} onClick={onClick}>{content}</a>;
  // Fragment navigation across public routes uses a normal anchor so the browser
  // can jump after loading the homepage instead of leaving a stale scroll offset.
  if (route.includes("#")) return <a href={route} onClick={onClick}>{content}</a>;
  return <Link to={route} onClick={onClick} aria-current={pathname === route ? "page" : undefined}>{content}</Link>;
}

export default function LandingNavbar() {
  const { t } = useLanguage();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const header = useRef(null);
  const menuId = useId();
  const isHome = pathname === "/";
  const close = () => setOpen(false);
  useEffect(() => { setOpen(false); }, [pathname, hash]);
  useEffect(() => {
    if (!open) return;
    const escape = event => {
      if (event.key === "Escape") { setOpen(false); btn.current?.focus(); }
    };
    const outside = event => {
      if (!header.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return <header className="al-header al-public-chrome" ref={header}>
    <div className="al-shell al-nav">
      <LandingBrand onClick={close}/>
      <nav className="al-nav-links" aria-label={t("Main navigation")}>
        {nav.map(entry => <PublicNavLink key={entry[0]} entry={entry} isHome={isHome} pathname={pathname}/>)}
      </nav>
      <div className="al-nav-actions">
        <div className="al-nav-lang"><LanguageToggle compact/></div>
        <ThemeToggle/>
        <Link className="al-signin" to="/login">{t("Sign in")}</Link>
        <Link className="al-button primary al-nav-start" to="/signup">{t("Get started")}<ArrowRight size={16} aria-hidden="true"/></Link>
        <button ref={btn} type="button" className="al-menu-toggle" aria-expanded={open} aria-controls={menuId} aria-label={t(open ? "Close menu" : "Open menu")} onClick={()=>setOpen(value=>!value)}>
          {open?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}
        </button>
      </div>
    </div>
    <nav id={menuId} hidden={!open} className={open?"al-mobile-nav al-mobile-nav-open":"al-mobile-nav"} aria-label={t("Main navigation")}>
      {nav.map(entry => <PublicNavLink key={entry[0]} entry={entry} isHome={isHome} pathname={pathname} onClick={close} mobile/>)}
      {[["About","/about",null],["Contact","/contact",null],["Help Center","/help",null],["Business Guides","/guides",null]].map(entry => <PublicNavLink key={entry[0]} entry={entry} isHome={isHome} pathname={pathname} onClick={close} mobile/>)}
      <LanguageToggle compact/>
      <Link className="al-button secondary" to="/login" onClick={close}>{t("Sign in")}</Link>
      <Link className="al-button primary" to="/signup" onClick={close}>{t("Get started")}<ArrowRight size={15} aria-hidden="true"/></Link>
    </nav>
  </header>;
}

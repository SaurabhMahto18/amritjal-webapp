import LanguageToggle from "../common/LanguageToggle";
import ThemeToggle from "../common/ThemeToggle";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  LogOut,
  Menu,
  UserRound,
  ArrowUpRight,
  ArrowLeft,
  CalendarDays,
} from "lucide-react";

const TOPBAR_DESIGN_CSS = `
.amrit-owner-topbar.jv-topbar {--bar-surface:#fff;--bar-ink:#172b42;--bar-muted:#56697f;--bar-line:#dce5ef;--bar-soft:#edf2fa;--bar-accent:#4144b9;--bar-hover:#e4eafb;padding:0;background:transparent;}
html[data-theme="dark"]:not([data-theme-document]) .amrit-owner-topbar.jv-topbar {--bar-surface:#151c27;--bar-ink:#f0f5ff;--bar-muted:#b2bed0;--bar-line:#2f3b4e;--bar-soft:#202b3a;--bar-accent:#aebaff;--bar-hover:#293852;}
.amrit-owner-topbar.jv-topbar .amrit-owner-topbar-surface {background:var(--bar-surface);color:var(--bar-ink);border:0;border-bottom:1px solid var(--bar-line);border-radius:0;box-shadow:0 4px 20px -17px #0f172a55;backdrop-filter:none;}
.jv-topbar .jv-topbar-toolbar {display:flex;align-items:center;gap:12px;justify-content:space-between;min-height:68px;padding:9px 20px;}
.jv-topbar .jv-topbar-left {display:flex;align-items:center;min-width:0;flex:1;gap:8px;}
.jv-topbar .jv-topbar-title-block {min-width:0;padding-left:10px;border-left:3px solid #5b62db;}
.jv-topbar .jv-topbar-eyebrow {display:flex;align-items:center;gap:6px;font-size:11px;font-weight:650;line-height:1.2;color:var(--bar-muted);min-width:0;}
.jv-topbar .jv-topbar-eyebrow span:first-child {min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.jv-topbar .jv-topbar-heading {color:var(--bar-ink);font-size:21px;font-weight:800;letter-spacing:-.035em;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px;}
.jv-topbar .jv-topbar-right {display:flex;align-items:center;gap:8px;flex-shrink:0;}
.jv-topbar .jv-topbar-date {display:flex;align-items:center;gap:8px;padding:7px 10px;border:1px solid var(--bar-line);border-radius:10px;background:var(--bar-soft);color:var(--bar-muted);font-size:11px;font-weight:700;}
.jv-topbar .jv-topbar-status {display:inline-flex;align-items:center;gap:5px;font-size:10px;color:var(--bar-accent);font-weight:800;text-transform:uppercase;}
.jv-topbar .jv-topbar-status i {width:7px;height:7px;border-radius:50%;background:#10b981;}
.amrit-owner-topbar.jv-topbar .jv-topbar-button,.amrit-owner-topbar.jv-topbar .jv-topbar-account-trigger {min-width:38px;height:39px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--bar-line);border-radius:10px;background:var(--bar-soft);color:var(--bar-ink);padding:0 8px;}
.jv-topbar .jv-topbar-account-trigger[aria-expanded="true"] {background:var(--bar-hover);border-color:var(--bar-accent);}
.amrit-owner-topbar.jv-topbar :is(.jv-topbar-button,.jv-topbar-account-trigger):hover {background:var(--bar-hover);color:var(--bar-accent);}
.jv-topbar .jv-topbar-avatar {display:grid;place-items:center;width:30px;height:30px;flex:none;overflow:hidden;border-radius:50%;background:var(--bar-surface);color:var(--bar-accent);font-size:11px;font-weight:800;border:1px solid var(--bar-line);}
.jv-topbar .jv-topbar-avatar img {width:100%;height:100%;object-fit:contain;border-radius:50%;background:white;}
.jv-topbar .amrit-owner-account-menu {background:var(--bar-surface);border-color:var(--bar-line);color:var(--bar-ink);border-radius:16px;box-shadow:0 18px 50px #0f172a32;}
.jv-topbar .jv-topbar-account-summary {background:var(--bar-soft);border-color:var(--bar-line);}
.jv-topbar .jv-topbar-account-summary .jv-topbar-account-name {color:var(--bar-ink);}
.jv-topbar .jv-topbar-account-summary .jv-topbar-account-business {color:var(--bar-muted);}
.jv-topbar .jv-topbar-role-strip {background:var(--bar-surface);border-color:var(--bar-line);}
.jv-topbar .jv-topbar-role-strip .jv-topbar-role-value {color:var(--bar-accent);}
@media(max-width:1279px){.jv-topbar .jv-topbar-date{display:none;}}
@media(max-width:1023px){.jv-topbar .jv-topbar-toolbar{padding:8px 12px;min-height:62px;gap:8px;}}
@media(max-width:639px){
  .jv-topbar .jv-topbar-toolbar{min-height:62px;padding:7px 8px;gap:5px;}
  .jv-topbar .jv-topbar-left{gap:5px;}
  .jv-topbar .jv-topbar-title-block{padding-left:7px;border-left-width:2px;}
  .jv-topbar .jv-topbar-heading{font-size:15px;margin-top:3px;}
  .jv-topbar .jv-topbar-eyebrow{font-size:10px;}
  .amrit-owner-topbar.jv-topbar .jv-topbar-button{width:33px;min-width:33px;height:35px;padding:0;}
  .amrit-owner-topbar.jv-topbar .jv-topbar-account-trigger{width:36px;min-width:36px;height:36px;padding:0;}
  .jv-topbar .jv-topbar-avatar{width:30px;height:30px;}
  .jv-topbar .jv-topbar-chevron{display:none;}
}

@media(min-width:640px){.jv-topbar .jv-topbar-mobile-meta{display:none;}}
@media(max-width:639px){.jv-topbar .jv-topbar-desktop-meta{display:none;}}
@media(min-width:1024px){.amrit-owner-topbar.jv-topbar .jv-topbar-menu{display:none;}}

/* Minimal surface: no boxed title, no decorative panel, no redundant controls. */
.jv-topbar .jv-topbar-toolbar {min-height:64px;padding:9px 20px;gap:12px;}
.jv-topbar .jv-topbar-left {display:flex;align-items:center;flex:1;min-width:0;gap:8px;background:transparent;border:0;padding:0;border-radius:0;}
.jv-topbar .jv-topbar-title-block {display:flex;flex-direction:column;flex:1;min-width:0;border:0;padding:0;}
.jv-topbar .jv-topbar-heading {order:0;margin:0;font-size:20px;font-weight:750;letter-spacing:-.025em;line-height:1.2;}
.jv-topbar .jv-topbar-eyebrow {order:1;margin-top:3px;font-size:11px;font-weight:500;}
.jv-topbar .jv-topbar-right {margin-left:auto;gap:14px;}
.jv-topbar .jv-topbar-date {border:0;background:transparent;padding:0;gap:8px;font-size:12px;font-weight:600;}
.jv-topbar .jv-topbar-status {color:var(--bar-muted);font-size:10px;letter-spacing:.035em;}
.amrit-owner-topbar.jv-topbar .jv-topbar-button {background:transparent;border-color:transparent;border-radius:8px;min-width:36px;height:36px;padding:0 5px;color:var(--bar-muted);}
.amrit-owner-topbar.jv-topbar .jv-topbar-account-trigger {background:transparent;border-color:transparent;border-radius:8px;height:38px;padding:0 3px;gap:5px;}
.jv-topbar .jv-topbar-avatar {width:34px;height:34px;background:var(--bar-soft);border:1px solid var(--bar-line);}
.jv-topbar .jv-topbar-account-trigger[aria-expanded="true"] {background:var(--bar-hover);border-color:var(--bar-line);}
.jv-topbar .jv-topbar-menu-tools {display:flex;}
@media(max-width:1023px){.jv-topbar .jv-topbar-toolbar{min-height:58px;padding:7px 11px;gap:8px;}.jv-topbar .jv-topbar-right{gap:8px;}}
@media(max-width:639px){.jv-topbar .jv-topbar-toolbar{min-height:56px;padding:6px 8px;gap:5px;}.jv-topbar .jv-topbar-left{gap:4px;}.jv-topbar .jv-topbar-title-block{padding:0;}.jv-topbar .jv-topbar-heading{font-size:15px;}.jv-topbar .jv-topbar-eyebrow{font-size:10px;}.amrit-owner-topbar.jv-topbar .jv-topbar-button{min-width:32px;width:32px;height:34px;padding:0;}.amrit-owner-topbar.jv-topbar .jv-topbar-account-trigger{min-width:34px;width:34px;height:34px;}.jv-topbar .jv-topbar-avatar{width:32px;height:32px;}}

/* Compact account panel, matching the simple toolbar. */
.jv-topbar .amrit-owner-account-menu.jv-account-menu {position:absolute;right:0;top:100%;z-index:50;display:block;width:min(310px,calc(100vw - 16px));max-height:calc(100dvh - 76px);overflow:auto;overscroll-behavior:contain;margin-top:9px;padding:10px;background:var(--bar-surface);border:1px solid var(--bar-line);border-radius:14px;color:var(--bar-ink);box-shadow:0 14px 42px #0f172a38;}
.jv-topbar .jv-account-person {display:flex;align-items:center;gap:10px;padding:8px 6px 12px;min-width:0;border-bottom:1px solid var(--bar-line);}
.jv-topbar .jv-account-person-avatar {width:44px;height:44px;border:1px solid var(--bar-line);border-radius:50%;display:grid;place-items:center;flex:none;overflow:hidden;background:var(--bar-soft);color:var(--bar-accent);font-size:14px;font-weight:800;}
.jv-topbar .jv-account-person-avatar img {width:100%;height:100%;border-radius:50%;object-fit:contain;background:white;}
.jv-topbar .jv-account-person-text {min-width:0;flex:1;}
.jv-topbar .jv-account-person-name {font-size:15px;line-height:1.25;font-weight:800;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--bar-ink);}
.jv-topbar .jv-account-person-business {font-size:11px;color:var(--bar-muted);margin-top:3px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.jv-topbar .jv-account-role {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 6px;font-size:11px;color:var(--bar-muted);}
.jv-topbar .jv-account-role strong {color:var(--bar-accent);font-size:10px;font-weight:750;background:var(--bar-soft);border-radius:7px;padding:4px 7px;max-width:62%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.jv-topbar .jv-account-preferences {display:flex;gap:7px;padding:8px;background:var(--bar-soft);border:1px solid var(--bar-line);border-radius:10px;align-items:center;}
.jv-topbar .jv-account-actions {display:flex;flex-direction:column;gap:7px;padding-top:10px;}
.jv-topbar .jv-account-action {display:flex;width:100%;align-items:center;gap:10px;min-height:47px;padding:8px 9px;text-align:left;border:1px solid var(--bar-line);border-radius:10px;background:transparent;color:var(--bar-ink);}
.jv-topbar .jv-account-action:hover {background:var(--bar-soft);}
.jv-topbar .jv-account-icon {display:grid;place-items:center;flex:none;width:31px;height:31px;border-radius:8px;background:var(--bar-soft);color:var(--bar-accent);}
.jv-topbar .jv-account-action-text {flex:1;min-width:0;}
.jv-topbar .jv-account-action-text strong {display:block;font-size:12px;line-height:1.3;font-weight:750;}
.jv-topbar .jv-account-action-text small {display:block;font-size:10px;line-height:1.3;color:var(--bar-muted);margin-top:2px;}
.jv-topbar .jv-account-action-signout {background:#fff1f2;border-color:#fecdd3;color:#b91c1c;}
.jv-topbar .jv-account-action-signout .jv-account-icon {background:#ffe4e6;color:#b91c1c;}
.jv-topbar .jv-account-action-signout:hover {background:#ffe4e6;}
html[data-theme="dark"]:not([data-theme-document]) .jv-topbar .jv-account-action-signout {background:#351c28;border-color:#713144;color:#ffc3cb;}
html[data-theme="dark"]:not([data-theme-document]) .jv-topbar .jv-account-action-signout .jv-account-icon {background:#4e2332;color:#ffc3cb;}
html[data-theme="dark"]:not([data-theme-document]) .jv-topbar .jv-account-action-signout:hover {background:#502331;}

/* Global tools are immediately reachable; the native language select stays accessible on phones. */
.jv-topbar .jv-topbar-right {gap:9px;}
.jv-topbar .jv-topbar-language {width:116px;position:relative;flex:none;}
.jv-topbar .jv-topbar-language label {height:36px;min-height:36px;padding:0 7px;gap:5px;border-radius:9px;border:1px solid var(--bar-line);background:var(--bar-surface);color:var(--bar-ink);}
.jv-topbar .jv-topbar-language label svg {color:var(--bar-accent);}
.jv-topbar .jv-topbar-language select {color:var(--bar-ink);padding-block:0;}
.jv-topbar .jv-topbar-language label:focus-within {outline:2px solid var(--bar-accent);outline-offset:2px;}
.jv-topbar .jv-topbar-language [role="status"]:not(.sr-only) {position:absolute;top:100%;right:0;width:160px;padding:5px 7px;border-radius:6px;background:var(--bar-surface);box-shadow:0 4px 15px #0002;z-index:51;}
.jv-topbar .jv-topbar-theme.amrit-theme-toggle {width:36px;height:36px;min-height:36px;padding:0;border:1px solid var(--bar-line);border-radius:9px;background:var(--bar-surface);color:var(--bar-ink);display:grid;place-items:center;flex:none;}
.jv-topbar .jv-topbar-theme.amrit-theme-toggle:hover {background:var(--bar-hover);color:var(--bar-accent);}
@media(max-width:639px){
  .jv-topbar .jv-topbar-right {gap:4px;}
  .jv-topbar .jv-topbar-language {width:34px;min-width:34px;}
  .jv-topbar .jv-topbar-language label {width:34px;height:34px;min-height:34px;padding:0;justify-content:center;position:relative;}
  .jv-topbar .jv-topbar-language select {position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;}
  .jv-topbar .jv-topbar-theme.amrit-theme-toggle {width:34px;height:34px;min-height:34px;}
}
`;

function getInitials(value = "") {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "AJ";
  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default function Topbar({
  pageTitle = "Dashboard",
  translatePageTitle = true,
  agencyName = "Amrit Jal Agency",
  userName = "User",
  userRole = "Agency Owner",
  businessLogo = "",
  profileLoading = false,
  showBack = false,
  onBack,
  onOpenMenu,
  onProfile,
  onLogout,
}) {
  const { t, locale, pageTitle: localizeTitle } = useLanguage();
  const localizedTitle = translatePageTitle ? localizeTitle(pageTitle) : pageTitle;
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const isNotDashboard =
    showBack || String(pageTitle).trim().toLowerCase() !== "dashboard";

  const formattedDate = new Date().toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleProfile = () => {
    setProfileOpen(false);
    onProfile?.();
  };

  const handleLogout = () => {
    setProfileOpen(false);
    onLogout?.();
  };

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  };

  return (
    <header className="amrit-owner-topbar jv-topbar sticky top-0 z-30 block w-full print:hidden">
      <style>{TOPBAR_DESIGN_CSS}</style>
      <div className="amrit-owner-topbar-surface relative">
        <div className="jv-topbar-toolbar">
          <div className="jv-topbar-left">
            {isNotDashboard && <button
              type="button" onClick={handleBackClick} aria-label={t("Go back")} title={t("Go back")}
              className="jv-topbar-button amrit-owner-topbar-control shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            ><ArrowLeft size={18} strokeWidth={2.2}/></button>}
            <button type="button" onClick={onOpenMenu} aria-label={t("Open navigation")}
              className="jv-topbar-button jv-topbar-menu amrit-owner-topbar-control shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"><Menu size={18}/></button>
            <div className="jv-topbar-title-block">
              <div className="jv-topbar-eyebrow jv-topbar-desktop-meta">
                <span>{agencyName}</span>
              </div>
              <div className="jv-topbar-eyebrow jv-topbar-mobile-meta"><span>{isNotDashboard ? agencyName : formattedDate}</span></div>
              <h1 className="jv-topbar-heading hidden sm:block">{localizedTitle}</h1>
              <h1 className="jv-topbar-heading sm:hidden">{isNotDashboard ? localizedTitle : agencyName}</h1>
            </div>
          </div>
          <div className="jv-topbar-right">
            <LanguageToggle compact className="jv-topbar-language"/>
            <ThemeToggle compact className="jv-topbar-theme"/>
            <div className="jv-topbar-date">
              <CalendarDays size={15}/><span>{formattedDate}</span>
              <span className="jv-topbar-status"><i aria-hidden="true"/>{t("Live")}</span>
            </div>
            <div className="relative" ref={profileRef}>
              <button type="button" onClick={() => setProfileOpen(open => !open)}
                aria-label={t("Open account menu")} aria-expanded={profileOpen} aria-haspopup="menu" title={userName}
                className="jv-topbar-account-trigger amrit-owner-topbar-control amrit-owner-account-trigger focus-visible:outline-2 focus-visible:outline-indigo-500">
                <span className="jv-topbar-avatar" aria-hidden="true">
                  {profileLoading ? <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current"/>
                    : businessLogo ? <img src={businessLogo} alt="" className="amrit-business-logo"/> : getInitials(userName)}
                </span>
                <ChevronDown size={15} className={`jv-topbar-chevron transition-transform ${profileOpen ? "rotate-180" : ""}`}/>
              </button>

              {/* COMPACT ACCOUNT PANEL */}
              {profileOpen && (
                <div role="menu" aria-label={t("Open account menu")} className="amrit-owner-account-menu jv-account-menu">
                  <div className="jv-account-person">
                    <span className="jv-account-person-avatar" aria-hidden="true">
                      {businessLogo ? <img src={businessLogo} alt="" className="amrit-business-logo"/> : getInitials(userName)}
                    </span>
                    <div className="jv-account-person-text">
                      <p className="jv-account-person-name" title={userName}>{userName}</p>
                      <p className="jv-account-person-business" title={agencyName}>{agencyName}</p>
                    </div>
                  </div>
                  <div className="jv-account-role">
                    <span>{t("Account Role")}</span>
                    <strong title={t(userRole)}>{t(userRole)}</strong>
                  </div>
                  <div className="jv-account-actions">
                    <button type="button" role="menuitem" onClick={handleProfile} className="jv-account-action focus-visible:outline-2 focus-visible:outline-indigo-500">
                      <span className="jv-account-icon" aria-hidden="true"><UserRound size={17}/></span>
                      <span className="jv-account-action-text">
                        <strong>{t("My Profile & Shop")}</strong>
                        <small>{t("Manage agency details & preferences")}</small>
                      </span>
                      <ArrowUpRight size={15} className="shrink-0" aria-hidden="true"/>
                    </button>
                    <button type="button" role="menuitem" onClick={handleLogout} className="jv-account-action jv-account-action-signout focus-visible:outline-2 focus-visible:outline-rose-500">
                      <span className="jv-account-icon" aria-hidden="true"><LogOut size={17}/></span>
                      <span className="jv-account-action-text">
                        <strong>{t("Sign Out")}</strong>
                        <small>{t("Close active workspace session")}</small>
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

    </header>
  );
}

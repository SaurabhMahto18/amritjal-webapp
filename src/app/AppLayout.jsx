import {
  lazy, Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore,
} from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { X, Home, Users, Truck, Wallet, Settings, Plus, HandCoins, UserPlus, Receipt, CalendarPlus, Boxes, Package, LockKeyhole } from "lucide-react";
import { useFeatureAccess } from "../features/subscription/services/FeatureAccessBoundary";
import { useLanguage } from "../i18n/LanguageProvider";
import "./mobile-owner-dock.css";
import { mobilePresentation } from "./mobilePresentation";

import LoadingState from "../components/common/LoadingState";
const Sidebar=lazy(()=>import("../components/layout/Sidebar"));
import Topbar from "../components/layout/Topbar";
import { useAuth } from "../features/auth/hooks/useAuth";
import { getAgencyProfile } from "../features/settings/services/settingsService";
import { supabase } from "../lib/supabase/client";


const MOBILE_DOCK = [["Home","/dashboard",Home],["Customers","/customers",Users],["Accounts","/payments",Wallet],["Settings","/settings",Settings]];
const MOBILE_CREATE = [["Delivery","/deliveries",Truck],["Payment","/payments",HandCoins],["Customer","/customers",UserPlus],["Expense","/expenses",Receipt],["Group","/groups",Users],["Event","/events",CalendarPlus],["Inventory","/jars",Boxes],["Product","/products",Package]];
export function MobileOwnerDock() {
  const {t}=useLanguage(); const {pathname}=useLocation(); const navigate=useNavigate(); const access=useFeatureAccess(); const [open,setOpen]=useState(false);
  const warm=path=>{if(access.canAccess(path)&&!navigator.connection?.saveData)void import("../features/dashboard/components/dashboardQuickActionLoaders.js").then(m=>m.warmDashboardQuickAction(path)).catch(()=>{});};
  const toggleQuick=()=>{if(!open){for(const path of ["/deliveries","/payments","/customers"])warm(path);}setOpen(v=>!v);};
  useEffect(()=>{setOpen(false);},[pathname]);
  useEffect(()=>{if(!open)return;const close=e=>{if(e.key==="Escape")setOpen(false);};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[open]);
  const current=pathname==="/" ? "/dashboard" : pathname.replace(/\/$/,"");
  if(!MOBILE_DOCK.some(([,path])=>path===current)&&current!=="/deliveries") return null;
  const item=([label,path,Icon])=><button type="button" key={path} onClick={()=>{setOpen(false);navigate(path);}} aria-current={current===path?"page":undefined}><span><Icon size={23} strokeWidth={2}/></span><b>{t(label)}</b></button>;
  return <><nav className="jv-owner-mobile-dock" aria-label={t("Main navigation")}>{MOBILE_DOCK.slice(0,2).map(item)}<button className="jv-dock-plus" type="button" aria-label={t("Quick actions")} aria-expanded={open} onClick={toggleQuick}><span><Plus size={32} style={{transform:open?"rotate(45deg)":"none"}}/></span></button>{MOBILE_DOCK.slice(2).map(item)}</nav>{open&&<div className="jv-dock-action-overlay"><button type="button" className="jv-dock-backdrop" aria-label={t("Close quick actions")} onClick={()=>setOpen(false)}/><section className="jv-dock-action-panel" role="dialog" aria-label={t("Quick actions")}><div className="jv-dock-action-header"><strong>{t("Quick actions")}</strong><button type="button" aria-label={t("Close")} onClick={()=>setOpen(false)}><X size={20}/></button></div><div className="jv-dock-action-grid">{MOBILE_CREATE.map(([label,path,Icon],i)=><button key={path} type="button" style={{"--i":i}} onPointerEnter={()=>warm(path)} onPointerDown={()=>warm(path)} onFocus={()=>warm(path)} onClick={()=>{setOpen(false);access.canAccess(path)?navigate("/dashboard",{state:{mobileQuickAction:path}}):navigate("/subscription",{state:{lockedFeature:path}});}}><span><Icon size={24}/>{!access.canAccess(path)&&<LockKeyhole size={12}/>}</span><b>{t(label)}</b></button>)}</div></section></div>}</>;
}

const PAGE_TITLES = {
  "/": "Dashboard", "/dashboard": "Dashboard", "/customers": "Customers",
  "/deliveries": "Deliveries", "/products": "Products", "/payments": "Payments",
  "/expenses": "Expenses", "/invoices": "Invoices", "/ledger": "Customer Ledger",
  "/employees": "Employees", "/groups": "Customer Groups", "/reports": "Reports",
  "/routes": "Delivery Routes", "/events": "Events", "/settings": "Settings",
  "/jars": "Jar Management", "/wallet": "Wallet Transactions",
  "/wallet-transactions": "Wallet Transactions", "/security-deposits": "Security Deposits", "/sms-settings": "SMS Settings",
  "/whatsapp": "WhatsApp Center",
};

function isRecordIdentifier(value) {
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value) ||
    /^\d{6,}$/.test(value)
  );
}

function getPageTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const segments = pathname.split("/").filter(Boolean);
  const lastSegment = segments[segments.length - 1] || "Dashboard";
  if (["new", "create"].includes(lastSegment)) {
    return `${PAGE_TITLES[`/${segments[0]}`] || segments[0]} - Create`;
  }
  if (lastSegment === "edit") return "Edit";
  if (isRecordIdentifier(lastSegment)) return "Record Details";
  return lastSegment.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getDetailRoute(pathname) {
  const customerMatch = pathname.match(/^\/customers\/([^/]+)(?:\/edit)?\/?$/);
  if (customerMatch && !["new", "import"].includes(customerMatch[1])) {
    return { type: "customer", id: customerMatch[1], fallback: "Customer Profile" };
  }

  const employeeMatch = pathname.match(/^\/employees\/([^/]+)(?:\/(edit|wallet))?\/?$/);
  if (employeeMatch && employeeMatch[1] !== "new") {
    return { type: "employee", id: employeeMatch[1], fallback: "Employee Profile" };
  }

  const groupMatch = pathname.match(/^\/groups\/([^/]+)\/?$/);
  if (groupMatch && groupMatch[1] !== "new") {
    return { type: "group", id: groupMatch[1], fallback: "Group Details" };
  }

  const productMatch = pathname.match(/^\/products\/([^/]+)\/?$/);
  if (productMatch && productMatch[1] !== "new") {
    return { type: "product", id: productMatch[1], fallback: "Product Details" };
  }

  const invoiceMatch = pathname.match(/^\/invoices\/([^/]+)(?:\/(print(?:\/(?:summary|thermal|report|standard))?))?\/?$/);
  if (invoiceMatch && invoiceMatch[1] !== "new") {
    return { type: "invoice", id: invoiceMatch[1], fallback: "Invoice Details" };
  }
  return null;
}

function getUserName(user) {
  const metadata = user?.user_metadata || {};
  return metadata.full_name || metadata.fullName || metadata.name || user?.email?.split("@")[0] || "User";
}

function getUserRole(user) {
  const metadata = user?.user_metadata || {};
  const appMetadata = user?.app_metadata || {};
  const role = appMetadata.role || metadata.role;
  return role
    ? String(role).replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Agency Owner";
}

const desktopQuery="(min-width: 1024px)",phoneQuery="(max-width: 767px)";
function useMediaQuery(query){const subscribe=useCallback(callback=>{const m=window.matchMedia(query);m.addEventListener("change",callback);return()=>m.removeEventListener("change",callback);},[query]);const snapshot=useCallback(()=>window.matchMedia(query).matches,[query]);return useSyncExternalStore(subscribe,snapshot,()=>false);}

export default function AppLayout() {
  const isDesktop=useMediaQuery(desktopQuery),isPhone=useMediaQuery(phoneQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [businessProfile, setBusinessProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [recordHeader, setRecordHeader] = useState({ key: "", title: "" });

  const navigate = useNavigate();
  const location = useLocation();
  const mobile = mobilePresentation(location.pathname);
  const { user, signOut } = useAuth();

  const detailRoute = useMemo(() => getDetailRoute(location.pathname), [location.pathname]);
  const recordKey = detailRoute ? `${detailRoute.type}:${detailRoute.id}` : "";

  const pageTitle = useMemo(() => {
    if (!detailRoute) return getPageTitle(location.pathname);
    if (recordHeader.key === recordKey && recordHeader.title) return recordHeader.title;
    return detailRoute.fallback;
  }, [location.pathname, detailRoute, recordHeader, recordKey]);

  const userName = getUserName(user);
  const userRole = getUserRole(user);
  const agencyName = businessProfile?.name || "Amrit Jal Agency";

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    const handleOpenSidebar = () => setMobileMenuOpen(true);
    window.addEventListener("amrit-jal-open-sidebar", handleOpenSidebar);
    return () => window.removeEventListener("amrit-jal-open-sidebar", handleOpenSidebar);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadBusiness() {
      try {
        const result = await getAgencyProfile();
        if (!active) return;

        setBusinessProfile({
          name: result?.business?.name || "",
          type: result?.business?.business_type || result?.business?.business_category || "R.O. Mineral Water Supplier",
          logo: result?.settings?.business_logo_url || "",
        });
      } catch (error) {
        console.error("Unable to load business profile:", error);
        if (active) setBusinessProfile(null);
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    loadBusiness();

    const handleBusinessUpdate = () => loadBusiness();
    window.addEventListener("amrit-jal-business-updated", handleBusinessUpdate);

    return () => {
      active = false;
      window.removeEventListener("amrit-jal-business-updated", handleBusinessUpdate);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setRecordHeader({ key: recordKey, title: "" });

    if (!detailRoute) return undefined;

    async function loadRecordName() {
      try {
        let record = null;
        let resolvedTitle = "";

        switch (detailRoute.type) {
          case "customer":
            record = await (await import("../features/customers/services/customerService")).customerService.getById(detailRoute.id);
            break;
          case "employee":
            record = await (await import("../features/employees/services/employeeService")).employeeService.get(detailRoute.id);
            break;
          case "group":
            record = await (await import("../features/groups/services/groupService")).default.getById(detailRoute.id);
            break;
          case "product":
            record = await (await import("../features/products/services/productService")).default.getById(detailRoute.id);
            break;
          case "invoice": {
            const { data, error } = await supabase
              .from("invoices")
              .select("invoice_number")
              .eq("id", detailRoute.id)
              .maybeSingle();

            if (error) throw error;
            resolvedTitle = data?.invoice_number ? `Invoice ${data.invoice_number}` : "";
            break;
          }
          default:
            break;
        }

        if (!active) return;

        const recordName = record?.name || record?.customerName || record?.employeeName ||
          record?.productName || record?.title || "";

        setRecordHeader({
          key: recordKey,
          title: resolvedTitle || String(recordName).trim() || detailRoute.fallback,
          isRecordName: Boolean(resolvedTitle || String(recordName).trim()),
        });
      } catch (error) {
        console.error(`Unable to load ${detailRoute.type} header name:`, error);
        if (active) {
          setRecordHeader({ key: recordKey, title: detailRoute.fallback });
        }
      }
    }

    loadRecordName();
    return () => { active = false; };
  }, [detailRoute, recordKey]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(()=>{if(isDesktop)setMobileMenuOpen(false);},[isDesktop]);

  useEffect(() => {
    if(!mobileMenuOpen)return undefined;
    function handleEscape(event) {
      if (event.key === "Escape") setMobileMenuOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    try {
      if (typeof signOut !== "function") {
        throw new Error("Logout function is unavailable.");
      }

      await signOut();
      setMobileMenuOpen(false);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleProfile = () => {
    navigate("/settings");
  };

  return (
    <div
      style={{ "--sidebar-width": "264px" }}
      className="amrit-owner-workspace min-h-screen bg-[#F3F5F8] lg:flex"
    >
      {/* The desktop rail, page and dashboard dock share one fixed width. */}
      {isDesktop && <aside className="amrit-desktop-sidebar fixed inset-y-0 left-0 z-40 hidden h-dvh w-[var(--sidebar-width)] overflow-hidden print:hidden lg:block">
        <Suspense fallback={<LoadingState compact/>}><Sidebar ownerName={userName} ownerRole={userRole} onNavigate={closeMobileMenu} onLogout={handleLogout} /></Suspense>
      </aside>}

      {/* Main content follows the same inherited width, with no extra transition. */}
      <div className="amrit-workspace-content min-w-0 flex-1 lg:ml-[var(--sidebar-width)]">
        <Topbar
          pageTitle={pageTitle}
          translatePageTitle={!(detailRoute && recordHeader.key === recordKey && recordHeader.isRecordName)}
          agencyName={agencyName}
          userName={userName}
          userRole={userRole}
          businessLogo={businessProfile?.logo || ""}
          profileLoading={profileLoading}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onProfile={handleProfile}
          onLogout={handleLogout}
        />

        <main data-aj-mobile-page={mobile.page} data-aj-mobile-module={mobile.module} data-aj-mobile-theme={mobile.theme} className="min-h-[calc(100vh-76px)] min-w-0">
          <Outlet />
        </main>
      </div>

      {isPhone && <MobileOwnerDock />}

      {/* Mobile navigation drawer */}
      {!isDesktop && mobileMenuOpen && (
        <div className="fixed inset-0 z-50 print:hidden lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300"
          />

          <aside className="absolute inset-y-0 left-0 h-dvh w-[264px] max-w-[85vw] overflow-hidden shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <Suspense fallback={<LoadingState compact/>}><Sidebar ownerName={userName} ownerRole={userRole} onNavigate={closeMobileMenu} onLogout={handleLogout} mobile /></Suspense>
          </aside>

          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMobileMenu}
            className="amrit-mobile-drawer-close absolute right-4 top-4 flex size-10 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

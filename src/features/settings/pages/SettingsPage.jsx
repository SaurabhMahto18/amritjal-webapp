import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { PwaSettings } from "../../../pwa/PwaNotice";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import LoadingState from "../../../components/common/LoadingState";
import {
  UserRound,
  LockKeyhole,
  Wallet,
  Building2,
  Landmark,
  Smartphone,
  MapPin,
  FileText,
  ChevronRight,
  ArrowLeft,
  Droplets,
  RefreshCw,
  X,
  AlertTriangle,
  Trash2,
  Menu,
  ShieldAlert,
  Package,
  FileSpreadsheet,
  CalendarDays,
  Sparkles,
} from "lucide-react";

const UserProfileForm=lazy(()=>import("../components/UserProfileForm"));
const UpdatePasswordForm=lazy(()=>import("../components/UpdatePasswordForm"));
const WalletAmountForm=lazy(()=>import("../components/WalletAmountForm"));
const BusinessProfileForm=lazy(()=>import("../components/BusinessProfileForm"));
const BankDetailsForm=lazy(()=>import("../components/BankDetailsForm"));
const UPIDetailsForm=lazy(()=>import("../components/UPIDetailsForm"));
const AgencyLocationForm=lazy(()=>import("../components/AgencyLocationForm"));
const AdditionalDetailsForm=lazy(()=>import("../components/AdditionalDetailsForm"));
const JarPricingDefaultsForm=lazy(()=>import("../components/JarPricingDefaultsForm"));
const InvoiceBillingRulesForm=lazy(()=>import("../components/InvoiceBillingRulesForm"));
const DeliveryScheduleForm=lazy(()=>import("../components/DeliveryScheduleForm"));

import { jarService } from "../../jars/services/jarService";
import { getOwnerWallet } from "../services/walletService";
import { getAgencyProfile } from "../services/settingsService";

const settingsGroups = [
  {
    title: "Agency Profile",
    items: [
      {
        id: "agency",
        label: "Agency Profile",
        description: "Agency profile details.",
        icon: Building2,
        tone: "bg-indigo-50 text-indigo-700 ring-indigo-100",
        component: BusinessProfileForm,
      },
      {
        id: "bank",
        label: "Bank Details",
        description: "Bank account information.",
        icon: Landmark,
        tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
        component: BankDetailsForm,
      },
      {
        id: "upi",
        label: "UPI Details",
        description: "UPI and QR payment setup.",
        icon: Smartphone,
        tone: "bg-sky-50 text-sky-700 ring-sky-100",
        component: UPIDetailsForm,
      },
      {
        id: "location",
        label: "Agency Location",
        description: "Update agency location.",
        icon: MapPin,
        tone: "bg-amber-50 text-amber-700 ring-amber-100",
        component: AgencyLocationForm,
      },
      {
        id: "jar-defaults",
        label: "Jar & Deposit Defaults",
        description: "Deposit rates, penalties & trial jars.",
        icon: Package,
        tone: "bg-amber-50 text-amber-700 ring-amber-100",
        component: JarPricingDefaultsForm,
      },
      {
        id: "billing-rules",
        label: "Invoice & Billing Rules",
        description: "Prefix, billing day, GST & print rules.",
        icon: FileSpreadsheet,
        tone: "bg-indigo-50 text-indigo-700 ring-indigo-100",
        component: InvoiceBillingRulesForm,
      },
      {
        id: "delivery-schedule",
        label: "Delivery & Holiday Schedule",
        description: "Working days, shifts, cutoff & holidays.",
        icon: CalendarDays,
        tone: "bg-sky-50 text-sky-700 ring-sky-100",
        component: DeliveryScheduleForm,
      },
      {
        id: "additional",
        label: "Agency Additional Detail",
        description: "Signature, invoice and messaging.",
        icon: FileText,
        tone: "bg-violet-50 text-violet-700 ring-violet-100",
        component: AdditionalDetailsForm,
      },
    ],
  },
  {
    title: "User Profile",
    items: [
      {
        id: "profile",
        label: "User Profile",
        description: "Update your basic details.",
        icon: UserRound,
        tone: "bg-indigo-50 text-indigo-700 ring-indigo-100",
        component: UserProfileForm,
      },
      {
        id: "password",
        label: "Change Password",
        description: "Change your account password.",
        icon: LockKeyhole,
        tone: "bg-rose-50 text-rose-700 ring-rose-100",
        component: UpdatePasswordForm,
      },
      {
        id: "wallet",
        label: "Wallet Amount",
        description: "Update your wallet balance.",
        icon: Wallet,
        tone: "bg-emerald-50 text-emerald-700 ring-emerald-100",
        component: WalletAmountForm,
      },
    ],
  },
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function BalanceCard({
  title,
  value,
  icon: Icon,
  loading,
  error,
  accentClass = "bg-indigo-50 text-indigo-700 ring-indigo-100",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 transition-colors hover:bg-white">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-lg ring-1 ${accentClass}`}
        >
          <Icon size={13} />
        </span>
      </div>

      <p className="mt-2 break-words text-[15px] font-extrabold tracking-tight text-[#20223A] tabular-nums">
        {loading ? amritStaticT("Loading...") : error ? "Unavailable" : value}
      </p>

      {error && (
        <p className="mt-1 text-[10px] font-medium text-rose-600">
          Could not load balance
        </p>
      )}
    </div>
  );
}

function CloseAccountButton({ onClick }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="mt-5 rounded-[20px] border border-rose-200/80 bg-gradient-to-br from-rose-50/70 to-white p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
          <ShieldAlert size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold text-[#20223A]">{amritStaticT("Danger Zone")}</h4>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            Account closure is permanent. Please back up your records first.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClick}
        className="mt-3.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700 active:scale-[0.99]"
      >
        <Trash2 size={15} />{amritStaticT("Close My Account")}</button>
    </div>
  );
}

function CloseAccountModal({ onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [confirmation, setConfirmation] = useState("");

  const isConfirmed = confirmation.trim().toUpperCase() === "CLOSE";

  const handleConfirm = () => {
    if (!isConfirmed) return;

    alert(
      "Account deletion is not connected yet. Please connect a secure account deletion API."
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-account-title"
        className="w-full max-w-md overflow-hidden rounded-t-[26px] border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.24)] sm:rounded-[26px]"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
              <AlertTriangle size={22} />
            </span>

            <div>
              <h2
                id="close-account-title"
                className="text-base font-bold tracking-tight text-[#20223A]"
              >{amritStaticT("Close My Account")}</h2>
              <p className="text-xs text-slate-500">
                Permanent account closure
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={amritStaticT("Close dialog")}
            className="flex size-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/80 p-3.5">
            <p className="text-xs font-bold text-rose-800">
              This action may permanently remove your account.
            </p>
            <p className="mt-1 text-[11px] leading-5 text-rose-700">
              Your agency access and associated information may become
              unavailable. Back up important records before proceeding.
            </p>
          </div>

          <div>
            <label
              htmlFor="close-confirmation"
              className="mb-2 block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Type") + " "}<span className="font-mono text-rose-600">CLOSE</span>{" " + amritStaticT("to confirm")}</label>

            <input
              id="close-confirmation"
              type="text"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder={amritStaticT("Type CLOSE")}
              autoComplete="off"
              className="w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm font-medium text-[#20223A] outline-none transition focus:border-rose-400 focus:bg-white focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >{amritStaticT("Cancel")}</button>

            <button
              type="button"
              disabled={!isConfirmed}
              onClick={handleConfirm}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={15} />{amritStaticT("Confirm Closure")}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [activeSection, setActiveSection] = useState("agency");
  const [activeMobileGroup, setActiveMobileGroup] = useState("agency");
  const [activeMobileDetail, setActiveMobileDetail] = useState(false);
  const [showCloseAccount, setShowCloseAccount] = useState(false);

  const [agencyLogo, setAgencyLogo] = useState("");
  const [agencyName, setAgencyName] = useState("Amrit Jal");
  const [logoFailed, setLogoFailed] = useState(false);

  const [jarBalance, setJarBalance] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);

  const [balancePending,setBalancePending]=useState({jars:true,wallet:true});
  const balanceLoading=balancePending.jars||balancePending.wallet;
  const balanceRequests=useRef({jars:0,wallet:0});
  const [balanceErrors, setBalanceErrors] = useState({
    jars: false,
    wallet: false,
  });

  // Load existing agency logo and name
  const loadAgencyBranding = useCallback(async () => {
    try {
      const result = await getAgencyProfile();
      const nextLogo = result?.settings?.business_logo_url || "";

      setAgencyLogo(nextLogo);
      setAgencyName(result?.business?.name || "Amrit Jal");
      setLogoFailed(false);
    } catch (error) {
      console.error("Unable to load agency branding:", error);
    }
  }, []);

  // Refresh only the balance affected by an event. No counterpart data read.
  const loadBalances=useCallback(async(scope)=>{
    const kinds=scope==="jars"||scope==="wallet"?[scope]:["jars","wallet"];
    await Promise.all(kinds.map(async kind=>{
      const seq=++balanceRequests.current[kind];
      setBalancePending(old=>({...old,[kind]:true}));
      try{
        const value=kind==="jars"?await jarService.getAvailableStock():Number((await getOwnerWallet()).balance);
        if(seq!==balanceRequests.current[kind])return;
        if(kind==="jars")setJarBalance(Number(value));else setWalletBalance(Number(value));
        setBalanceErrors(old=>({...old,[kind]:false}));
      }catch(error){if(seq===balanceRequests.current[kind])setBalanceErrors(old=>({...old,[kind]:true}));}
      finally{if(seq===balanceRequests.current[kind])setBalancePending(old=>({...old,[kind]:false}));}
    }));
  }, []);

  useEffect(() => {
    void loadAgencyBranding();
    void loadBalances();

    const handleBusinessUpdate = () => void loadAgencyBranding();
    const handleJarUpdate = () => void loadBalances("jars");
    const handleWalletUpdate = () => void loadBalances("wallet");

    window.addEventListener("amrit-jal-business-updated", handleBusinessUpdate);
    window.addEventListener("amrit-jal-jars-updated", handleJarUpdate);
    window.addEventListener("amrit-jal-wallet-updated", handleWalletUpdate);

    return () => {
      window.removeEventListener(
        "amrit-jal-business-updated",
        handleBusinessUpdate
      );
      window.removeEventListener("amrit-jal-jars-updated", handleJarUpdate);
      window.removeEventListener(
        "amrit-jal-wallet-updated",
        handleWalletUpdate
      );
    };
  }, [loadAgencyBranding, loadBalances]);

  // SEO metadata
  useEffect(() => {
    document.title = "Settings | JalVyapar";

    const setMeta = (name, content) => {
      let element = document.querySelector(`meta[name="${name}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    setMeta(
      "description",
      "Manage your JalVyapar account, agency profile, wallet, bank details, UPI settings and business information."
    );
    setMeta("robots", "noindex, nofollow, noarchive");
    setMeta("googlebot", "noindex, nofollow, noarchive");
  }, []);

  // Close modal with Escape
  useEffect(() => {
    if (!showCloseAccount) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowCloseAccount(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [showCloseAccount]);

  const activeItem = settingsGroups
    .flatMap((group) => group.items)
    .find((item) => item.id === activeSection);

  const ActiveComponent = activeItem?.component;

  const mobileItems =
    settingsGroups.find((group) =>
      activeMobileGroup === "agency"
        ? group.title === "Agency Profile"
        : group.title === "User Profile"
    )?.items ?? [];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F4F5F8] font-sans text-[#20223A] antialiased lg:px-8 lg:py-6 xl:px-10">
      <div className="mx-auto w-full max-w-[1640px]">
        {/* =====================================
            MOBILE LAYOUT (< 1024px) — SINGLE UNIFIED HEADER
        ===================================== */}
        <ResponsiveOnly at="lg" wide={false}>{()=>(<div className="flex min-h-screen flex-col lg:hidden">
          <header className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-[#171B35] via-[#30366A] to-[#5965D8] px-4 pb-5 pt-4 text-white shadow-[0_20px_50px_rgba(23,27,53,0.22)]">
            <div className="pointer-events-none absolute -right-12 -top-16 size-48 rounded-full border-[28px] border-white/[0.08]" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 size-40 rounded-full bg-[#C6F36A]/[0.10] blur-3xl" />

            {/* Top Action Bar */}
            <div className="relative flex items-center justify-between gap-3">
              {activeMobileDetail ? (
                <button
                  type="button"
                  aria-label={amritStaticT("Back to settings")}
                  onClick={() => setActiveMobileDetail(false)}
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.12] text-white transition active:scale-95"
                >
                  <ArrowLeft size={19} />
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={amritStaticT("Open navigation")}
                  onClick={() =>
                    window.dispatchEvent(new Event("amrit-jal-open-sidebar"))
                  }
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-white transition active:scale-95"
                >
                  <Menu size={20} />
                </button>
              )}

              <div className="min-w-0 flex-1 text-center">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#D9E0FF]/80">
                  {activeMobileDetail
                    ? activeMobileGroup === "agency"
                      ? "Agency Settings"
                      : "User Settings"
                    : "Workspace Settings"}
                </p>
                {activeMobileDetail && activeItem && (
                  <h1 className="mt-0.5 truncate text-[15px] font-bold tracking-tight text-white">
                    {activeItem.label}
                  </h1>
                )}
              </div>

              <button
                type="button"
                onClick={() => void loadBalances()}
                disabled={balanceLoading}
                aria-label={amritStaticT("Refresh balances")}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.08] text-[#D9E0FF] transition active:scale-95 disabled:opacity-50"
              >
                <RefreshCw
                  size={18}
                  className={balanceLoading ? "animate-spin" : ""}
                />
              </button>
            </div>

            {/* Single Centered Agency Logo + Name + Balance Pills */}
            {!activeMobileDetail && (
              <div className="relative mt-3 flex flex-col items-center text-center">
                <div className="flex size-16 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/25 bg-white shadow-md">
                  {agencyLogo && !logoFailed ? (
                    <img
                      src={agencyLogo}
                      alt={`${agencyName} logo`}
                      className="size-full object-contain p-1.5"
                      onError={() => setLogoFailed(true)}
                    />
                  ) : (
                    <Droplets size={30} className="text-[#4F46E5]" />
                  )}
                </div>

                <h1 className="mt-2.5 max-w-[92%] truncate text-[16px] font-bold tracking-tight text-white">
                  {agencyName}
                </h1>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-[#D9E0FF]">
                    <Droplets size={11} className="text-sky-300" />
                    {jarBalance === null ? "— Jars" : `${jarBalance} Jars`}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 font-semibold text-emerald-200">
                    <Wallet size={11} className="text-emerald-300" />
                    {walletBalance === null ? "—" : currency(walletBalance)}
                  </span>
                </div>
              </div>
            )}
          </header>

          {/* Segmented Tab Switcher */}
          {!activeMobileDetail && (
            <div className="px-3 pt-3.5">
              <nav
                aria-label={amritStaticT("Settings sections")}
                className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E6E4DD] bg-white p-1.5 shadow-[0_6px_20px_rgba(32,34,58,0.04)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveMobileGroup("agency");
                    setActiveMobileDetail(false);
                  }}
                  className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    activeMobileGroup === "agency"
                      ? "bg-[#25294D] text-white shadow-[0_6px_16px_rgba(37,41,77,0.22)]"
                      : "text-slate-600 hover:bg-[#FAF9F5]"
                  }`}
                >
                  <Building2 size={15} />{amritStaticT("Agency Profile")}</button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveMobileGroup("user");
                    setActiveMobileDetail(false);
                  }}
                  className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    activeMobileGroup === "user"
                      ? "bg-[#25294D] text-white shadow-[0_6px_16px_rgba(37,41,77,0.22)]"
                      : "text-slate-600 hover:bg-[#FAF9F5]"
                  }`}
                >
                  <UserRound size={15} />{amritStaticT("User Profile")}</button>
              </nav>
            </div>
          )}

          {/* Mobile Content Area */}
          <main className="flex-1 px-3 pb-24 pt-3.5">
            {activeMobileDetail && activeItem && ActiveComponent ? (
              <div className="overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
                <Suspense fallback={<LoadingState message="Loading settings..." compact/>}><ActiveComponent /></Suspense>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {mobileItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveSection(item.id);
                          setActiveMobileDetail(true);
                        }}
                        className="flex min-h-[70px] w-full items-center gap-3.5 rounded-[18px] border border-[#E6E4DD] bg-white p-3.5 text-left shadow-[0_4px_16px_rgba(32,34,58,0.03)] transition active:scale-[0.985]"
                      >
                        <span
                          className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ${item.tone}`}
                        >
                          <Icon size={19} strokeWidth={2} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold leading-5 text-[#20223A]">
                            {item.label}
                          </span>

                          <span className="mt-0.5 block truncate text-[11px] leading-4 text-slate-500">
                            {item.id === "wallet"
                              ? walletBalance === null
                                ? "Wallet balance"
                                : `Current balance: ${currency(walletBalance)}`
                              : item.description}
                          </span>
                        </span>

                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#FAF9F5] text-slate-400">
                          <ChevronRight size={16} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Close Account - Agency Group Only */}
                {activeMobileGroup === "agency" && (
                  <CloseAccountButton
                    onClick={() => setShowCloseAccount(true)}
                  />
                )}
              </>
            )}
          </main>
        </div>)}</ResponsiveOnly>

        {/* =====================================
            DESKTOP LAYOUT (>= 1024px) — REDESIGNED LEFT HEADER + NATURAL STICKY SIDEBAR
        ===================================== */}
        <ResponsiveOnly at="lg" wide={true}>{()=>(<div className="hidden items-start gap-6 lg:grid lg:grid-cols-[315px_minmax(0,1fr)]">
          {/* LEFT SIDEBAR: Natural height (no locked box), sticks smoothly at top-6 when scrolling right panel */}
          <aside className="self-start rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)] lg:sticky lg:top-6">
            {/* Redesigned Executive Sidebar Header */}
            <div className="relative overflow-hidden rounded-t-[24px] bg-gradient-to-br from-[#171B35] via-[#262B52] to-[#3B448B] p-4 text-white">
              {/* Decorative subtle rings */}
              <div className="pointer-events-none absolute -right-6 -top-8 size-28 rounded-full border-[16px] border-white/[0.06]" />
              <div className="pointer-events-none absolute -bottom-10 left-10 size-24 rounded-full bg-indigo-400/15 blur-xl" />

              <div className="relative flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#D9E0FF]">
                  <Sparkles size={10} className="text-amber-300" />
                  Settings Hub
                </span>

                <button
                  type="button"
                  onClick={() => void loadBalances()}
                  disabled={balanceLoading}
                  title={amritStaticT("Refresh balances")}
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-[#D9E0FF] transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw
                    size={13}
                    className={balanceLoading ? "animate-spin" : ""}
                  />
                </button>
              </div>

              <div className="relative mt-3.5 flex items-center gap-3">
                <div className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/20 bg-white shadow-sm">
                  {agencyLogo && !logoFailed ? (
                    <img
                      src={agencyLogo}
                      alt={`${agencyName} logo`}
                      className="size-full object-contain p-1.5"
                      onError={() => setLogoFailed(true)}
                    />
                  ) : (
                    <Droplets size={24} className="text-[#4F46E5]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[13.5px] font-extrabold leading-snug tracking-tight text-white">
                    {agencyName}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    <span>Active Agency</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Balance Tiles */}
            <div className="grid grid-cols-2 gap-2.5 p-3.5">
              <BalanceCard
                title="Balance Jar"
                value={jarBalance === null ? "—" : `${jarBalance} Jars`}
                icon={Droplets}
                loading={balanceLoading && jarBalance === null}
                error={balanceErrors.jars}
                accentClass="bg-sky-50 text-sky-700 ring-sky-100"
              />

              <BalanceCard
                title="Wallet Amount"
                value={walletBalance === null ? "—" : currency(walletBalance)}
                icon={Wallet}
                loading={balanceLoading && walletBalance === null}
                error={balanceErrors.wallet}
                accentClass="bg-emerald-50 text-emerald-700 ring-emerald-100"
              />
            </div>

            {/* Navigation Groups */}
            <div className="border-t border-[#F1EFEA] px-3.5 py-3.5">
              {settingsGroups.map((group) => (
                <section key={group.title} className="mb-4 last:mb-0">
                  <h3 className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    {amritStaticT(group.title)}
                  </h3>

                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveSection(item.id);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          aria-current={isActive ? "page" : undefined}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                            isActive
                              ? "border-[#25294D] bg-[#25294D] text-white shadow-[0_6px_16px_rgba(37,41,77,0.2)]"
                              : "border-transparent text-[#20223A] hover:bg-[#FAF9F5]"
                          }`}
                        >
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                              isActive
                                ? "bg-white/15 text-white"
                                : `ring-1 ${item.tone}`
                            }`}
                          >
                            <Icon size={15} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-bold">
                              {item.label}
                            </span>

                            <span
                              className={`mt-0.5 block truncate text-[10px] ${
                                isActive ? "text-slate-300" : "text-slate-500"
                              }`}
                            >
                              {item.description}
                            </span>
                          </span>

                          <ChevronRight
                            size={14}
                            className={`shrink-0 ${
                              isActive ? "text-white/80" : "text-slate-400"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}

              <PwaSettings />
              <div className="mt-4 border-t border-[#F1EFEA] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCloseAccount(true)}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                >
                  <Trash2 size={14} />{amritStaticT("Close My Account")}</button>
              </div>
            </div>
          </aside>

          {/* SCROLLABLE RIGHT DETAIL PANEL */}
          <main className="min-w-0">
            {ActiveComponent && <Suspense fallback={<LoadingState message="Loading settings..." compact/>}><ActiveComponent /></Suspense>}
          </main>
        </div>)}</ResponsiveOnly>
      </div>

      {/* ACCOUNT CLOSURE MODAL */}
      {showCloseAccount && (
        <CloseAccountModal onClose={() => setShowCloseAccount(false)} />
      )}
    </div>
  );
}

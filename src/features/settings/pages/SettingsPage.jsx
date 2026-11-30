
import { useCallback, useEffect, useState } from "react";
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
  Droplets,
  RefreshCw,
  X,
  AlertTriangle,
  Trash2,
} from "lucide-react";

import UserProfileForm from "../components/UserProfileForm";
import UpdatePasswordForm from "../components/UpdatePasswordForm";
import WalletAmountForm from "../components/WalletAmountForm";
import BusinessProfileForm from "../components/BusinessProfileForm";
import BankDetailsForm from "../components/BankDetailsForm";
import UPIDetailsForm from "../components/UPIDetailsForm";
import AgencyLocationForm from "../components/AgencyLocationForm";
import AdditionalDetailsForm from "../components/AdditionalDetailsForm";

import { jarService } from "../../jars/services/jarService";
import { getOwnerWallet } from "../services/walletService";
import { getAgencyProfile } from "../services/settingsService";

const settingsGroups = [
  {
    title: "User Profile",
    items: [
      {
        id: "profile",
        label: "User Profile",
        description: "Update your basic details.",
        icon: UserRound,
        component: UserProfileForm,
      },
      {
        id: "password",
        label: "Change Password",
        description: "Change your account password.",
        icon: LockKeyhole,
        component: UpdatePasswordForm,
      },
      {
        id: "wallet",
        label: "Wallet Amount",
        description: "Update your wallet balance.",
        icon: Wallet,
        component: WalletAmountForm,
      },
    ],
  },
  {
    title: "Agency Profile",
    items: [
      {
        id: "agency",
        label: "Agency Profile",
        description: "Agency profile details.",
        icon: Building2,
        component: BusinessProfileForm,
      },
      {
        id: "bank",
        label: "Bank Details",
        description: "Bank account information.",
        icon: Landmark,
        component: BankDetailsForm,
      },
      {
        id: "upi",
        label: "UPI Details",
        description: "UPI and QR payment setup.",
        icon: Smartphone,
        component: UPIDetailsForm,
      },
      {
        id: "location",
        label: "Agency Location",
        description: "Update agency location.",
        icon: MapPin,
        component: AgencyLocationForm,
      },
      {
        id: "additional",
        label: "Agency Additional Detail",
        description: "Signature, invoice and messaging.",
        icon: FileText,
        component: AdditionalDetailsForm,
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
}) {
  return (
    <div className="rounded-xl border border-[#DCE8EA] bg-[#F0F6F7] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#8299A5]">
          {title}
        </p>
        <Icon size={16} className="text-[#087F8C]" />
      </div>

      <p className="mt-2 break-words text-xl font-bold text-[#102D3A]">
        {loading ? "Loading..." : error ? "Unavailable" : value}
      </p>

      {error && (
        <p className="mt-1 text-[11px] text-red-600">
          Could not load balance
        </p>
      )}
    </div>
  );
}

function CloseAccountButton({ onClick }) {
  return (
    <div className="mt-5 border-t border-[#E5EAEC] pt-4">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#DF5260] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#CB3E4D] active:scale-[0.99]"
      >
        <Trash2 size={17} />
        Close My Account
      </button>

      <p className="mt-2 text-center text-[10px] leading-4 text-[#9AA5AA]">
        Account closure is permanent. Please proceed carefully.
      </p>
    </div>
  );
}

function CloseAccountModal({ onClose }) {
  const [confirmation, setConfirmation] = useState("");

  const isConfirmed =
    confirmation.trim().toUpperCase() === "CLOSE";

  const handleConfirm = () => {
    if (!isConfirmed) return;

    alert(
      "Account deletion is not connected yet. Please connect a secure account deletion API."
    );

    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="close-account-title"
        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[#EEF0F1] p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertTriangle size={23} />
            </span>

            <div>
              <h2
                id="close-account-title"
                className="text-lg font-bold text-[#172D38]"
              >
                Close My Account
              </h2>
              <p className="text-xs text-[#839198]">
                Permanent account closure
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-[#839198] hover:bg-gray-100"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-red-100 bg-red-50 p-3.5">
            <p className="text-sm font-semibold text-red-700">
              This action may permanently remove your account.
            </p>
            <p className="mt-1 text-xs leading-5 text-red-600">
              Your agency access and associated information may
              become unavailable. Back up important records
              before proceeding.
            </p>
          </div>

          <div>
            <label
              htmlFor="close-confirmation"
              className="mb-2 block text-sm font-semibold text-[#344B56]"
            >
              Type CLOSE to confirm
            </label>

            <input
              id="close-confirmation"
              type="text"
              value={confirmation}
              onChange={(event) =>
                setConfirmation(event.target.value)
              }
              placeholder="Type CLOSE"
              autoComplete="off"
              className="w-full rounded-lg border border-[#DCE5E8] px-3 py-3 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-[#DCE5E8] px-4 py-3 text-sm font-semibold text-[#536873] hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={!isConfirmed}
              onClick={handleConfirm}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 size={16} />
              Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("agency");
  const [activeMobileGroup, setActiveMobileGroup] = useState("agency");
  const [activeMobileDetail, setActiveMobileDetail] = useState(false);
  const [showCloseAccount, setShowCloseAccount] = useState(false);

  const [agencyLogo, setAgencyLogo] = useState("");
  const [agencyName, setAgencyName] = useState("Amrit Jal");
  const [logoFailed, setLogoFailed] = useState(false);

  const [jarBalance, setJarBalance] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);

  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceErrors, setBalanceErrors] = useState({
    jars: false,
    wallet: false,
  });

  // Load existing agency logo and name.
  const loadAgencyBranding = useCallback(async () => {
    try {
      const result = await getAgencyProfile();

      const nextLogo =
        result?.settings?.business_logo_url || "";

      setAgencyLogo(nextLogo);
      setAgencyName(result?.business?.name || "Amrit Jal");
      setLogoFailed(false);
    } catch (error) {
      console.error("Unable to load agency branding:", error);
    }
  }, []);

  // Load balances.
  const loadBalances = useCallback(async () => {
    setBalanceLoading(true);

    try {
      const [jarResult, walletResult] = await Promise.allSettled([
        jarService.getInventorySummary(),
        getOwnerWallet(),
      ]);

      if (jarResult.status === "fulfilled") {
        setJarBalance(Number(jarResult.value.available));
      }

      if (walletResult.status === "fulfilled") {
        setWalletBalance(Number(walletResult.value.balance));
      }

      setBalanceErrors({
        jars: jarResult.status === "rejected",
        wallet: walletResult.status === "rejected",
      });
    } finally {
      setBalanceLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgencyBranding();
    void loadBalances();

    const handleBusinessUpdate = () => {
      void loadAgencyBranding();
    };

    const handleJarUpdate = () => {
      void loadBalances();
    };

    const handleWalletUpdate = () => {
      void loadBalances();
    };

    window.addEventListener(
      "amrit-jal-business-updated",
      handleBusinessUpdate
    );

    window.addEventListener(
      "amrit-jal-jars-updated",
      handleJarUpdate
    );

    window.addEventListener(
      "amrit-jal-wallet-updated",
      handleWalletUpdate
    );

    return () => {
      window.removeEventListener(
        "amrit-jal-business-updated",
        handleBusinessUpdate
      );

      window.removeEventListener(
        "amrit-jal-jars-updated",
        handleJarUpdate
      );

      window.removeEventListener(
        "amrit-jal-wallet-updated",
        handleWalletUpdate
      );
    };
  }, [loadAgencyBranding, loadBalances]);

  // SEO metadata.
  useEffect(() => {
    document.title = "Settings | Amrit Jal";

    const setMeta = (name, content) => {
      let element = document.querySelector(
        `meta[name="${name}"]`
      );

      if (!element) {
        element = document.createElement("meta");
        element.setAttribute("name", name);
        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    setMeta(
      "description",
      "Manage your Amrit Jal account, agency profile, wallet, bank details, UPI settings and business information."
    );

    setMeta("robots", "noindex, nofollow, noarchive");
    setMeta("googlebot", "noindex, nofollow, noarchive");

    return () => {
      setMeta("robots", "noindex, nofollow, noarchive");
      setMeta("googlebot", "noindex, nofollow, noarchive");
    };
  }, []);

  // Close modal with Escape.
  useEffect(() => {
    if (!showCloseAccount) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowCloseAccount(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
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
    <div className="h-dvh overflow-hidden bg-[#F3F7F8] lg:h-auto lg:min-h-screen lg:overflow-visible lg:px-5 lg:py-5">
      <div className="mx-auto h-full max-w-[1600px] lg:h-auto">

        {/* MOBILE LAYOUT */}
        <div className="flex h-full min-h-0 flex-col overflow-hidden bg-white lg:hidden">

          {/* FIXED CENTRED AGENCY LOGO */}
          <header className="flex h-[112px] shrink-0 flex-col items-center justify-center border-b border-[#E8EFF0] bg-white px-4">
            <div className="flex size-[68px] items-center justify-center overflow-hidden rounded-full border border-[#E5ECEE] bg-white shadow-sm">
              {agencyLogo && !logoFailed ? (
                <img
                  src={agencyLogo}
                  alt={`${agencyName} logo`}
                  className="size-full object-contain p-1.5"
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                <Droplets
                  size={34}
                  className="text-[#079DB8]"
                />
              )}
            </div>

            <p className="mt-1 max-w-[90%] truncate text-[12px] font-semibold text-[#506875]">
              {agencyName}
            </p>
          </header>

          {/* FIXED SECTION TABS */}
          <nav
            aria-label="Settings sections"
            className="z-40 grid shrink-0 grid-cols-2 border-b border-[#E2E8EA] bg-white px-3 pt-1 shadow-[0_3px_12px_rgba(16,45,58,0.04)]"
          >
            <button
              type="button"
              onClick={() => {
                setActiveMobileGroup("agency");
                setActiveMobileDetail(false);
              }}
              className={`relative flex min-h-12 items-center justify-center px-2 text-sm font-semibold transition ${
                activeMobileGroup === "agency"
                  ? "text-[#079DB8]"
                  : "text-[#7B898F]"
              }`}
            >
              Agency Profile

              {activeMobileGroup === "agency" && (
                <span className="absolute inset-x-7 bottom-0 h-[3px] rounded-full bg-[#079DB8]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMobileGroup("user");
                setActiveMobileDetail(false);
              }}
              className={`relative flex min-h-12 items-center justify-center px-2 text-sm font-semibold transition ${
                activeMobileGroup === "user"
                  ? "text-[#079DB8]"
                  : "text-[#7B898F]"
              }`}
            >
              User Profile

              {activeMobileGroup === "user" && (
                <span className="absolute inset-x-7 bottom-0 h-[3px] rounded-full bg-[#079DB8]" />
              )}
            </button>
          </nav>

          {/* ONLY CONTENT AREA SCROLLS */}
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-2 [scrollbar-width:thin]">
            {activeMobileDetail && activeItem && ActiveComponent ? (
              <div>
                <button
                  type="button"
                  onClick={() => setActiveMobileDetail(false)}
                  className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-[#087F8C] hover:bg-[#EAF6F4]"
                >
                  <ChevronRight
                    className="rotate-180"
                    size={18}
                  />
                  Back to{" "}
                  {activeMobileGroup === "agency"
                    ? "Agency Profile"
                    : "User Profile"}
                </button>

                <ActiveComponent />
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#E7ECEE]">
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
                        className="flex min-h-[74px] w-full items-center gap-3 px-1 py-3 text-left transition active:bg-[#F7FAFA]"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center text-[#079DB8]">
                          <Icon size={23} strokeWidth={1.9} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold leading-5 text-[#354650]">
                            {item.label}
                          </span>

                          <span className="mt-0.5 block text-[11px] leading-4 text-[#84939A]">
                            {item.id === "wallet"
                              ? walletBalance === null
                                ? "Wallet balance"
                                : currency(walletBalance)
                              : item.description}
                          </span>
                        </span>

                        <ChevronRight
                          size={19}
                          className="shrink-0 text-[#929DA2]"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* CLOSE ACCOUNT - AGENCY ONLY */}
                {activeMobileGroup === "agency" && (
                  <CloseAccountButton
                    onClick={() => setShowCloseAccount(true)}
                  />
                )}
              </>
            )}
          </main>
        </div>

        {/* DESKTOP LAYOUT */}
        <div className="hidden items-start gap-5 lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">

          {/* SIDEBAR */}
          <aside className="overflow-hidden rounded-xl border border-[#DCE8EA] bg-white shadow-sm">
            <div className="flex flex-col items-center border-b border-[#E7EFF0] px-4 py-4">
              <div className="flex size-16 items-center justify-center overflow-hidden rounded-full border border-[#E5ECEE] bg-white">
                {agencyLogo && !logoFailed ? (
                  <img
                    src={agencyLogo}
                    alt={`${agencyName} logo`}
                    className="size-full object-contain p-1.5"
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  <Droplets
                    size={30}
                    className="text-[#079DB8]"
                  />
                )}
              </div>

              <p className="mt-2 max-w-full truncate text-sm font-bold text-[#102D3A]">
                {agencyName}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3">
              <BalanceCard
                title="Balance Jar"
                value={
                  jarBalance === null
                    ? "—"
                    : `${jarBalance} Jars`
                }
                icon={Droplets}
                loading={balanceLoading && jarBalance === null}
                error={balanceErrors.jars}
              />

              <BalanceCard
                title="Wallet Amount"
                value={
                  walletBalance === null
                    ? "—"
                    : currency(walletBalance)
                }
                icon={Wallet}
                loading={
                  balanceLoading && walletBalance === null
                }
                error={balanceErrors.wallet}
              />
            </div>

            <div className="flex justify-end px-4 pb-3">
              <button
                type="button"
                onClick={() => void loadBalances()}
                disabled={balanceLoading}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#087F8C] hover:text-[#066A75] disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={
                    balanceLoading ? "animate-spin" : ""
                  }
                />
                Refresh balances
              </button>
            </div>

            <div className="border-t border-[#E7EFF0] px-3 py-3">
              {settingsGroups.map((group) => (
                <section
                  key={group.title}
                  className="mb-4 last:mb-0"
                >
                  <h3 className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8BA0AA]">
                    {group.title}
                  </h3>

                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        activeSection === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setActiveSection(item.id)
                          }
                          aria-current={
                            isActive ? "page" : undefined
                          }
                          className={`flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                            isActive
                              ? "border-[#B8DEDC] bg-[#EAF6F4] text-[#102D3A]"
                              : "border-transparent text-[#405866] hover:bg-[#F6FAFA]"
                          }`}
                        >
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
                              isActive
                                ? "bg-[#087F8C] text-white"
                                : "bg-[#EFF4F5] text-[#087F8C]"
                            }`}
                          >
                            <Icon size={17} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-semibold">
                              {item.label}
                            </span>

                            <span className="mt-0.5 block truncate text-[10px] text-[#879BA5]">
                              {item.description}
                            </span>
                          </span>

                          <ChevronRight
                            size={15}
                            className="shrink-0 text-[#9BAEB6]"
                          />
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}

              <div className="mt-4 border-t border-[#E5EAEC] pt-4">
                <button
                  type="button"
                  onClick={() => setShowCloseAccount(true)}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#DF5260] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#CB3E4D]"
                >
                  <Trash2 size={15} />
                  Close My Account
                </button>
              </div>
            </div>
          </aside>

          {/* DESKTOP DETAIL */}
          <main className="min-w-0">
            {ActiveComponent && <ActiveComponent />}
          </main>
        </div>
      </div>

      {/* ACCOUNT CLOSURE MODAL */}
      {showCloseAccount && (
        <CloseAccountModal
          onClose={() => setShowCloseAccount(false)}
        />
      )}
    </div>
  );
}

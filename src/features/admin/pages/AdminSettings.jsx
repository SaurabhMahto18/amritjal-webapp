import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../../lib/supabase";
import {
  ShieldCheck,
  ShieldAlert,
  UserRound,
  Mail,
  CalendarDays,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  KeyRound,
  LogOut,
  Clock3,
  Fingerprint,
  AlertTriangle,
  Check,
  Copy,
  Sparkles,
  X,
  ChevronRight,
  SlidersHorizontal,
  Wand2,
  MonitorSmartphone,
  Shield,
  Lock,
  QrCode,
  Download,
  Unlock,
} from "lucide-react";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getInitials(email = "") {
  return email.split("@")[0].slice(0, 2).toUpperCase() || "HQ";
}

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "Not entered" };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { score: 1, label: "Weak" };
  if (score <= 4) return { score: 2, label: "Medium" };
  return { score: 3, label: "Strong" };
}

function generateSecurePassword(length = 16) {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%&*_-+=";
  const all = upper + lower + digits + symbols;

  const array = new Uint32Array(length);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < length; i++) {
      array[i] = Math.floor(Math.random() * 100000);
    }
  }

  const chars = [
    upper[array[0] % upper.length],
    lower[array[1] % lower.length],
    digits[array[2] % digits.length],
    symbols[array[3] % symbols.length],
  ];

  for (let i = 4; i < length; i++) {
    chars.push(all[array[i] % all.length]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = array[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

function getDeviceSnapshot() {
  if (typeof navigator === "undefined") {
    return { browser: "Web Console", os: "Workstation", viewport: "Desktop" };
  }
  const ua = navigator.userAgent || "";
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Safari/")) browser = "Apple Safari";

  let os = "Workstation";
  if (ua.includes("Android")) os = "Android Device";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS / iPadOS";
  else if (ua.includes("Windows")) os = "Windows OS";
  else if (ua.includes("Mac OS")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";

  const viewport =
    typeof window !== "undefined"
      ? `${window.innerWidth} × ${window.innerHeight}px`
      : "Responsive";

  return { browser, os, viewport };
}

function Alert({ type = "error", children, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const styles = {
    error: "border-rose-200 bg-rose-50 text-rose-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
  };

  return (
    <div
      role="alert"
      className={`hq-fade-up flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium sm:text-sm ${styles[type]}`}
    >
      {type === "success" ? (
        <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />
      ) : (
        <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      )}

      <div className="flex-1 leading-relaxed">{children}</div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={amritStaticT("Dismiss message")}
          className="rounded-lg p-1 text-current/70 transition hover:bg-black/5"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function SettingRow({
  icon: Icon,
  label,
  description,
  value,
  mono = false,
  copyable = false,
  badge = null,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex flex-col justify-between gap-2.5 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
          <Icon size={15} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 sm:text-sm">{label}</p>
          {description && (
            <p className="mt-0.5 text-[11px] text-slate-500">{description}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pl-11 sm:justify-end sm:pl-0">
        {badge ? (
          badge
        ) : (
          <span
            className={`break-all text-xs font-bold text-slate-900 sm:text-right sm:text-sm ${
              mono ? "font-mono text-[11px] text-slate-700 sm:text-xs" : ""
            }`}
          >
            {value || "—"}
          </span>
        )}

        {copyable && value && (
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${label}`}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95"
          >
            {copied ? (
              <>
                <Check size={12} className="text-emerald-600" />
                <span className="text-emerald-700">{amritStaticT("Copied")}</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>{amritStaticT("Copy")}</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

const SETTINGS_SECTIONS = [
  {
    id: "general",
    label: "Account & Posture",
    hint: "Identity & security score",
    icon: UserRound,
  },
  {
    id: "security",
    label: "Password & 2FA",
    hint: "Keys & authenticator MFA",
    icon: LockKeyhole,
  },
  {
    id: "session",
    label: "Device & Lock",
    hint: "Screen lock & sign out",
    icon: MonitorSmartphone,
  },
];

const LOCK_STORAGE_KEY = "amrit_jal_hq_locked";

export default function AdminSettings() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);

  const [activeSection, setActiveSection] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Password state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [copiedGenerated, setCopiedGenerated] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // 2FA / MFA state
  const [mfaFactors, setMfaFactors] = useState([]);
  const [mfaEnrolling, setMfaEnrolling] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null); // { id, qr_code, secret }
  const [mfaCode, setMfaCode] = useState("");
  const [mfaVerifying, setMfaVerifying] = useState(false);

  // Quick Console Lock Screen state
  const [isLocked, setIsLocked] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem(LOCK_STORAGE_KEY) === "1";
  });
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const device = useMemo(() => getDeviceSnapshot(), []);

  // SEO & Private Admin Indexing Guard
  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Console Settings | Amrit Jal HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    const prevContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = prevTitle;
      if (existed) {
        if (prevContent !== null) robotsMeta.setAttribute("content", prevContent);
        else robotsMeta.removeAttribute("content");
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  const loadMfaFactors = useCallback(async () => {
    try {
      if (!supabase.auth?.mfa?.listFactors) return;
      const { data, error: mfaErr } = await supabase.auth.mfa.listFactors();
      if (!mfaErr && data) {
        setMfaFactors(data.totp || []);
      }
    } catch {
      // MFA optional depending on project config
    }
  }, []);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !currentUser) {
        throw new Error("Unable to load your administrator account.");
      }

      const { data: adminData, error: adminError } = await supabase
        .from("platform_admins")
        .select("user_id, role, is_active, created_at, updated_at")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (adminError) throw adminError;

      setUser(currentUser);
      setAdmin(adminData);
      await loadMfaFactors();
    } catch (err) {
      setError(err.message || "Unable to load admin settings.");
    } finally {
      setLoading(false);
    }
  }, [loadMfaFactors]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const isAuthorized = Boolean(
    user && admin && admin.user_id === user.id && admin.is_active
  );

  const verifiedTotpFactor = useMemo(
    () => mfaFactors.find((f) => f.status === "verified") || null,
    [mfaFactors]
  );

  // Interactive Security Readiness Checklist (includes 2FA status)
  const securityChecklist = useMemo(() => {
    const items = [
      {
        label: "Active Platform Admin Clearance",
        passed: isAuthorized,
      },
      {
        label: "Verified Primary Email Address",
        passed: Boolean(user?.email_confirmed_at),
      },
      {
        label: "2FA Authenticator App Enrolled",
        passed: Boolean(verifiedTotpFactor),
      },
      {
        label: "Encrypted HTTPS Console Session",
        passed:
          typeof window === "undefined" ||
          window.location.protocol === "https:" ||
          window.location.hostname === "localhost",
      },
    ];
    const passedCount = items.filter((i) => i.passed).length;
    const score = Math.round((passedCount / items.length) * 100);
    return { items, score, passedCount };
  }, [isAuthorized, user, verifiedTotpFactor]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const passwordRules = useMemo(
    () => [
      { label: "8+ chars", met: password.length >= 8 },
      { label: "Uppercase", met: /[A-Z]/.test(password) },
      { label: "Number", met: /[0-9]/.test(password) },
      { label: "Symbol", met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const passwordsMatch =
    password.length > 0 &&
    confirmPassword.length > 0 &&
    password === confirmPassword;

  function handleGeneratePassword() {
    const generated = generateSecurePassword(16);
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    setShowConfirmPassword(true);
    setCopiedGenerated(false);
    setError("");
    setMessage("");
  }

  async function handleCopyGeneratedPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopiedGenerated(true);
      setTimeout(() => setCopiedGenerated(false), 1800);
    } catch {
      // ignore
    }
  }

  async function updatePassword(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!isAuthorized) {
      setError("Active platform admin verification is required.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (strength.score < 2) {
      setError("Please choose a stronger password.");
      return;
    }

    setSaving(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) throw updateError;

      setMessage("Your administrator password has been updated.");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch (err) {
      setError(err.message || "Password update failed.");
    } finally {
      setSaving(false);
    }
  }

  // Start 2FA TOTP Enrollment
  async function handleStartMfaEnroll() {
    setError("");
    setMessage("");
    setMfaEnrolling(true);

    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Amrit Jal HQ Authenticator",
      });

      if (enrollError) throw enrollError;

      setMfaSetupData({
        id: data.id,
        qr_code: data.totp?.qr_code || "",
        secret: data.totp?.secret || "",
      });
      setMfaCode("");
    } catch (err) {
      setError(
        err.message ||
          "Unable to start 2FA setup. Ensure TOTP MFA is enabled in Supabase Auth."
      );
    } finally {
      setMfaEnrolling(false);
    }
  }

  // Verify 6-digit OTP to activate 2FA
  async function handleVerifyMfaEnroll(event) {
    event.preventDefault();
    if (!mfaSetupData?.id || mfaCode.trim().length < 6) return;

    setMfaVerifying(true);
    setError("");
    setMessage("");

    try {
      const { error: verifyError } =
        await supabase.auth.mfa.challengeAndVerify({
          factorId: mfaSetupData.id,
          code: mfaCode.trim(),
        });

      if (verifyError) throw verifyError;

      setMfaSetupData(null);
      setMfaCode("");
      setMessage("Two-factor authentication (2FA) is now active on your account.");
      await loadMfaFactors();
    } catch (err) {
      setError(err.message || "Invalid 6-digit code. Please try again.");
    } finally {
      setMfaVerifying(false);
    }
  }

  // Disable / Unenroll 2FA
  async function handleUnenrollMfa() {
    if (!verifiedTotpFactor) return;
    if (
      !window.confirm(
        "Remove 2FA authenticator protection from your HQ admin account?"
      )
    ) {
      return;
    }

    setMfaVerifying(true);
    setError("");
    setMessage("");

    try {
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: verifiedTotpFactor.id,
      });

      if (unenrollError) throw unenrollError;

      setMessage("Two-factor authentication has been removed.");
      await loadMfaFactors();
    } catch (err) {
      setError(err.message || "Unable to remove 2FA factor.");
    } finally {
      setMfaVerifying(false);
    }
  }

  // Export Sanitized Security Audit Snapshot (JSON)
  function handleExportDiagnostics() {
    const payload = {
      exported_at: new Date().toISOString(),
      console: "Amrit Jal HQ",
      operator: {
        uuid: user?.id || null,
        email: user?.email || null,
        role: admin?.role || null,
        is_active: Boolean(admin?.is_active),
        email_verified: Boolean(user?.email_confirmed_at),
        provisioned_at: admin?.created_at || user?.created_at || null,
      },
      security_posture: {
        readiness_score_pct: securityChecklist.score,
        mfa_totp_enabled: Boolean(verifiedTotpFactor),
        checks: securityChecklist.items,
      },
      workstation: device,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hq-security-posture-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Lock & Unlock Console Screen
  function handleLockConsole() {
    sessionStorage.setItem(LOCK_STORAGE_KEY, "1");
    setUnlockPassword("");
    setUnlockError("");
    setIsLocked(true);
  }

  async function handleUnlockConsole(event) {
    event.preventDefault();
    if (!user?.email || !unlockPassword) return;

    setUnlocking(true);
    setUnlockError("");

    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: unlockPassword,
      });

      if (authErr) throw authErr;

      sessionStorage.removeItem(LOCK_STORAGE_KEY);
      setIsLocked(false);
      setUnlockPassword("");
    } catch {
      setUnlockError("Incorrect password. Please try again or sign out.");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleSignOut() {
    const confirmed = window.confirm(
      "Are you sure you want to sign out of the HQ admin console?"
    );
    if (!confirmed) return;

    setSigningOut(true);
    setError("");

    try {
      sessionStorage.removeItem(LOCK_STORAGE_KEY);
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;

      window.location.replace("/admin/login");
    } catch (err) {
      setError(err.message || "Unable to sign out.");
      setSigningOut(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-[#090D16]" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-44 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-4" />
          <div className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-8" />
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={amritStaticT("Administrator console settings")}
      className="w-full min-w-0 space-y-4 sm:space-y-5"
    >
      {/* Keyframe animations */}
      <style>{`
        @keyframes hqFadeUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hq-fade-up {
          animation: hqFadeUp 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* ALERTS */}
      {error && (
        <Alert type="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {message && (
        <Alert type="success" onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}

      {!isAuthorized && (
        <Alert type="warning">
          Your account does not have active platform administrator access.
          Security controls are locked.
        </Alert>
      )}

      {/* OBSIDIAN HERO OPERATOR DOSSIER BANNER (No duplicate page header or refresh button) */}
      <div className="hq-fade-up relative overflow-hidden rounded-2xl border border-slate-800 bg-[#090D16] p-4 text-white shadow-sm sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/25 blur-2xl"
        />

        <div className="relative flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 font-mono text-base font-black text-[#051B11] shadow-md shadow-emerald-500/20 sm:h-13 sm:w-13 sm:text-lg">
              {getInitials(user?.email)}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#090D16] ${
                  isAuthorized ? "bg-emerald-400" : "bg-rose-500"
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-bold text-white sm:text-base">
                  {user?.email || "HQ Operator"}
                </p>

                {admin?.role && (
                  <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-300 ring-1 ring-indigo-400/30">
                    {admin.role.replaceAll("_", " ")}
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-xs text-slate-400">
                Amrit Jal HQ Platform Operator · Active since{" "}
                <span className="text-slate-200">
                  {formatDate(admin?.created_at || user?.created_at)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={handleLockConsole}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-200 transition hover:border-emerald-400/50 hover:bg-white/15 hover:text-white"
            >
              <Lock size={12} className="text-emerald-400" />
              <span>Lock Screen</span>
            </button>

            {isAuthorized ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <ShieldCheck size={13} />
                <span>Verified Access</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                <ShieldAlert size={13} />
                <span>Restricted</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* HYBRID SETTINGS WORKSPACE: CRISP WHITE NAVIGATION RAIL + CONTENT PANEL */}
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-5">
        {/* SETTINGS NAVIGATION */}
        <nav
          aria-label={amritStaticT("Settings sections")}
          className="hq-fade-up rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs lg:sticky lg:top-4 lg:col-span-4 lg:p-2.5"
        >
          <div className="mb-2 hidden items-center gap-2 px-2.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 lg:flex">
            <SlidersHorizontal size={12} className="text-emerald-600" />
            <span>Console Preferences</span>
          </div>

          <div className="grid grid-cols-3 gap-1 lg:flex lg:flex-col lg:gap-1.5">
            {SETTINGS_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isSelected = activeSection === section.id;
              const isDanger = section.id === "session";

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={isSelected ? "page" : undefined}
                  className={`group flex flex-col items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 text-center transition-all lg:flex-row lg:justify-between lg:px-3.5 lg:py-3 lg:text-left ${
                    isSelected
                      ? "bg-[#090D16] text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1.5 lg:flex-row lg:gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors lg:h-8 lg:w-8 ${
                        isSelected
                          ? isDanger
                            ? "bg-rose-500/20 text-rose-400"
                            : "bg-emerald-500/20 text-emerald-400"
                          : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-900"
                      }`}
                    >
                      <Icon size={15} />
                    </span>

                    <div className="min-w-0">
                      <span className="block truncate text-[11px] font-bold leading-tight sm:text-xs lg:text-sm">
                        {section.label}
                      </span>
                      <span className="mt-0.5 hidden truncate text-[11px] text-slate-400 lg:block">
                        {section.hint}
                      </span>
                    </div>
                  </div>

                  <ChevronRight
                    size={15}
                    className={`hidden shrink-0 transition-transform lg:block ${
                      isSelected
                        ? "translate-x-0.5 text-emerald-400"
                        : "text-slate-300 group-hover:text-slate-500"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </nav>

        {/* ACTIVE SETTINGS PANEL */}
        <div className="min-w-0 lg:col-span-8">
          {/* PANEL 1: ACCOUNT & SECURITY POSTURE */}
          {activeSection === "general" && (
            <div key="general" className="hq-fade-up space-y-4">
              {/* Live Security Posture Widget + Export Diagnostics */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80">
                      <Shield size={16} />
                    </span>
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 sm:text-sm">{amritStaticT("Account Security Readiness")}</h2>
                      <p className="text-[11px] text-slate-500">
                        {securityChecklist.passedCount}{" " + amritStaticT("of")}{" "}
                        {securityChecklist.items.length} security checks passed
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportDiagnostics}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      <Download size={13} className="text-emerald-600" />
                      <span>Export JSON</span>
                    </button>

                    <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                      {securityChecklist.score}%
                    </span>
                  </div>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    style={{ width: `${securityChecklist.score}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#090D16] to-emerald-500 transition-all duration-500"
                  />
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {securityChecklist.items.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700"
                    >
                      {item.passed ? (
                        <CheckCircle2
                          size={14}
                          className="shrink-0 text-emerald-600"
                        />
                      ) : (
                        <AlertTriangle
                          size={14}
                          className="shrink-0 text-amber-500"
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Operator Metadata Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-6">
                <div className="mb-4 border-b border-slate-100 pb-3.5">
                  <h3 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("Operator Identity & Clearance")}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Read-only authentication record and platform admin role
                    assignment.
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  <SettingRow
                    icon={Fingerprint}
                    label="Operator UUID"
                    description="Unique Supabase authentication identifier"
                    value={user?.id}
                    mono
                    copyable
                  />

                  <SettingRow
                    icon={Mail}
                    label="Primary Email"
                    description="Verified login address for HQ access"
                    value={user?.email}
                    badge={
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                        <Check size={12} />
                        {user?.email_confirmed_at ? amritStaticT("Verified") : amritStaticT("Pending")}
                      </span>
                    }
                  />

                  <SettingRow
                    icon={KeyRound}
                    label="Clearance Role"
                    description="Assigned permission tier in platform_admins"
                    value={admin?.role?.replaceAll("_", " ") || "—"}
                  />

                  <SettingRow
                    icon={CalendarDays}
                    label="Account Provisioned"
                    description="Date your operator profile was created"
                    value={formatDate(user?.created_at)}
                  />

                  <SettingRow
                    icon={Clock3}
                    label="Last Role Sync"
                    description="Most recent permission record update"
                    value={formatDate(admin?.updated_at)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* PANEL 2: PASSWORD GENERATOR & 2FA AUTHENTICATOR */}
          {activeSection === "security" && (
            <div key="security" className="hq-fade-up space-y-4">
              {/* New Feature: Two-Factor Authentication (2FA / TOTP) Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                      <QrCode size={17} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("Two-Factor Authentication (2FA)")}</h2>
                        {verifiedTotpFactor ? (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 ring-1 ring-emerald-200">{amritStaticT("Enabled")}</span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-700 ring-1 ring-amber-200">
                            Not Set
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Protect Super Admin sign-ins with a 6-digit authenticator
                        app code (Google Authenticator, Authy, 1Password).
                      </p>
                    </div>
                  </div>

                  {!verifiedTotpFactor && !mfaSetupData && (
                    <button
                      type="button"
                      onClick={handleStartMfaEnroll}
                      disabled={!isAuthorized || mfaEnrolling}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#090D16] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      {mfaEnrolling ? (
                        <LoaderCircle size={14} className="animate-spin" />
                      ) : (
                        <QrCode size={14} className="text-emerald-400" />
                      )}
                      <span>Setup 2FA</span>
                    </button>
                  )}

                  {verifiedTotpFactor && (
                    <button
                      type="button"
                      onClick={handleUnenrollMfa}
                      disabled={mfaVerifying}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
                    >{amritStaticT("Remove 2FA")}</button>
                  )}
                </div>

                {/* Active QR Code Enrollment Box */}
                {mfaSetupData && (
                  <form
                    onSubmit={handleVerifyMfaEnroll}
                    className="mt-4 space-y-4 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4"
                  >
                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      {mfaSetupData.qr_code && (
                        <img
                          src={mfaSetupData.qr_code}
                          alt={amritStaticT("2FA QR Code")}
                          className="h-36 w-36 shrink-0 rounded-xl border border-slate-200 bg-white p-2"
                        />
                      )}

                      <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                        <p className="text-xs font-bold text-slate-900">
                          1. Scan QR code with your Authenticator App
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Or enter this setup key manually:
                        </p>
                        <p className="break-all rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-slate-800">
                          {mfaSetupData.secret}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={mfaCode}
                        onChange={(e) =>
                          setMfaCode(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder={amritStaticT("Enter 6-digit OTP code")}
                        className="h-10 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 font-mono text-sm font-bold tracking-widest text-slate-900 outline-none focus:border-emerald-500"
                      />

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMfaSetupData(null);
                            setMfaCode("");
                          }}
                          className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >{amritStaticT("Cancel")}</button>
                        <button
                          type="submit"
                          disabled={mfaVerifying || mfaCode.length < 6}
                          className="h-10 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-45"
                        >
                          {mfaVerifying ? amritStaticT("Verifying…") : amritStaticT("Verify & Enable")}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>

              {/* Password Rotation & 1-Tap Cryptographic Generator Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-6">
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("Rotate Administrator Password")}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Use at least 8 characters or generate a 16-character
                      cryptographic key.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    disabled={!isAuthorized || saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200/80 transition hover:bg-indigo-100 active:scale-95 disabled:opacity-50"
                  >
                    <Wand2 size={13} />
                    <span>{amritStaticT("Generate Strong Key")}</span>
                  </button>
                </div>

                <form onSubmit={updatePassword} className="space-y-4">
                  {/* NEW PASSWORD */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="hq-new-password"
                        className="text-xs font-bold text-slate-700"
                      >{amritStaticT("New Password")}</label>

                      {password && (
                        <button
                          type="button"
                          onClick={handleCopyGeneratedPassword}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                        >
                          {copiedGenerated ? (
                            <>
                              <Check size={12} />
                              <span>Copied to clipboard</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>Copy password</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="relative">
                      <input
                        id="hq-new-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder={amritStaticT("Enter strong password")}
                        disabled={!isAuthorized || saving}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 pr-11 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 disabled:opacity-50 sm:text-sm"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label={
                          showPassword ? amritStaticT("Hide password") : amritStaticT("Show password")
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={15} />
                        ) : (
                          <Eye size={15} />
                        )}
                      </button>
                    </div>

                    {password && (
                      <div className="hq-fade-up mt-3 space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-500">
                            Password Strength
                          </span>
                          <span
                            className={`font-mono font-bold ${
                              strength.score === 3
                                ? "text-emerald-700"
                                : strength.score === 2
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            {strength.label}
                          </span>
                        </div>

                        <div className="flex gap-1.5">
                          {[1, 2, 3].map((level) => (
                            <div
                              key={level}
                              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                                level <= strength.score
                                  ? strength.score === 3
                                    ? "bg-emerald-500"
                                    : strength.score === 2
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                                  : "bg-slate-200"
                              }`}
                            />
                          ))}
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {passwordRules.map((rule) => (
                            <span
                              key={rule.label}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                                rule.met
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                                  : "bg-white text-slate-400 ring-1 ring-slate-200/70"
                              }`}
                            >
                              <Check size={10} />
                              <span>{rule.label}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CONFIRM PASSWORD */}
                  <div>
                    <label
                      htmlFor="hq-confirm-password"
                      className="mb-1.5 block text-xs font-bold text-slate-700"
                    >{amritStaticT("Confirm New Password")}</label>

                    <div className="relative">
                      <input
                        id="hq-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        placeholder={amritStaticT("Re-enter new password")}
                        disabled={!isAuthorized || saving}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 pr-11 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 disabled:opacity-50 sm:text-sm"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        aria-label={
                          showConfirmPassword
                            ? amritStaticT("Hide password")
                            : amritStaticT("Show password")
                        }
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={15} />
                        ) : (
                          <Eye size={15} />
                        )}
                      </button>
                    </div>

                    {confirmPassword && (
                      <p
                        className={`mt-1.5 flex items-center gap-1.5 text-[11px] font-bold ${
                          passwordsMatch ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {passwordsMatch ? (
                          <Check size={13} />
                        ) : (
                          <XCircle size={13} />
                        )}
                        <span>
                          {passwordsMatch
                            ? amritStaticT("Passwords match")
                            : "Passwords do not match"}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end border-t border-slate-100 pt-4">
                    <button
                      type="submit"
                      disabled={
                        saving ||
                        !isAuthorized ||
                        !password ||
                        !confirmPassword ||
                        !passwordsMatch
                      }
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:text-sm"
                    >
                      {saving ? (
                        <>
                          <LoaderCircle size={15} className="animate-spin" />
                          <span>{amritStaticT("Updating Password…")}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={15} />
                          <span>{amritStaticT("Save New Password")}</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* PANEL 3: DEVICE TELEMETRY, QUICK LOCK & SESSION */}
          {activeSection === "session" && (
            <div
              key="session"
              className="hq-fade-up space-y-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-6"
            >
              <div className="border-b border-slate-100 pb-3.5">
                <h2 className="text-sm font-bold text-slate-900 sm:text-base">{amritStaticT("Active Workstation & Session Controls")}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live device fingerprint, instant screen lock, and session
                  termination.
                </p>
              </div>

              {/* Live Workstation Telemetry Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                      <MonitorSmartphone size={18} />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 sm:text-sm">
                        {device.browser} on {device.os}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Signed in as {user?.email || "operator"} ·{" "}
                        {device.viewport}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />{amritStaticT("Active")}</span>
                </div>
              </div>

              {/* New Feature: Instant Console Screen Lock Card */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#090D16] text-emerald-400">
                    <Lock size={16} />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 sm:text-sm">{amritStaticT("Lock HQ Console Screen")}</h3>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Instantly shields sensitive revenue and business data when
                      stepping away from your desk.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLockConsole}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#090D16] px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 active:scale-95 sm:text-sm"
                >
                  <Lock size={14} className="text-emerald-400" />
                  <span>Lock Screen</span>
                </button>
              </div>

              {/* Sign Out Action Card */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                    <LogOut size={16} />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-rose-950 sm:text-sm">{amritStaticT("Sign Out of HQ Console")}</h3>
                    <p className="mt-0.5 text-[11px] text-rose-800/80">
                      Ends your authenticated session on this workstation and
                      returns to the admin login screen.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 active:scale-95 disabled:opacity-50 sm:text-sm"
                >
                  {signingOut ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <LogOut size={15} />
                  )}
                  <span>{signingOut ? "Signing out…" : "Sign Out Now"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FULL-SCREEN OBSIDIAN CONSOLE LOCK OVERLAY */}
      {isLocked && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={amritStaticT("HQ Console Locked")}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[#090D16]/95 p-4 text-white backdrop-blur-md"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-800 bg-[#0D1322] p-6 shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35">
              <Lock size={22} />
            </div>

            <div className="mt-4 text-center">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                Session Shield Active
              </p>
              <h2 className="mt-1 text-lg font-bold text-white">{amritStaticT("Amrit Jal HQ Locked")}</h2>
              <p className="mt-1 truncate text-xs text-slate-400">
                {user?.email || "HQ Operator"}
              </p>
            </div>

            {unlockError && (
              <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-300">
                {unlockError}
              </p>
            )}

            <form onSubmit={handleUnlockConsole} className="mt-4 space-y-3">
              <input
                type="password"
                required
                autoFocus
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                placeholder={amritStaticT("Enter password to unlock…")}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#090D16] px-3.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-500"
              />

              <button
                type="submit"
                disabled={unlocking || !unlockPassword}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-[#051B11] transition hover:bg-emerald-400 disabled:opacity-45 sm:text-sm"
              >
                {unlocking ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Unlock size={15} />
                )}
                <span>{unlocking ? amritStaticT("Verifying…") : "Unlock Console"}</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleSignOut}
              className="mt-3 w-full text-center text-xs font-semibold text-slate-400 transition hover:text-rose-300"
            >{amritStaticT("Sign out instead")}</button>
          </div>
        </div>
      )}
    </section>
  );
}

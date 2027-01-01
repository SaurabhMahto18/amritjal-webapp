import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import LanguageToggle from "../../../components/common/LanguageToggle";
import ThemeToggle from "../../../components/common/ThemeToggle";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
  Loader2,
  ArrowRight,
  Terminal,
  KeyRound,
} from "lucide-react";
import {
  loginPlatformAdmin,
  verifyPlatformAdmin,
} from "../services/adminService";

export default function AdminLogin() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [mountedAnim, setMountedAnim] = useState(false);
  const [error, setError] = useState(location.state?.error || "");

  const redirectTarget = location.state?.from || "/admin/dashboard";

  // ======================================
  // ADMIN LOGIN SEO & PRIVACY PROTECTION
  // ======================================
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Super Admin Login | JalVyapar HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);

    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }

    const previousRobots = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = previousTitle;
      if (existed) {
        if (previousRobots !== null) {
          robotsMeta.setAttribute("content", previousRobots);
        } else {
          robotsMeta.removeAttribute("content");
        }
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  // ======================================
  // EXISTING SESSION CHECK
  // ======================================
  useEffect(() => {
    let mounted = true;

    async function checkExistingSession() {
      try {
        const result = await verifyPlatformAdmin();

        if (!mounted) return;

        if (result.isAdmin) {
          navigate(redirectTarget, { replace: true });
          return;
        }
      } catch (err) {
        console.error("Admin session verification:", err);
      } finally {
        if (mounted) {
          setCheckingSession(false);
          requestAnimationFrame(() => setMountedAnim(true));
        }
      }
    }

    checkExistingSession();

    return () => {
      mounted = false;
    };
  }, [navigate, redirectTarget]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      await loginPlatformAdmin(email, password);

      navigate(redirectTarget, {
        replace: true,
      });
    } catch (err) {
      console.error("Admin login error:", err);

      setError(
        err.message || "Unable to login. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // OBSIDIAN & EMERALD SESSION LOADER
  // ======================================
  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090D16] px-4">
        <div className="relative w-full max-w-[300px] overflow-hidden rounded-2xl border border-slate-800 bg-[#0F1623] p-5 text-center text-white shadow-2xl sm:max-w-xs sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-2xl"
          />

          <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-2xl bg-emerald-500/20 [animation-duration:1.8s]" />
            <span className="absolute inset-0 animate-spin rounded-2xl border-2 border-emerald-500/20 border-t-emerald-400 [animation-duration:1.3s]" />
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/30">
              <ShieldCheck size={22} strokeWidth={2.4} />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Lock size={10} />
              <span>JALVYAPAR HQ</span>
            </div>

            <h1 className="pt-1 text-sm font-bold tracking-tight text-white sm:text-base">
              {t("Verifying Root Session")}
            </h1>

            <p className="text-[11px] leading-relaxed text-slate-400 sm:text-xs">
              {t("Authenticating administrator clearance...")}
            </p>
          </div>

          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="amrit-admin-auth-page relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#090D16] px-3.5 py-6 sm:px-6 sm:py-10">
      {/* SUBTLE GRID + EMERALD AMBIENT GLOW */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.14),transparent_55%)]"
      />

      <div
        className={`relative w-full max-w-[395px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mountedAnim
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-5 scale-[0.97] opacity-0"
        }`}
      >
        {/* MAIN LOGIN CARD */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-white shadow-2xl shadow-black/50">
          {/* OBSIDIAN HQ HEADER */}
          <div className="relative overflow-hidden border-b border-slate-800 bg-[#0F1623] px-5 py-5 text-white sm:px-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-500/20 blur-2xl"
            />

            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/30">
                  <img src="/jalvyapar-mark.svg" alt="" width="34" height="34" className="size-[34px] object-contain"/>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                      JalVyapar
                    </h1>
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-300">
                      HQ
                    </span>
                  </div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    {t("Super Admin Gateway")}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
                <KeyRound size={11} />
                <span>256-BIT</span>
              </span>
            </div>
          </div>

          {/* FORM BODY */}
          <div className="p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-end gap-2"><LanguageToggle compact className="w-[128px]" /><ThemeToggle compact /></div>
            <div className="mb-4">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {t("Sign in to Command Console")}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {t("Enter authorised platform operator credentials.")}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 animate-[fadeIn_200ms_ease-out]"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
              {/* EMAIL */}
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  {t("Operator Email")}
                </label>

                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (error) setError("");
                    }}
                    placeholder="hq@amritjal.in"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >{amritStaticT("Security Password")}</label>

                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (error) setError("");
                    }}
                    placeholder={t("Enter password")}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword ? amritStaticT("Hide password") : amritStaticT("Show password")
                    }
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600 active:scale-95"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* SUBMIT CTA */}
              <button
                type="submit"
                disabled={loading}
                className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:py-3"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <>
                    <span>Enter HQ Console</span>
                    <ArrowRight
                      size={16}
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </>
                )}
              </button>
            </form>

            {/* FOOTER LINK */}
            <div className="mt-4 border-t border-slate-100 pt-3.5 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-emerald-600"
              >
                <ArrowLeft size={13} />
                <span>Return to JalVyapar</span>
              </Link>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-wider text-slate-500">
          Restricted Gateway · Authorised Operators Only
        </p>
      </div>
    </main>
  );
}

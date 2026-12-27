import LanguageToggle from "../../../components/common/LanguageToggle";
import ThemeToggle from "../../../components/common/ThemeToggle";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Droplets,
  Mail,
  LockKeyhole,
  LoaderCircle,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import { useAuthContext } from "../providers/AuthProvider";
import { supabase } from "../../../lib/supabase/client";

export default function LoginPage() {
  const { t } = useLanguage();
  const { signIn } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Login | Amrit Jal";

    const metadata = {
      description:
        "Sign in to Amrit Jal to manage customers, water jar inventory, deliveries and business payments.",
      robots: "noindex, nofollow",
      "theme-color": "#F8FAFC",
    };

    Object.entries(metadata).forEach(([name, content]) => {
      let meta = document.head.querySelector(`meta[name="${name}"]`);

      if (!meta) {
        meta = document.createElement("meta");
        meta.name = name;
        document.head.appendChild(meta);
      }

      meta.content = content;
    });

    return () => {
      document.title = previousTitle;
    };
  }, []);

  const getDestination = () => {
    const destination = location.state?.from;
    if (!destination) return "/dashboard";

    return `${destination.pathname || "/dashboard"}${
      destination.search || ""
    }${destination.hash || ""}`;
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await signIn(email.trim().toLowerCase(), password);
      navigate(getDestination(), { replace: true });
    } catch (err) {
      setError(err.message || "Login nahi ho paya. Details check karein.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    if (googleLoading || loading) return;

    setError("");
    setGoogleLoading(true);

    try {
      const redirectTo = `${window.location.origin}${getDestination()}`;
      const { error: googleError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });

      if (googleError) throw googleError;
    } catch (err) {
      console.error("Google Login Error:", err);
      setError(
        err.message || "Google login nahi ho paya. Please try again."
      );
      setGoogleLoading(false);
    }
  }

  const isSubmitting = loading || googleLoading;
  const inputClass =
    "w-full min-w-0 bg-transparent py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed";

  return (
    <main className="amrit-auth-page relative flex min-h-screen flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,_#E6FAFC_0%,_#F7FAFC_42%,_#F8FAFC_100%)] text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-[-130px] h-96 w-96 rounded-full bg-cyan-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 bottom-[-150px] h-[26rem] w-[26rem] rounded-full bg-blue-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-900/[0.035]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-900/[0.025]" />

      <div className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <section className="w-full max-w-[420px]">
          <div className="mb-4 flex flex-wrap items-center justify-end gap-2"><LanguageToggle compact className="w-[128px]" /><ThemeToggle compact /></div>
          

          <div className="mb-7 text-center">
           
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-cyan-700">
              {t("Welcome back")}
            </p>
            <h1 className="mt-2 text-[2rem] font-extrabold tracking-[-0.045em] text-slate-950 sm:text-[2.15rem]">
              {t("Sign in to Amrit Jal")}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {t("Manage your customers, deliveries and business in one place.")}
            </p>
          </div>

          <div className="relative overflow-hidden rounded-[28px] border border-white/90 bg-white/90 p-5 shadow-[0_28px_80px_-38px_rgba(15,55,75,0.30)] ring-1 ring-slate-200/70 backdrop-blur-xl sm:p-7">
            <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {googleLoading ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <svg
                  viewBox="0 0 48 48"
                  width="19"
                  height="19"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.73 7.18l7.66 5.95c4.48-4.13 7.11-10.22 7.11-17.6z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.91-5.85l-7.66-5.95c-2.13 1.43-4.86 2.27-8.25 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
              )}
              {googleLoading ? t("Connecting to Google...") : t("Continue with Google")}
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {t("Or continue with email")}
              </span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                  {t("Email address")}
                </label>
                <div className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 transition duration-200 focus-within:border-cyan-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-cyan-100/70">
                  <Mail
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-slate-400"
                  />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label
                    htmlFor="login-password"
                    className="text-sm font-semibold text-slate-700"
                  >
                    {t("Password")}
                  </label>
                  <Link
                    to="/reset-password"
                    className="text-xs font-semibold text-cyan-700 hover:text-cyan-900"
                  >
                    {t("Forgot password?")}
                  </Link>
                </div>

                <div className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 transition duration-200 focus-within:border-cyan-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-cyan-100/70">
                  <LockKeyhole
                    size={18}
                    aria-hidden="true"
                    className="shrink-0 text-slate-400"
                  />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={t("Enter your password")}
                    className={inputClass}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? t("Hide password") : t("Show password")}
                    className="shrink-0 text-slate-400 transition hover:text-cyan-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-sm leading-5 text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-700 via-cyan-700 to-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-cyan-900/15 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-900/20 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={18} className="animate-spin" />
                    {t("Logging in...")}
                  </>
                ) : (
                  <>
                    {t("Sign in")}
                    <ArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {t("Don't have an account?")}{" "}
              <Link
                to="/signup"
                className="font-semibold text-cyan-700 hover:text-cyan-900"
              >
                {t("Sign up")}
              </Link>
            </p>
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            <ShieldCheck size={14} className="text-emerald-600" />
            {t("Secure access to your business")}
          </p>
        </section>
      </div>

      <footer className="relative px-4 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Amrit Jal
      </footer>
    </main>
  );
}

import AuthShell from "../components/AuthShell";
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
    document.title = "Login | JalVyapar";

    const metadata = {
      description:
        "Sign in to JalVyapar to manage customers, water jar inventory, deliveries and business payments.",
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
    <AuthShell variant="login" eyebrow={t("Welcome back")} title={t("Sign in to JalVyapar")} description={t("Manage your customers, deliveries and business in one place.")}>
      <div className="auth-v2-form rounded-[22px] p-4 sm:p-6">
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

            <div className="my-4 flex items-center gap-3">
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
                <div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 transition duration-200 focus-within:border-cyan-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100/70">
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

                <div className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 transition duration-200 focus-within:border-cyan-600 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-100/70">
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
                className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-cyan-900/15 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-900/20 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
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
    </AuthShell>
  );
}

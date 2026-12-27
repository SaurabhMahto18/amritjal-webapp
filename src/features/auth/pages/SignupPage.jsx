import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import LanguageToggle from "../../../components/common/LanguageToggle";
import ThemeToggle from "../../../components/common/ThemeToggle";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Droplets,
  Mail,
  LockKeyhole,
  LoaderCircle,
  ArrowRight,
  CheckCircle2,
  Truck,
  ShieldCheck,
  Building2,
  RefreshCw,
  Eye,
  EyeOff,
  ArrowLeft,
  Check,
  Clock3,
  AlertCircle,
} from "lucide-react";

import { useAuthContext } from "../providers/AuthProvider";
import { supabase } from "../../../lib/supabase/client";

const SEO_TITLE = "Create Account | Amrit Jal";

const SEO_DESCRIPTION =
  "Create your Amrit Jal account to manage water delivery, customers, jar inventory and business payments.";

function updateMeta(name, content, attribute = "name") {
  let element = document.head.querySelector(
    `meta[${attribute}="${name}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);

  return element;
}

export default function SignupPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { t } = useLanguage();
  const {
    signUp,
    resendSignupConfirmation,
  } = useAuthContext();

  const navigate = useNavigate();
  const googleCallbackHandled = useRef(false);

  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [emailSent, setEmailSent] = useState(false);
  const [googleSignupComplete, setGoogleSignupComplete] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ======================================
  // SEO METADATA
  // ======================================

  useEffect(() => {
    const previousTitle = document.title;

    const previousDescription = document.head.querySelector(
      'meta[name="description"]'
    )?.getAttribute("content");

    const previousRobots = document.head.querySelector(
      'meta[name="robots"]'
    )?.getAttribute("content");

    const previousThemeColor = document.head.querySelector(
      'meta[name="theme-color"]'
    )?.getAttribute("content");

    document.title = SEO_TITLE;

    updateMeta("description", SEO_DESCRIPTION);
    updateMeta("robots", "noindex, nofollow");
    updateMeta("theme-color", "#F3FBFF");

    return () => {
      document.title = previousTitle;

      const restoreMeta = (name, previousValue) => {
        const element = document.head.querySelector(
          `meta[name="${name}"]`
        );

        if (!element) return;

        if (previousValue === null || previousValue === undefined) {
          element.remove();
        } else {
          element.setAttribute("content", previousValue);
        }
      };

      restoreMeta("description", previousDescription);
      restoreMeta("robots", previousRobots);
      restoreMeta("theme-color", previousThemeColor);
    };
  }, []);



  // ======================================
  // GOOGLE OAUTH CALLBACK
  // ======================================

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const isGoogleSignup =
      params.get("google_signup") === "1";

    const returnedBusinessName =
      params.get("business_name")?.trim() || "";

    if (!isGoogleSignup || googleCallbackHandled.current) {
      return;
    }

    googleCallbackHandled.current = true;

    async function completeGoogleSignup() {
      setGoogleLoading(true);
      setError("");
      setMessage("");

      try {
        // Check OAuth callback errors
        const oauthError =
          params.get("error_description") ||
          params.get("error");

        if (oauthError) {
          throw new Error(
            decodeURIComponent(oauthError.replace(/\+/g, " "))
          );
        }

        // Validate business name
        if (
          !returnedBusinessName ||
          returnedBusinessName.length > 120
        ) {
          throw new Error(
            "A valid business name is required."
          );
        }

        // Get authenticated Google session.
        // Supabase automatically handles the PKCE callback
        // because detectSessionInUrl is enabled.
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (!session?.user) {
          throw new Error(
            "Google authentication session was not found. Please try again."
          );
        }

        if (!session.user.email) {
          throw new Error(
            "Google account email could not be verified."
          );
        }

        console.log(
          "Google user authenticated:",
          session.user.id
        );

        // Check whether user already has business access
        const {
          data: accessData,
          error: accessError,
        } = await supabase.rpc("get_my_business_access");

        if (accessError) throw accessError;

        const existingBusiness = Array.isArray(accessData)
          ? accessData[0]
          : accessData;

        if (existingBusiness?.business_id) {
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname
          );

          navigate("/dashboard", { replace: true });
          return;
        }

        // Update authenticated user metadata
        const { error: updateError } =
          await supabase.auth.updateUser({
            data: {
              business_name: returnedBusinessName,
            },
          });

        if (updateError) throw updateError;

        // Submit business registration request ONCE
        const {
          data: registrationData,
          error: registrationError,
        } = await supabase.rpc(
          "submit_business_registration",
          {
            p_business_name: returnedBusinessName,
          }
        );

        console.log(
          "Registration response:",
          registrationData
        );

        console.log(
          "Registration error:",
          registrationError
        );

        if (registrationError) {
          throw registrationError;
        }

        if (
          !Array.isArray(registrationData) ||
          registrationData.length === 0
        ) {
          throw new Error(
            "Registration request was not returned by the server."
          );
        }

        // Show success only after successful registration
        setEmail(session.user.email);
        setBusinessName(returnedBusinessName);
        setGoogleSignupComplete(true);

        // Clean callback query parameters
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );

      } catch (err) {
        console.error(
          "Google registration failed:",
          err
        );

        setError(
          err?.message ||
          "Google registration could not be completed."
        );

      } finally {
        setGoogleLoading(false);
      }
    }

    completeGoogleSignup();

  }, [navigate]);


  // ======================================
  // EMAIL / PASSWORD SIGNUP
  // ======================================

  async function handleSignup(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedBusinessName = businessName.trim();

    if (!normalizedBusinessName) {
      setError("Please enter your business name.");
      return;
    }

    if (normalizedBusinessName.length > 120) {
      setError(
        "Business name cannot exceed 120 characters."
      );
      return;
    }

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (loading || googleLoading) return;

    setLoading(true);

    try {
      await signUp(
        normalizedEmail,
        password,
        normalizedBusinessName
      );

      setEmail(normalizedEmail);
      setEmailSent(true);

      setPassword("");
      setConfirmPassword("");

      setMessage(
        "Your confirmation email has been sent successfully."
      );
    } catch (err) {
      console.error("Email signup failed:", err);

      setError(
        err?.message ||
        "Registration could not be completed."
      );
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // GOOGLE SIGNUP
  // ======================================

  async function handleGoogleSignup() {
    setError("");

    const normalizedBusinessName = businessName.trim();

    if (!normalizedBusinessName) {
      setError("Please enter your business name first.");
      return;
    }

    if (normalizedBusinessName.length > 120) {
      setError("Business name cannot exceed 120 characters.");
      return;
    }

    setGoogleLoading(true);

    try {
      const redirectUrl = new URL(
        "/signup",
        window.location.origin
      );

      redirectUrl.searchParams.set("google_signup", "1");

      redirectUrl.searchParams.set(
        "business_name",
        normalizedBusinessName
      );

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectUrl.toString(),
        },
      });

      if (error) throw error;
    } catch (error) {
      console.error("Google signup failed:", error);

      setError(
        error.message || "Google signup could not be started."
      );

      setGoogleLoading(false);
    }
  }

  // ======================================
  // RESEND CONFIRMATION EMAIL
  // ======================================

  async function handleResendEmail() {
    if (!email || resending) return;

    setError("");
    setMessage("");
    setResending(true);

    try {
      await resendSignupConfirmation(email);

      setMessage(
        "A new confirmation email has been requested. Please check your inbox."
      );
    } catch (err) {
      setError(
        err?.message ||
        "Could not resend the confirmation email."
      );
    } finally {
      setResending(false);
    }
  }

  // ======================================
  // INPUT STYLES
  // ======================================

  const inputClass =
    "w-full min-h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 outline-none transition duration-200 placeholder:text-slate-400 focus:border-cyan-600 focus:bg-white focus:ring-4 focus:ring-cyan-100/70";

  const isSubmitting = loading || googleLoading;

  // ======================================
  // RENDER
  // ======================================

  return (
    <main className="amrit-auth-page relative flex min-h-screen flex-col overflow-hidden bg-[radial-gradient(ellipse_at_top,_#E6FAFC_0%,_#F7FAFC_42%,_#F8FAFC_100%)] text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-[-130px] h-96 w-96 rounded-full bg-cyan-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-28 bottom-[-150px] h-[26rem] w-[26rem] rounded-full bg-blue-200/35 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-900/[0.035]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[680px] w-[680px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-900/[0.025]" />

      <div className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <section className="mx-auto w-full max-w-[480px]">
          <div className="mb-4 flex flex-wrap items-center justify-end gap-2"><LanguageToggle compact className="w-[128px]" /><ThemeToggle compact /></div>


          <div className="mb-6 text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-cyan-700">
              {t("Start your journey")}
            </p>
            <h1 className="mt-2 text-[2rem] font-extrabold tracking-[-0.045em] text-slate-950 sm:text-[2.15rem]">
              {t("Create your account")}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {t("Set up your water business in one simple place.")}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-[28px] border border-white/90 bg-white/90 shadow-[0_28px_80px_-38px_rgba(15,55,75,0.30)] ring-1 ring-slate-200/70 backdrop-blur-xl">

            <div aria-hidden="true" className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />

            <div className="p-5 sm:p-7">

              {/* ==================================
                  REGISTRATION FORM
              ================================== */}

              {!emailSent && !googleSignupComplete && (
                <>
                  <div className="mb-7">


                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">
                      {t("Business registration")}
                    </p>



                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      {t("Enter your business details to get started.")}
                    </p>
                  </div>

                  {/* BUSINESS NAME */}

                  <div className="mb-5">
                    <label
                      htmlFor="business-name"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      {t("Business name")}
                    </label>

                    <div className="relative">
                      <Building2
                        size={18}
                        aria-hidden="true"
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        id="business-name"
                        name="organization"
                        type="text"
                        required
                        maxLength={120}
                        autoComplete="organization"
                        value={businessName}
                        onChange={(event) =>
                          setBusinessName(event.target.value)
                        }
                        placeholder={t("Enter business name")}
                        className={`${inputClass} pl-11`}
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  {/* GOOGLE SIGNUP */}

                  <button
                    type="button"
                    onClick={handleGoogleSignup}
                    disabled={isSubmitting}
                    className="flex min-h-12 w-full items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {googleLoading ? (
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 48 48"
                        width="20"
                        height="20"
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

                    {googleLoading
                      ? amritStaticT("Connecting to Google...")
                      : amritStaticT("Continue with Google")}
                  </button>

                  <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />

                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Or sign up with email
                    </span>

                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  {/* EMAIL SIGNUP */}

                  <form
                    onSubmit={handleSignup}
                    className="space-y-4"
                  >
                    <div>
                      <label
                        htmlFor="signup-email"
                        className="mb-2 block text-sm font-semibold text-slate-700"
                      >
                        {t("Email address")}
                      </label>

                      <div className="relative">
                        <Mail
                          size={18}
                          aria-hidden="true"
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="signup-email"
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(event) =>
                            setEmail(event.target.value)
                          }
                          placeholder="you@example.com"
                          className={`${inputClass} pl-11`}
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-password"
                        className="mb-2 block text-sm font-semibold text-slate-700"
                      >
                        {t("Password")}
                      </label>

                      <div className="relative">
                        <LockKeyhole
                          size={18}
                          aria-hidden="true"
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="signup-password"
                          name="new-password"
                          type={showPassword ? "text" : "password"}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={password}
                          onChange={(event) =>
                            setPassword(event.target.value)
                          }
                          placeholder={t("Minimum 8 characters")}
                          className={`${inputClass} pl-11 pr-12`}
                          disabled={isSubmitting}
                        />

                        <button
                          type="button"
                          aria-label={
                            showPassword
                              ? amritStaticT("Hide password")
                              : amritStaticT("Show password")
                          }
                          onClick={() =>
                            setShowPassword((value) => !value)
                          }
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? (
                            <EyeOff size={19} />
                          ) : (
                            <Eye size={19} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-password"
                        className="mb-2 block text-sm font-semibold text-slate-700"
                      >
                        {t("Confirm password")}
                      </label>

                      <div className="relative">
                        <LockKeyhole
                          size={18}
                          aria-hidden="true"
                          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          id="confirm-password"
                          name="confirm-password"
                          type={
                            showConfirmPassword ? "text" : "password"
                          }
                          required
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(event) =>
                            setConfirmPassword(event.target.value)
                          }
                          placeholder={t("Re-enter your password")}
                          className={`${inputClass} pl-11 pr-12`}
                          disabled={isSubmitting}
                        />

                        <button
                          type="button"
                          aria-label={
                            showConfirmPassword
                              ? amritStaticT("Hide confirm password")
                              : amritStaticT("Show confirm password")
                          }
                          onClick={() =>
                            setShowConfirmPassword((value) => !value)
                          }
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={19} />
                          ) : (
                            <Eye size={19} />
                          )}
                        </button>
                      </div>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
                      >
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-700 via-cyan-700 to-blue-700 px-5 py-3.5 font-extrabold text-white shadow-lg shadow-cyan-900/15 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-900/20 focus:outline-none focus:ring-4 focus:ring-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <LoaderCircle
                            size={19}
                            className="animate-spin"
                          />{amritStaticT("Creating account...")}</>
                      ) : (
                        <>
                          {t("Create account")}
                          <ArrowRight size={19} />
                        </>
                      )}
                    </button>
                  </form>
                </>
              )}

              {/* ==================================
                  GOOGLE REGISTRATION SUCCESS
              ================================== */}

              {googleSignupComplete && (
                <div className="py-3 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Clock3 size={32} />
                  </div>

                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                    Registration submitted
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">{amritStaticT("Application under review")}</h2>

                  <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
                    Your Google account has been authenticated
                    and your business registration has been
                    submitted successfully.
                  </p>

                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">

                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t("Business name")}
                    </p>

                    <p className="mt-1 break-words font-bold text-slate-900">
                      {businessName}
                    </p>

                    <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Google account
                    </p>

                    <p className="mt-1 break-all text-sm font-medium text-slate-800">
                      {email}
                    </p>

                  </div>

                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
                    <div className="flex items-center gap-2 font-bold text-amber-900">
                      <ShieldCheck size={18} />
                      Awaiting admin approval
                    </div>

                    <p className="mt-2 text-sm leading-6 text-amber-800">
                      Your business dashboard will become
                      available after an administrator approves
                      your registration.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate("/registration-pending", {
                        replace: true,
                      })
                    }
                    className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-3 font-bold text-white transition hover:bg-cyan-800"
                  >{amritStaticT("View registration status")}<ArrowRight size={18} />
                  </button>

                </div>
              )}

              {/* ==================================
                  EMAIL CONFIRMATION SCREEN
              ================================== */}

              {emailSent && (
                <div className="py-3 text-center">

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Mail size={30} />
                  </div>

                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                    Confirmation email sent
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {t("Verify your email")}
                  </h2>

                  <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
                    We sent a confirmation link to the email
                    address below. Open that email and click
                    the confirmation link to verify your account.
                  </p>

                  <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
                    <Mail
                      size={20}
                      className="shrink-0 text-cyan-700"
                    />

                    <p className="break-all text-sm font-bold text-slate-800">
                      {email}
                    </p>
                  </div>

                  <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-left">

                    <div className="flex items-center gap-2 font-bold text-emerald-800">
                      <CheckCircle2 size={19} />
                      What happens next?
                    </div>

                    <ul className="mt-3 space-y-2 text-sm text-emerald-800">
                      <li className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0" />
                        Open your confirmation email.
                      </li>

                      <li className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0" />
                        Click Confirm email address.
                      </li>

                      <li className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0" />
                        Your business registration will be submitted for review.
                      </li>

                      <li className="flex gap-2">
                        <Check size={16} className="mt-0.5 shrink-0" />
                        Wait for admin approval.
                      </li>
                    </ul>

                  </div>

                  {message && (
                    <p
                      role="status"
                      className="mt-4 text-sm text-emerald-700"
                    >
                      {message}
                    </p>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleResendEmail}
                    disabled={resending}
                    className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    {resending ? (
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <RefreshCw size={17} />
                    )}{amritStaticT("Resend confirmation email")}</button>

                  <Link
                    to="/login"
                    className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-3 font-bold text-white transition hover:bg-cyan-800"
                  >
                    Continue to login
                    <ArrowRight size={18} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setEmailSent(false);
                      setError("");
                      setMessage("");
                    }}
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-cyan-700"
                  >
                    <ArrowLeft size={16} />{amritStaticT("Back to registration")}</button>

                </div>
              )}

              {/* GOOGLE CALLBACK ERROR */}

              {error && googleLoading === false &&
                !emailSent &&
                !googleSignupComplete &&
                new URLSearchParams(window.location.search).get(
                  "google_signup"
                ) === "1" && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
                  >
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

            </div>
          </div>

          {/* SIGN IN LINK */}
          <p className="mt-6 text-center text-sm font-medium text-slate-500">
            {t("Already have an account?")}{" "}
            <Link
              to="/login"
              className="font-extrabold text-cyan-700 transition hover:text-blue-700 hover:underline"
            >
              {t("Sign in")}
            </Link>
          </p>

          {/* SECURITY FOOTER */}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">

            <span className="flex items-center gap-1.5">
              <ShieldCheck
                size={15}
                className="text-emerald-600"
              />
              Secure registration
            </span>

            <span className="flex items-center gap-1.5">
              <CheckCircle2
                size={15}
                className="text-cyan-700"
              />
              Email verification
            </span>

          </div>

          <p className="mt-5 text-center text-xs leading-5 text-slate-400">
            By creating an account, you agree to use Amrit Jal responsibly.
          </p>

        </section>
      </div>
    </main>
  );
}

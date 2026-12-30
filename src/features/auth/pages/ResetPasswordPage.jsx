import AuthShell from "../components/AuthShell";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Mail, LockKeyhole, ArrowLeft, CheckCircle2, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { authService } from "../services/authService";

export default function ResetPasswordPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    authService.getVerifiedCallbackUser("recovery").then(user => {
      if (!active) return;
      if (!user && authService.didAttemptCallback("recovery")) {
        setError("This password reset link could not be verified. Open the latest link in the same browser, or request a new one.");
      }
      setMode(user ? "update" : "request");
    }).catch(() => {
      if (!active) return;
      setError("This password reset link could not be verified. Please request a new one.");
      setMode("request");
    });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (mode !== "request" && mode !== "update") return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (mode === "request") {
        await authService.requestPasswordReset(email);
        setSuccess("If this email belongs to an account, a password reset link will be sent. Check your inbox and spam folder.");
      } else {
        if (password !== confirmPassword) throw new Error("Passwords do not match.");
        const result = await authService.updatePassword(password);
        setMode("done");
        setSuccess(result?.signedOut ? "Password updated successfully. You can now sign in." : "Password updated successfully. Please sign out before signing in again.");
        setPassword("");
        setConfirmPassword("");
      }
    } catch (e) {
      setError(e?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const t = amritStaticT;
  const request = mode === "request";
  const checking = mode === "checking";
  const done = mode === "done";
  const field = "flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100";
  const input = "min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400";
  return <AuthShell variant="reset" eyebrow={t("Account recovery")} title={t(checking ? "Checking your session..." : done ? "Password updated" : request ? "Reset your password" : "Choose a new password")} description={t(checking ? "Please wait." : done ? "You can now sign in using your new password." : request ? "Enter your account email and we'll send a secure reset link." : "Use at least 8 characters for your new password.")}>
    <div className="auth-v2-form rounded-[22px] p-4 sm:p-6">
      {checking && <div role="status" className="flex items-center gap-2 py-3 text-sm"><LoaderCircle size={18} className="motion-safe:animate-spin"/>{t("Checking your session...")}</div>}
      {!checking && !done && <form onSubmit={submit} className="space-y-4">
        {request ? <div>
          <label htmlFor="reset-email" className="mb-1.5 block text-sm font-semibold text-slate-700">{t("Email address")}</label>
          <div className={field}><Mail size={18} className="shrink-0 text-slate-400" aria-hidden="true"/><input id="reset-email" required disabled={busy} type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className={input} placeholder="you@example.com" /></div>
        </div> : <>
          <div><label htmlFor="reset-new-password" className="mb-1.5 block text-sm font-semibold text-slate-700">{t("New password")}</label>
            <div className={field}><LockKeyhole size={18} className="shrink-0 text-slate-400" aria-hidden="true"/><input id="reset-new-password" required minLength={8} disabled={busy} type={showPassword?"text":"password"} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className={input} placeholder={t("Minimum 8 characters")}/><button type="button" aria-label={t(showPassword?"Hide password":"Show password")} onClick={()=>setShowPassword(v=>!v)} className="shrink-0 text-slate-500">{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
          <div><label htmlFor="reset-confirm-password" className="mb-1.5 block text-sm font-semibold text-slate-700">{t("Confirm password")}</label>
            <div className={field}><LockKeyhole size={18} className="shrink-0 text-slate-400" aria-hidden="true"/><input id="reset-confirm-password" required minLength={8} disabled={busy} type={showConfirm?"text":"password"} autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} className={input} placeholder={t("Re-enter your password")}/><button type="button" aria-label={t(showConfirm?"Hide confirm password":"Show confirm password")} onClick={()=>setShowConfirm(v=>!v)} className="shrink-0 text-slate-500">{showConfirm?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
        </>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{t(error)}</p>}
        {success && <p role="status" className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={18} className="shrink-0"/>{t(success)}</p>}
        <button disabled={busy} type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-700 to-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:brightness-110 disabled:opacity-60">{busy?<LoaderCircle size={18} className="motion-safe:animate-spin"/>:<ArrowRight size={18}/>} {t(busy?"Please wait.":request?"Send reset link":"Update password")}</button>
      </form>}
      {done && <p role="status" className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={18} className="shrink-0"/>{t(success)}</p>}
      <Link to="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:underline"><ArrowLeft size={16}/>{t("Back to sign in")}</Link>
    </div>
  </AuthShell>;
}

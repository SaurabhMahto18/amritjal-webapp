import { BrandLogo } from "../../../components/common/BrandLogo";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";

import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../../lib/supabase/client";
import { authService } from "../services/authService";
import { useAuthContext } from "../providers/AuthProvider";
import TermsAcceptance from "../components/TermsAcceptance";

import {
  CheckCircle2,
  Clock3,
  AlertCircle,
  Loader2,
  Building2,
} from "lucide-react";

export default function AuthConfirmedPage({ confirmation = false }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { refreshBusinessAccess } = useAuthContext();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Checking your registration status.");
  const [requestName, setRequestName] = useState("");
  const [busy, setBusy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const attempt = useRef(0);
  const submitting = useRef(false);
  const checkStatus = useCallback(async (submit = false) => {
    const id = ++attempt.current;
    const setResult = (nextStatus, nextMessage) => {
      if (id !== attempt.current) return;
      setStatus(nextStatus);
      setMessage(nextMessage);
    };
    setStatus("verifying");
    try {
      // Confirmation route requires proof of a fresh PKCE callback, not a
      // stale signed-in user's stored session after an expired/reused link.
      const user = confirmation
        ? await authService.getVerifiedCallbackUser("confirmation")
        : await authService.getCurrentUser();
      if (id !== attempt.current) return;
      if (!user?.email_confirmed_at) {
        setResult("error", confirmation
          ? "Email confirmation could not be verified. Open your latest confirmation email in the same browser, or sign in to check an existing application."
          : "Please sign in with a verified email to check your registration.");
        return;
      }
      const [accessResult, requestResult] = await Promise.all([
        supabase.rpc("get_my_business_access"),
        supabase.rpc("get_my_registration_request"),
      ]);
      if (id !== attempt.current) return;
      if (accessResult.error) throw accessResult.error;
      if (requestResult.error) throw requestResult.error;
      const business = Array.isArray(accessResult.data) ? accessResult.data[0] : accessResult.data;
      if (business?.business_id) {
        setResult("existing", "Your business account is verified. Continue to your workspace.");
        return;
      }
      const request = Array.isArray(requestResult.data) ? requestResult.data[0] : requestResult.data;
      if (request?.request_id || request?.request_status) {
        if (request.request_status === "pending") {
          setResult("pending", "Your registration has been submitted. Our admin team will review your application.");
        } else if (request.request_status === "rejected") {
          setResult("rejected", "Your registration was not approved. Contact support for help.");
        } else if (request.request_status === "approved") {
          setResult("review", "Your registration was approved, but workspace access is not active yet. Contact support.");
        } else {
          setResult("review", "Your registration status is not available. Contact support.");
        }
        return;
      }
      // Even a valid confirmation link only displays the verified status.
      // An explicit user click with assent is needed to submit a registration.
      // Business name is display metadata, never a role or permission.
      const name = typeof user.user_metadata?.business_name === "string"
        ? user.user_metadata.business_name.trim() : "";
      if (!name || name.length > 120) {
        setResult("review", "Business registration details are missing or invalid. Contact support.");
        return;
      }
      setRequestName(name);
      if (!submit) {
        setResult("unsubmitted", "Your email is verified. Submit your business registration for admin review.");
        return;
      }
      if (submitting.current) return;
      const current = await authService.getCurrentUser();
      if (id !== attempt.current) return;
      if (current.id !== user.id || !current.email_confirmed_at) throw new Error("Your account has changed. Please sign in again.");
      submitting.current = true;
      try {
        const { data, error } = await supabase.rpc("submit_business_registration", { p_business_name: name });
        if (error) throw error;
        const created = Array.isArray(data) ? data[0] : data;
        if (!created?.request_id) throw new Error("Registration request could not be confirmed. Please try again.");
        // Verify status from the authoritative request endpoint.
        const next = await supabase.rpc("get_my_registration_request");
        if (next.error) throw next.error;
        const confirmed = Array.isArray(next.data) ? next.data[0] : next.data;
        if (confirmed?.request_status !== "pending") {
          setResult("review", "The registration was received. Check your registration status or contact support.");
        } else {
          setResult("pending", "Your email is verified and your business registration request was submitted. Our admin team will review your application.");
        }
      } finally {
        submitting.current = false;
      }
    } catch (error) {
      setResult("error", error?.message || "Registration could not be verified. Please try again.");
    }
  }, [confirmation]);

  useEffect(() => {
    setAcceptedTerms(false);
    checkStatus(false);
    return () => { attempt.current++; };
  }, [checkStatus]);

  const isPending = status === "pending";
  const isExisting = status === "existing";
  const isError = status === "error" || status === "rejected" || status === "review" || status === "unsubmitted";
  const isLoading = status === "verifying";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9">

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
          {isLoading && (
            <Loader2 size={30} className="animate-spin" />
          )}

          {isPending && <Clock3 size={30} />}

          {isExisting && <CheckCircle2 size={30} />}

          {isError && <AlertCircle size={30} />}
        </div>

        <h1 className="mt-5 flex justify-center"><BrandLogo/></h1>

        <h2 className="mt-3 text-lg font-semibold text-slate-800">
          {isLoading && amritStaticT("Verifying your email")}
          {isPending && amritStaticT("Registration under review")}
          {isExisting && amritStaticT("Account verified")}
          {status === "error" && amritStaticT("Verification unsuccessful")}
          {status === "unsubmitted" && amritStaticT("Email verification")}
          {status === "rejected" && amritStaticT("Registration not approved")}
          {status === "review" && amritStaticT("Registration status")}
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {amritStaticT(message)}
        </p>

        {isPending && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left">
            <div className="flex items-start gap-3">
              <Building2
                size={20}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <div>
                <p className="text-sm font-semibold text-amber-900">
                  What happens next?
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  An administrator will review your business
                  registration. Your business dashboard will
                  become available after approval.
                </p>
              </div>
            </div>
          </div>
        )}

        {isPending && confirmation && (
          <Link
            to="/registration-pending"
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-cyan-700 px-6 py-3 font-semibold text-white transition hover:bg-cyan-800"
          >{amritStaticT("View registration status")}</Link>
        )}

        {isExisting && (
          <button type="button" disabled={busy} onClick={async () => {
            setBusy(true);
            try {
              const access = await refreshBusinessAccess();
              if (access) navigate("/dashboard", { replace: true });
              else {
                setStatus("review");
                setMessage("Workspace access could not be verified. Retry registration status.");
              }
            } finally { setBusy(false); }
          }} className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-cyan-700 px-6 py-3 font-semibold text-white disabled:opacity-60">
            {amritStaticT("Continue to Dashboard")}
          </button>
        )}

        {status === "unsubmitted" && (
          <div className="mt-6 text-left">
            <TermsAcceptance id="registration-terms" accepted={acceptedTerms} setAccepted={setAcceptedTerms} disabled={busy} />
            <button type="button" disabled={busy || !acceptedTerms} onClick={async () => {
              if (!acceptedTerms) return;
              setBusy(true);
              try { await checkStatus(true); } finally { setBusy(false); }
            }} className="w-full rounded-xl bg-cyan-700 px-6 py-3 font-semibold text-white disabled:opacity-60">
              {amritStaticT("Submit registration")} · {requestName}
            </button>
          </div>
        )}
        {(isPending || status === "review" || status === "error") && !confirmation && (
          <button type="button" onClick={() => checkStatus(false)} className="mt-6 w-full rounded-xl border border-slate-200 px-6 py-3 font-semibold text-cyan-700">
            {amritStaticT("Refresh status")}
          </button>
        )}
        {confirmation && isError && (
          <Link to="/registration-pending" className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 px-6 py-3 font-semibold text-cyan-700">
            {amritStaticT("View registration status")}
          </Link>
        )}
        {(isError || isPending) && (
          <Link
            to="/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-cyan-700 px-6 py-3 font-semibold text-white transition hover:bg-cyan-800"
          >
            Continue to Login
          </Link>
        )}

      </div>
    </main>
  );
}

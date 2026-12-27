import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldCheck, Lock } from "lucide-react";
import AppStatePage from "../../../components/common/AppStatePage";
import { useLanguage } from "../../../i18n/LanguageProvider";
import { isAdminAuthorizationError } from "../../../components/common/appState";
import { supabase } from "../../../lib/supabase";
import { verifyPlatformAdmin } from "../services/adminService";

export default function ProtectedAdminRoute() {
  const { t } = useLanguage();
  const location = useLocation();

  const [status, setStatus] = useState("checking");
  const [retryVersion, setRetryVersion] = useState(0);

  useEffect(() => {
    let mounted = true;
    let latestRequest = 0;

    async function verifyAccess() {
      const request = ++latestRequest;
      try {
        const result = await verifyPlatformAdmin();

        if (!mounted || request !== latestRequest) return;

        setStatus(result.isAdmin ? "authorized" : "unauthorized");
      } catch (error) {
        if (mounted && request === latestRequest) {
          setStatus(isAdminAuthorizationError(error) ? "unauthorized" : "verification-error");
        }
      }
    }

    verifyAccess();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        if (mounted) {
          ++latestRequest;
          setStatus("unauthorized");
        }
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        // Verify after the auth callback has completed.
        Promise.resolve().then(() => {
          if (mounted) verifyAccess();
        });
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [retryVersion]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#faf8f5] px-4">
        <div className="relative w-full max-w-[300px] overflow-hidden rounded-2xl border border-slate-800 bg-[#161822] p-5 text-center text-white shadow-xl sm:max-w-xs sm:p-6">
          {/* AMBIENT INDIGO GLOW */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full bg-indigo-500/25 blur-2xl"
          />

          {/* ANIMATED DUAL-RING SHIELD */}
          <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-2xl bg-indigo-500/20 [animation-duration:1.8s]" />
            <span className="absolute inset-0 animate-spin rounded-2xl border-2 border-indigo-500/20 border-t-indigo-400 [animation-duration:1.4s]" />
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/40">
              <ShieldCheck size={22} strokeWidth={2.2} />
            </div>
          </div>

          {/* BRAND & STATUS COPY */}
          <div className="mt-4 space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              <Lock size={10} />
              <span>{t("Amrit Jal Security")}</span>
            </div>

            <h1 className="pt-1 text-sm font-bold tracking-tight text-white sm:text-base">
              {t("Verifying Admin Access")}
            </h1>

            <p className="text-[11px] leading-relaxed text-slate-400 sm:text-xs">
              {t("Checking platform administrator permissions...")}
            </p>
          </div>

          {/* COMPACT INDETERMINATE PROGRESS BAR */}
          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-indigo-500 via-indigo-400 to-indigo-600" />
          </div>
        </div>
      </div>
    );
  }

  if (status === "unauthorized") {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          error: "Please sign in with an authorised platform admin account.",
          from: location.pathname,
        }}
      />
    );
  }

  // Only a verified administrator may reach the outlet, on every attempt.
  if (status !== "authorized") {
    return (
      <AppStatePage
        kind="admin-access"
        onRetry={() => {
          setStatus("checking");
          setRetryVersion((version) => version + 1);
        }}
      />
    );
  }

  return (
    <div className="animate-[fadeIn_220ms_ease-out]">
      <Outlet />
    </div>
  );
}

import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingState from "../../../components/common/LoadingState";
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

  if (status === "checking") return <LoadingState message="Verifying Admin Access" fullScreen/>;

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

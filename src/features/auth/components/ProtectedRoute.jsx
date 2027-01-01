
import { Navigate, Outlet, useLocation } from "react-router-dom";
import LoadingState from "../../../components/common/LoadingState";
import AppStatePage from "../../../components/common/AppStatePage";
import { useLanguage } from "../../../i18n/LanguageProvider";

import { useAuthContext } from "../providers/AuthProvider";
import SuspendedBusinessPage from "../pages/SuspendedBusinessPage";
import { NO_BUSINESS_ACCESS } from "../services/businessAccessService";
import FeatureAccessBoundary from "../../subscription/services/FeatureAccessBoundary";

function AccessLoader({message}){return <LoadingState message={message} fullScreen/>;}

export default function ProtectedRoute() {
  const {
    isAuthenticated,
    user,
    loading,
    accessLoading,
    accessError,
    businessAccess,
    isBusinessSuspended,
    refreshBusinessAccess,
  } = useAuthContext();

  const location = useLocation();

  if (loading) {
    return <AccessLoader message="Checking your session..." />;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  // Initial verification only:
  // Do not unmount the application during background verification.
  if (!businessAccess && (accessLoading || !accessError)) {
    return (
      <AccessLoader message="Verifying business access..." />
    );
  }

  // Absence of a membership is distinct from backend/network errors.
  // A verified applicant may inspect registration status without app access.
  if (!businessAccess && accessError === NO_BUSINESS_ACCESS) {
    return <Navigate to="/registration-pending" replace />;
  }

  // Fail closed if access is unavailable; display only generic verification copy.
  if (accessError || !businessAccess) {
    return <AppStatePage kind="access" onRetry={refreshBusinessAccess} retrying={accessLoading} />;
  }

  if (isBusinessSuspended) {
    return <SuspendedBusinessPage />;
  }

  return <FeatureAccessBoundary key={user?.id+":"+businessAccess.businessId} businessId={businessAccess.businessId}><Outlet /></FeatureAccessBoundary>;
}

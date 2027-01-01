import { Component, lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import AppStatePage from "../components/common/AppStatePage";
import RouteSEO from "../features/landing/components/RouteSEO";
import { useLanguage } from "../i18n/LanguageProvider";

// Keep the existing route tree and protection boundaries. Only load modules when
// they are visited; each route has its own boundary so the surrounding layout
// can remain mounted while a child page is downloading.
function RouteLoading() {
  const { t } = useLanguage();
  return (
    <div role="status" aria-live="polite" className="flex min-h-40 items-center justify-center p-6">
      <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-300">
        <span aria-hidden="true" className="h-6 w-6 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
        <span className="sr-only">{t("Loading page")}</span>
      </div>
    </div>
  );
}

class RouteErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return <AppStatePage kind="error" onRetry={this.props.onRetry} homeTo="/" />;
    }
    return this.props.children;
  }
}
function lazyRoute(loader) {
  let request;
  const load = () => {
    if (!request) request = loader().catch(error => {
      request = undefined;
      throw error;
    });
    return request;
  };
  let Page = lazy(load);
  function DeferredRoute(props) {
    const [attempt, setAttempt] = useState(0);
    const retry = () => {
      Page = lazy(load);
      setAttempt(value => value + 1);
    };
    return (
      <RouteErrorBoundary key={attempt} onRetry={retry}>
        <Suspense fallback={<RouteLoading />}>
          <Page {...props} />
        </Suspense>
      </RouteErrorBoundary>
    );
  }
  DeferredRoute.preload = load;
  return DeferredRoute;
}

import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  matchPath,
  useLocation,
} from "react-router-dom";

// ========================================
// PWA INSTALL PROMPT
// ========================================


// ========================================
// PLATFORM ADMIN
// ========================================

const AdminLogin = lazyRoute(() => import("../features/admin/pages/AdminLogin"));
const AdminDashboard = lazyRoute(() => import("../features/admin/pages/AdminDashboard"));
const AdminLayout = lazyRoute(() => import("../features/admin/components/AdminLayout"));
const ProtectedAdminRoute = lazyRoute(() => import("../features/admin/components/ProtectedAdminRoute"));
const AdminBusinesses = lazyRoute(() => import("../features/admin/pages/AdminBusinesses"));
const AdminSubscriptions = lazyRoute(() => import("../features/admin/pages/AdminSubscriptions"));
const AdminSettings = lazyRoute(() => import("../features/admin/pages/AdminSettings"));
const AdminBusinessDetails = lazyRoute(() => import("../features/admin/pages/AdminBusinessDetails"));
const AdminRevenue = lazyRoute(() => import("../features/admin/pages/AdminRevenue"));
const AdminPaymentEntry = lazyRoute(() => import("../features/admin/pages/AdminPaymentEntry"));
const AdminPlans = lazyRoute(() => import("../features/admin/pages/AdminPlans"));
const AdminRenewals = lazyRoute(() => import("../features/admin/pages/AdminRenewals"));
const AdminSupport = lazyRoute(() => import("../features/admin/pages/AdminSupport"));
const AdminActivityLogs = lazyRoute(() => import("../features/admin/pages/AdminActivityLogs"));
const AdminUsers = lazyRoute(() => import("../features/admin/pages/AdminUsers"));
const AdminConfiguration = lazyRoute(() => import("../features/admin/pages/AdminConfiguration"));
const AdminAnnouncements = lazyRoute(() => import("../features/admin/pages/AdminAnnouncements"));
const RegistrationRequestsPage = lazyRoute(() => import("../features/admin/pages/RegistrationRequestsPage"));

// ========================================
// AUTHENTICATION
// ========================================

const LoginPage = lazyRoute(() => import("../features/auth/pages/LoginPage"));
const CustomerAccessPage = lazyRoute(() => import("../features/customer-portal/CustomerAccessPage"));
const SignupPage = lazyRoute(() => import("../features/auth/pages/SignupPage"));
const ResetPasswordPage = lazyRoute(() => import("../features/auth/pages/ResetPasswordPage"));
const AuthConfirmedPage = lazyRoute(() => import("../features/auth/pages/AuthConfirmedPage"));
const ProtectedRoute = lazyRoute(() => import("../features/auth/components/ProtectedRoute"));

// ========================================
// PUBLIC LANDING
// ========================================

const LandingPage = lazyRoute(() => import("../features/landing/pages/LandingPage"));
const PrivacyPolicyPage = lazyRoute(() => import("../features/landing/pages/PrivacyPolicyPage"));
const TermsPage = lazyRoute(() => import("../features/landing/pages/TermsPage"));
const RefundCancellationPage = lazyRoute(() => import("../features/landing/pages/LegalPolicyPages").then(m=>({default:m.RefundCancellationPage})));
const CookiePolicyPage = lazyRoute(() => import("../features/landing/pages/LegalPolicyPages").then(m=>({default:m.CookiePolicyPage})));
const AcceptableUsePage = lazyRoute(() => import("../features/landing/pages/LegalPolicyPages").then(m=>({default:m.AcceptableUsePage})));
const AccountDeletionPage = lazyRoute(() => import("../features/landing/pages/LegalPolicyPages").then(m=>({default:m.AccountDeletionPage})));
const AboutPage = lazyRoute(() => import("../features/landing/pages/resources/AboutPage"));
const ContactPage = lazyRoute(() => import("../features/landing/pages/resources/ContactPage"));
const HelpCenterPage = lazyRoute(() => import("../features/landing/pages/resources/HelpCenterPage"));
const BusinessGuidesPage = lazyRoute(() => import("../features/landing/pages/resources/BusinessGuidesPage"));
const FeaturesPage = lazyRoute(() => import("../features/landing/pages/product/FeaturesPage"));
const PricingPage = lazyRoute(() => import("../features/landing/pages/product/PricingPage"));
const HowItWorksPage = lazyRoute(() => import("../features/landing/pages/product/HowItWorksPage"));
const DashboardPreviewPage = lazyRoute(() => import("../features/landing/pages/product/DashboardPreviewPage"));
const WaterJarSuppliersPage = lazyRoute(() => import("../features/landing/pages/solutions/WaterJarSuppliersPage"));
const WaterDistributionPage = lazyRoute(() => import("../features/landing/pages/solutions/WaterDistributionPage"));
const DeliveryManagementPage = lazyRoute(() => import("../features/landing/pages/solutions/DeliveryManagementPage"));
const BillingInvoicesPage = lazyRoute(() => import("../features/landing/pages/solutions/BillingInvoicesPage"));
const CustomerManagementPage = lazyRoute(() => import("../features/landing/pages/solutions/CustomerManagementPage"));

// ========================================
// PUBLIC TOOLS
// ========================================

const ToolsPage = lazyRoute(() => import("../features/landing/pages/ToolsPage"));
const ToolCalculatorPage = lazyRoute(() => import("../features/landing/pages/ToolCalculatorPage"));

// ========================================
// APPLICATION LAYOUT
// ========================================

const AppLayout = lazyRoute(() => import("./AppLayout"));

// ========================================
// BUSINESS ANNOUNCEMENTS
// ========================================

const BusinessAnnouncementsPage = lazyRoute(() => import("../features/announcements/pages/BusinessAnnouncementsPage"));

// ========================================
// DASHBOARD
// ========================================

const DashboardPage = lazyRoute(() => import("../features/dashboard/pages/DashboardPage"));

const SupportPage = lazyRoute(() => import("../features/support/pages/SupportPage"));

// ========================================
// CUSTOMERS
// ========================================

const CustomersPage = lazyRoute(() => import("../features/customers/pages/CustomersPage"));
const CustomerCreatePage = lazyRoute(() => import("../features/customers/pages/CustomerCreatePage"));
const CustomerEditPage = lazyRoute(() => import("../features/customers/pages/CustomerEditPage"));
const CustomerDetailPage = lazyRoute(() => import("../features/customers/pages/CustomerDetailPage"));
const BulkCustomerImportPage = lazyRoute(() => import("../features/customers/pages/BulkCustomerImportPage"));


const MonthlyCardPage = lazyRoute(() => import("../features/monthly-card/pages/MonthlyCardPage"));


// ========================================
// DELIVERIES
// ========================================

const DeliveriesPage = lazyRoute(() => import("../features/deliveries/pages/DeliveriesPage"));
const DeliveryCreatePage = lazyRoute(() => import("../features/deliveries/pages/DeliveryCreatePage"));
const BulkDeliveryPage = lazyRoute(() => import("../features/deliveries/pages/BulkDeliveryPage"));

// ========================================
// PRODUCTS
// ========================================

const ProductsPage = lazyRoute(() => import("../features/products/pages/ProductsPage"));
const ProductDetailPage = lazyRoute(() => import("../features/products/pages/ProductDetailPage"));

// ========================================
// INVOICES
// ========================================

const InvoicesPage = lazyRoute(() => import("../features/invoices/pages/InvoicesPage"));
const CreateInvoicePage = lazyRoute(() => import("../features/invoices/pages/CreateInvoicePage"));
const InvoiceDetailPage = lazyRoute(() => import("../features/invoices/pages/InvoiceDetailPage"));
const EditInvoicePage = lazyRoute(() => import("../features/invoices/pages/EditInvoicePage"));
const ReportStyleInvoicePrint = lazyRoute(() => import("../features/invoices/print/ReportStyleInvoicePrint"));
const SummaryInvoicePrint = lazyRoute(() => import("../features/invoices/print/SummaryInvoicePrint"));
const StandardInvoicePrint = lazyRoute(() => import("../features/invoices/print/StandardInvoicePrint"));
const ThermalInvoicePrint = lazyRoute(() => import("../features/invoices/print/ThermalInvoicePrint"));
const PrinterSettings = lazyRoute(() => import("../features/invoices/pages/PrinterSettings.jsx"));


// ========================================
// FINANCE
// ========================================

const LedgerPage = lazyRoute(() => import("../features/ledger/pages/LedgerPage"));
const PaymentsPage = lazyRoute(() => import("../features/payments/pages/PaymentsPage"));
const PaymentCreatePage = lazyRoute(() => import("../features/payments/pages/PaymentCreatePage"));
const ExpensesPage = lazyRoute(() => import("../features/expenses/pages/ExpensesPage"));
const ExpenseCreatePage = lazyRoute(() => import("../features/expenses/pages/ExpenseCreatePage"));

// ========================================
// SUBSCRIPTION
// ========================================

const PublicSubscriptionPage = lazyRoute(() => import("../features/subscription/pages/PublicSubscriptionPage"));
const SubscriptionCheckoutPage = lazyRoute(() => import("../features/subscription/pages/SubscriptionCheckoutPage"));
const SubscriptionPaymentSubmissionPage = lazyRoute(() => import("../features/subscription/pages/SubscriptionPaymentSubmissionPage"));
const SubscriptionPaymentStatusPage = lazyRoute(() => import("../features/subscription/pages/SubscriptionPaymentStatusPage"));
const SubscriptionHistoryPage = lazyRoute(() => import("../features/subscription/pages/SubscriptionHistoryPage"));
const MySubscriptionPage = lazyRoute(() => import("../features/subscription/pages/MySubscriptionPage"));
const SubscriptionUpgradePage = lazyRoute(() => import("../features/subscription/pages/SubscriptionUpgradePage"));

// ========================================
// JARS AND IMPORTS
// ========================================

const JarManagementPage = lazyRoute(() => import("../features/jars/pages/JarManagementPage"));
const MonthlyImportPage = lazyRoute(() => import("../features/imports/pages/MonthlyImportPage"));

// ========================================
// SETTINGS
// ========================================

const SettingsPage = lazyRoute(() => import("../features/settings/pages/SettingsPage"));

// ========================================
// EMPLOYEES
// ========================================

const EmployeesPage = lazyRoute(() => import("../features/employees/pages/EmployeesPage"));
const EmployeeDetailPage = lazyRoute(() => import("../features/employees/pages/EmployeeDetailPage"));

// ========================================
// ROUTES AND WHATSAPP
// ========================================

const RoutesPage = lazyRoute(() => import("../features/routes/pages/RoutesPage"));
const WhatsAppCenterPage = lazyRoute(() => import("../features/whatsapp/pages/WhatsAppCenterPage"));

// ========================================
// REPORTS
// ========================================

const ReportsPage = lazyRoute(() => import("../features/reports/pages/ReportsPage"));

// ========================================
// CUSTOMER GROUPS
// ========================================

const GroupsPage = lazyRoute(() => import("../features/groups/pages/GroupsPage"));
const GroupDetailPage = lazyRoute(() => import("../features/groups/pages/GroupDetailPage"));

// ========================================
// WALLET
// ========================================

const WalletTransactionsPage = lazyRoute(() => import("../features/wallet/pages/WalletTransactionsPage"));
const SecurityDepositsPage = lazyRoute(() => import("../features/customers/pages/SecurityDepositsPage"));

// ========================================
// SMS
// ========================================

const SmsSettingsPage = lazyRoute(() => import("../features/sms/pages/SmsSettingsPage"));

// ========================================
// EVENTS
// ========================================

const EventsPage = lazyRoute(() => import("../features/events/pages/EventsPage"));
const EventDetailsPage = lazyRoute(() => import("../features/events/pages/EventDetailsPage"));

// ========================================
// PLACEHOLDER PAGE
// ========================================

const warmableRoutes = [
  ["/solutions/water-jar-suppliers", WaterJarSuppliersPage],
  ["/solutions/water-distribution", WaterDistributionPage],
  ["/solutions/delivery-management", DeliveryManagementPage],
  ["/solutions/billing-invoices", BillingInvoicesPage],
  ["/solutions/customer-management", CustomerManagementPage],
  ["/subscription/payment-submission", SubscriptionPaymentSubmissionPage],
  ["/subscription/payment-status", SubscriptionPaymentStatusPage],
  ["/admin/registration-requests", RegistrationRequestsPage],
  ["/invoices/printer-settings", PrinterSettings],
  ["/subscription/checkout", SubscriptionCheckoutPage],
  ["/admin/support-tickets", AdminSupport],
  ["/subscription/my-plan", MySubscriptionPage],
  ["/subscription/history", SubscriptionHistoryPage],
  ["/subscription/upgrade", SubscriptionUpgradePage],
  ["/admin/subscriptions", AdminSubscriptions],
  ["/admin/activity-logs", AdminActivityLogs],
  ["/admin/configuration", AdminConfiguration],
  ["/admin/announcements", AdminAnnouncements],
  ["/wallet-transactions", WalletTransactionsPage],
  ["/security-deposits", SecurityDepositsPage],
  ["/dashboard-preview", DashboardPreviewPage],
  ["/admin/revenue/new", AdminPaymentEntry],
  ["/customers/import", BulkCustomerImportPage],
  ["/admin/businesses", AdminBusinesses],
  ["/imports/monthly", MonthlyImportPage],
  ["/deliveries/bulk", BulkDeliveryPage],
  ["/admin/dashboard", AdminDashboard],
  ["/reset-password", ResetPasswordPage],
  ["/deliveries/new", DeliveryCreatePage],
  ["/privacy-policy", PrivacyPolicyPage],
  ["/admin/renewals", AdminRenewals],
  ["/admin/settings", AdminSettings],
  ["/announcements", BusinessAnnouncementsPage],
  ["/admin/revenue", AdminRevenue],
  ["/customers/new", CustomerCreatePage],
  ["/invoices/new", CreateInvoicePage],
  ["/subscription", PublicSubscriptionPage],
  ["/payments/new", PaymentCreatePage],
  ["/expenses/new", ExpenseCreatePage],
  ["/how-it-works", HowItWorksPage],
  ["/monthly-card", MonthlyCardPage],
  ["/admin/login", AdminLogin],
  ["/admin/plans", AdminPlans],
  ["/admin/users", AdminUsers],
  ["/deliveries", DeliveriesPage],
  ["/customers", CustomersPage],
  ["/employees", EmployeesPage],
  ["/dashboard", DashboardPage],
  ["/settings", SettingsPage],
  ["/whatsapp", WhatsAppCenterPage],
  ["/expenses", ExpensesPage],
  ["/products", ProductsPage],
  ["/payments", PaymentsPage],
  ["/invoices", InvoicesPage],
  ["/features", FeaturesPage],
  ["/support", SupportPage],
  ["/reports", ReportsPage],
  ["/pricing", PricingPage],
  ["/groups", GroupsPage],
  ["/ledger", LedgerPage],
  ["/signup", SignupPage],
  ["/events", EventsPage],
  ["/routes", RoutesPage],
  ["/tools", ToolsPage],
  ["/login", LoginPage],
  ["/customer/login", CustomerAccessPage],
  ["/terms", TermsPage],
  ["/refund-cancellation-policy", RefundCancellationPage],
  ["/cookie-policy", CookiePolicyPage],
  ["/acceptable-use-policy", AcceptableUsePage],
  ["/account-deletion", AccountDeletionPage],
  ["/about", AboutPage],
  ["/contact", ContactPage],
  ["/help", HelpCenterPage],
  ["/guides", BusinessGuidesPage],
  ["/admin", AdminLayout],
  ["/jars", JarManagementPage],
  ["/sms", SmsSettingsPage],
  ["/", LandingPage],
  ["/invoices/:invoiceId/print/standard", StandardInvoicePrint],
  ["/invoices/:invoiceId/print/thermal", ThermalInvoicePrint],
  ["/invoices/:invoiceId/print/summary", SummaryInvoicePrint],
  ["/invoices/:invoiceId/print/report", ReportStyleInvoicePrint],
  ["/admin/businesses/:businessId", AdminBusinessDetails],
  ["/employees/:employeeId/edit", EmployeeDetailPage],
  ["/customers/:customerId/edit", CustomerEditPage],
  ["/invoices/:invoiceId/edit", EditInvoicePage],
  ["/employees/:employeeId", EmployeeDetailPage],
  ["/customers/:customerId", CustomerDetailPage],
  ["/products/:productId", ProductDetailPage],
  ["/invoices/:invoiceId", InvoiceDetailPage],
  ["/events/:eventId", EventDetailsPage],
  ["/tools/:toolId", ToolCalculatorPage],
  ["/groups/:id", GroupDetailPage],
];

// Warm a destination only when the user points to or focuses a link.
// No component is mounted and no customer record is fetched by this helper.
function RouteDocumentMode() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const paper = /^\/invoices\/[^/]+\/print(?:\/|$)/.test(pathname);
    if (paper) document.documentElement.setAttribute("data-theme-document", "");
    else document.documentElement.removeAttribute("data-theme-document");
    return () => document.documentElement.removeAttribute("data-theme-document");
  }, [pathname]);
  return null;
}
const PUBLIC_WARMABLE_PAGES = new Set([LandingPage, PrivacyPolicyPage, TermsPage, RefundCancellationPage, CookiePolicyPage, AcceptableUsePage, AccountDeletionPage, AboutPage, ContactPage, HelpCenterPage, BusinessGuidesPage, FeaturesPage, PricingPage, HowItWorksPage, DashboardPreviewPage, ToolsPage, ToolCalculatorPage, WaterJarSuppliersPage, WaterDistributionPage, DeliveryManagementPage, BillingInvoicesPage, CustomerManagementPage, LoginPage, CustomerAccessPage, SignupPage, ResetPasswordPage, AdminLogin]);

function RouteWarmup() {
  const { pathname } = useLocation();

  // Start the destination module alongside the layout/guard on direct entries.
  // Imports only prepare code: guards still control rendering and database access.
  useEffect(() => {
    const connection = navigator.connection;
    if (connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType || "")) return;
    const match = warmableRoutes.find(([pattern]) => matchPath({ path: pattern, end: true }, pathname));
    if (!match) return;
    const page = match[1];

    const prepare = [page];
    if (!PUBLIC_WARMABLE_PAGES.has(page)) {
      if (pathname === "/admin" || pathname.startsWith("/admin/")) prepare.push(ProtectedAdminRoute, AdminLayout);
      else prepare.push(ProtectedRoute, AppLayout);
    }
    for (const component of new Set(prepare)) component.preload().catch(() => {});
  }, [pathname]);
  useEffect(() => {
    let timer;
    const warm = event => {
      const connection = navigator.connection;
      if (connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType || "")) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      if (event.type === "pointerover" && event.relatedTarget instanceof Node && anchor.contains(event.relatedTarget)) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      const match = warmableRoutes.find(([pattern]) => matchPath({ path: pattern, end: true }, url.pathname));
      if (!match) return;
      clearTimeout(timer);
      if (event.type === "pointerover") timer = setTimeout(() => { match[1].preload().catch(() => {}); }, 90);
      else match[1].preload().catch(() => {});
    };
    const cancel = event => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (anchor && (!(event.relatedTarget instanceof Node) || !anchor.contains(event.relatedTarget))) clearTimeout(timer);
    };
    document.addEventListener("pointerover", warm, { passive: true });
    document.addEventListener("pointerout", cancel, { passive: true });
    document.addEventListener("focusin", warm);
    document.addEventListener("pointerdown", warm, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", warm);
      document.removeEventListener("pointerout", cancel);
      document.removeEventListener("focusin", warm);
      document.removeEventListener("pointerdown", warm);
    };
  }, []);
  return null;
}


function PlaceholderPage({ title, description }) {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-700">
            JalVyapar Module
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {title}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {description || "This module is under development."}
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
            Module development pending
          </div>
        </div>
      </div>
    </main>
  );
}

// ========================================
// APP ROUTER
// ========================================

export default function AppRouter() {
  return (
    <BrowserRouter>

      {/* Global PWA install prompt.
          Must stay outside Routes. */}
      <RouteWarmup />
      <RouteDocumentMode />
      <RouteSEO />

      <Routes>

        {/* =====================================
            PLATFORM ADMIN
        ===================================== */}

        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        <Route element={<ProtectedAdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>

            <Route
              index
              element={<Navigate to="/admin/dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />

            <Route
              path="businesses"
              element={<AdminBusinesses />}
            />

            <Route
              path="businesses/:businessId"
              element={<AdminBusinessDetails />}
            />

            <Route
              path="subscriptions"
              element={<AdminSubscriptions />}
            />

            <Route
              path="settings"
              element={<AdminSettings />}
            />

            <Route
              path="revenue"
              element={<AdminRevenue />}
            />

            <Route
              path="revenue/new"
              element={<AdminPaymentEntry />}
            />

            <Route
              path="plans"
              element={<AdminPlans />}
            />

            <Route
              path="renewals"
              element={<AdminRenewals />}
            />

            <Route
              path="support-tickets"
              element={<AdminSupport />}
            />

            <Route
              path="activity-logs"
              element={<AdminActivityLogs />}
            />

            <Route
              path="users"
              element={<AdminUsers />}
            />

            <Route
              path="configuration"
              element={<AdminConfiguration />}
            />

            <Route
              path="announcements"
              element={<AdminAnnouncements />}
            />

            <Route
              path="registration-requests"
              element={<RegistrationRequestsPage />}
            />

          </Route>
        </Route>

        {/* =====================================
            PUBLIC ROUTES
        ===================================== */}

        <Route
          path="/"
          element={<LandingPage />}
        />

        <Route
          path="/privacy-policy"
          element={<PrivacyPolicyPage />}
        />

        <Route
          path="/terms"
          element={<TermsPage />}
        />

        <Route path="/refund-cancellation-policy" element={<RefundCancellationPage />} />
        <Route path="/cookie-policy" element={<CookiePolicyPage />} />
        <Route path="/acceptable-use-policy" element={<AcceptableUsePage />} />
        <Route path="/account-deletion" element={<AccountDeletionPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/help" element={<HelpCenterPage />} />
        <Route path="/guides" element={<BusinessGuidesPage />} />

        <Route
          path="/features"
          element={<FeaturesPage />}
        />
        
        <Route
          path="/pricing"
          element={<PricingPage />}
        />

        <Route
          path="/how-it-works"
          element={<HowItWorksPage />}
        />

        <Route
          path="/dashboard-preview"
          element={<DashboardPreviewPage />}
        />
        {/* Public solution pages */}
        <Route path="/solutions" element={<Navigate to="/solutions/water-jar-suppliers" replace />} />
        <Route path="/solutions/water-jar-suppliers" element={<WaterJarSuppliersPage />} />
        <Route path="/solutions/water-distribution" element={<WaterDistributionPage />} />
        <Route path="/solutions/delivery-management" element={<DeliveryManagementPage />} />
        <Route path="/solutions/billing-invoices" element={<BillingInvoicesPage />} />
        <Route path="/solutions/customer-management" element={<CustomerManagementPage />} />
        {/* Free Tools */}

        <Route
          path="/tools"
          element={<ToolsPage />}
        />

        <Route
          path="/tools/:toolId"
          element={<ToolCalculatorPage />}
        />

        {/* Blog */}

        <Route
          path="/blog"
          element={
            <PlaceholderPage
              title="JalVyapar Blog"
              description="Water delivery business tips, water management guides and industry updates."
            />
          }
        />

        <Route
          path="/blog/:slug"
          element={
            <PlaceholderPage
              title="Blog Article"
              description="The requested blog article will be available here."
            />
          }
        />

        {/* =====================================
            AUTHENTICATION
        ===================================== */}

        <Route path="/customer/login" element={<CustomerAccessPage />} />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/signup"
          element={<SignupPage />}
        />

        <Route
          path="/reset-password"
          element={<ResetPasswordPage />}
        />

        <Route
          path="/auth/confirmed"
          element={<AuthConfirmedPage confirmation />}
        />

        <Route
          path="/registration-pending"
          element={<AuthConfirmedPage />}
        />

        {/* =====================================
            PROTECTED BUSINESS APPLICATION
        ===================================== */}

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>

            {/* Dashboard */}

            <Route
              path="/dashboard"
              element={<DashboardPage />}
            />

            {/* =====================================
                CUSTOMER MANAGEMENT
            ===================================== */}

            <Route
              path="/customers"
              element={<CustomersPage />}
            />

            <Route
              path="/customers/new"
              element={<CustomerCreatePage />}
            />

            <Route
              path="/customers/import"
              element={<BulkCustomerImportPage />}
            />

            <Route
              path="/customers/:customerId"
              element={<CustomerDetailPage />}
            />

            <Route
              path="/customers/:customerId/edit"
              element={<CustomerEditPage />}
            />





            {/* =====================================
                MONTHLY CARD
            ===================================== */}

            <Route
              path="/monthly-card"
              element={<MonthlyCardPage />}
            />



            {/* Customer Groups */}

            <Route
              path="/groups"
              element={<GroupsPage />}
            />



            <Route
              path="/groups/:id"
              element={<GroupDetailPage />}
            />

            {/* =====================================
                OPERATIONS
            ===================================== */}

            {/* Deliveries */}

            <Route
              path="/deliveries"
              element={<DeliveriesPage />}
            />

            <Route
              path="/deliveries/new"
              element={<DeliveryCreatePage />}
            />

            <Route
              path="/deliveries/bulk"
              element={<BulkDeliveryPage />}
            />

            {/* Events */}

            <Route
              path="/events"
              element={<EventsPage />}
            />

            <Route
              path="/events/:eventId"
              element={<EventDetailsPage />}
            />

            {/* Load / Unload */}

            <Route
              path="/load-unload"
              element={
                <PlaceholderPage title="Load / Unload Management" />
              }
            />

            {/* Route Management */}

            <Route
              path="/routes"
              element={<RoutesPage />}
            />

            {/* Products */}

            <Route
              path="/products"
              element={<ProductsPage />}
            />

            <Route
              path="/products/:productId"
              element={<ProductDetailPage />}
            />

            {/* Jar Management */}

            <Route
              path="/jars"
              element={<JarManagementPage />}
            />

            {/* Monthly Import */}

            <Route
              path="/imports/monthly"
              element={<MonthlyImportPage />}
            />

            {/* =====================================
                PAYMENTS & BILLING
            ===================================== */}

            <Route
              path="/payments"
              element={<PaymentsPage />}
            />

            <Route
              path="/payments/new"
              element={<PaymentCreatePage />}
            />

            <Route
              path="/employee-payments"
              element={
                <PlaceholderPage title="Employee Payments" />
              }
            />

            <Route
              path="/ledger"
              element={<LedgerPage />}
            />

            {/* Subscription */}

            <Route
              path="/subscription"
              element={<PublicSubscriptionPage />}
            />

            <Route
              path="/subscription/checkout"
              element={<SubscriptionCheckoutPage />}
            />

            <Route
              path="/subscription/payment-submission"
              element={<SubscriptionPaymentSubmissionPage />}
            />

            <Route
              path="/subscription/payment-status"
              element={<SubscriptionPaymentStatusPage />}
            />

            <Route
              path="/subscription/history"
              element={<SubscriptionHistoryPage />}
            />

            <Route
              path="/subscription/my-plan"
              element={<MySubscriptionPage />}
            />

            <Route
              path="/subscription/upgrade"
              element={<SubscriptionUpgradePage />}
            />

            {/* Invoices */}

            <Route
              path="/invoices"
              element={<InvoicesPage />}
            />

            <Route
              path="/invoices/new"
              element={<CreateInvoicePage />}
            />

            <Route
              path="/invoices/:invoiceId/edit"
              element={<EditInvoicePage />}
            />

            <Route
              path="/invoices/:invoiceId"
              element={<InvoiceDetailPage />}
            />

            {/* Invoice Printing */}

            <Route
              path="/invoices/:invoiceId/print/summary"
              element={<SummaryInvoicePrint />}
            />

            <Route
              path="/invoices/:invoiceId/print/standard"
              element={<StandardInvoicePrint />}
            />

            <Route
              path="/invoices/:invoiceId/print/thermal"
              element={<ThermalInvoicePrint />}
            />

            <Route
              path="/invoices/:invoiceId/print/report"
              element={<ReportStyleInvoicePrint />}
            />

            <Route
              path="/invoices/printer-settings"
              element={<PrinterSettings />}
            />

            {/* Expenses */}

            <Route
              path="/expenses"
              element={<ExpensesPage />}
            />

            <Route
              path="/expenses/new"
              element={<ExpenseCreatePage />}
            />

            {/* Security Deposit Register */}
            <Route path="/security-deposits" element={<SecurityDepositsPage />} />
            {/* Wallet Transactions */}

            <Route
              path="/wallet-transactions"
              element={<WalletTransactionsPage />}
            />

           

            {/* =====================================
                TEAM MANAGEMENT
            ===================================== */}

            <Route
              path="/employees"
              element={<EmployeesPage />}
            />

            <Route
              path="/employees/:employeeId"
              element={<EmployeeDetailPage />}
            />

            <Route
              path="/employees/:employeeId/edit"
              element={<EmployeeDetailPage />}
            />

            {/* Employee Leaves */}

            <Route
              path="/leaves"
              element={
                <PlaceholderPage title="Employee Leaves" />
              }
            />

            {/* =====================================
                REPORTS & ANALYTICS
            ===================================== */}

            <Route
              path="/reports"
              element={<ReportsPage />}
            />

            <Route
              path="/reports/bulk"
              element={<ReportsPage bulk />}
            />

            {/* =====================================
                COMMUNICATION
            ===================================== */}

            <Route
              path="/support"
              element={<SupportPage />}
            />

            <Route
              path="/sms"
              element={<SmsSettingsPage />}
            />

            <Route
              path="/whatsapp"
              element={<WhatsAppCenterPage />}
            />

            {/* Business Announcements */}

            <Route
              path="/announcements"
              element={<BusinessAnnouncementsPage />}
            />

            {/* =====================================
                MY SHOP / SETTINGS
            ===================================== */}

            <Route
              path="/settings"
              element={<SettingsPage />}
            />

          </Route>
        </Route>

        {/* =====================================
            UNKNOWN ROUTES
        ===================================== */}

        <Route
          path="*"
          element={
            <AppStatePage kind="not-found" homeTo="/" />
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

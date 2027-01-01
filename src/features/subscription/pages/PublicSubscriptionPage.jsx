import BrandedLoadingState from "../../../components/common/LoadingState";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { resolveFeatureTier } from "../services/featureAccess";
import "./subscription-workspace.css";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../../../lib/supabase";
import { catalogPrice, catalogCapacity, catalogCanChoose, resolveSubscriptionCatalog } from "../services/subscriptionCatalog.js";

import {
  getActivePlans,
  getMyPayments,
  getMySubscription,
  updatePendingPayment,
  deletePendingPayment,
} from "../services/subscriptionService";

const FALLBACK_PLANS = [
  {
    code: "free_start",
    name: "Free Start",
    description: "Everything you need to get started.",
    max_customers: 25,
    price_monthly: 0,
    price_yearly: 0,
  },
  {
    code: "growth_starter",
    name: "Growth Starter",
    description: "For growing businesses getting organised.",
    max_customers: 50,
    price_monthly: 59,
    price_yearly: 590,
  },
  {
    code: "growth",
    name: "Growth",
    description: "More room for your expanding business.",
    max_customers: 100,
    price_monthly: 109,
    price_yearly: 1090,
  },
  {
    code: "growth_pro",
    name: "Growth Pro",
    description: "For established businesses with higher volume.",
    max_customers: 250,
    price_monthly: 349,
    price_yearly: 3490,
  },
  {
    code: "growth_business",
    name: "Growth Business",
    description: "For large and growing operations.",
    max_customers: 500,
    price_monthly: 699,
    price_yearly: 6990,
  },
  {
    code: "scale",
    name: "Scale",
    description: "A tailored plan for high-volume operations.",
    max_customers: null,
    is_custom: true,
    price_monthly: null,
    price_yearly: null,
  },
];

const PLAN_TIERS = [
  { id: "all", label: "All Plans" },
  { id: "starter", label: "Up to 100 Customers" },
  { id: "pro", label: "250+ & Enterprise" },
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Number(value ?? 0));

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const statusStyle = (status) => {
  const s = String(status || "").toLowerCase();

  if (["successful", "active", "approved", "paid"].includes(s)) {
    return "border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }

  if (["pending", "trial", "trialing"].includes(s)) {
    return "border-amber-200/80 bg-amber-50 text-amber-700";
  }

  if (["rejected", "failed", "expired", "cancelled"].includes(s)) {
    return "border-rose-200/80 bg-rose-50 text-rose-700";
  }

  return "border-slate-200 bg-slate-100 text-slate-600";
};

function Status({ value }) {
  return (
    <span
      data-status={String(value||"unknown").toLowerCase()} className={`jv-sub-status inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold capitalize sm:text-[11px] ${statusStyle(value)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {String(value || "Unknown").replaceAll("_", " ")}
    </span>
  );
}

const ICON_PATHS = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    plans: (
      <>
        <path d="M3 7h18M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M7 11h10M7 15h6" />
      </>
    ),
    payments: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20M7 15h3" />
      </>
    ),
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    droplet: <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </>
    ),
    upload: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    close: <path d="M18 6 6 18M6 6l12 12" />,
};

function Icon({name,size=16}){
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

function PlanCard({ plan, cycle, onChoose, busy, currentPlan, reference }) {
  const {t}=useAmritStaticLanguage();
  const custom=plan.is_custom===true,price=catalogPrice(plan,cycle),capacity=catalogCapacity(plan);
  const canChoose=catalogCanChoose(plan,cycle,reference);
  const tier=plan.code==="free_start"?"free":custom?"custom":["growth_starter","growth","growth_pro","growth_business","growth_enterprise"].includes(plan.code)?"paid":"unknown";
  const monthly=catalogPrice(plan,"monthly"),yearly=catalogPrice(plan,"yearly"),saving=monthly>0&&yearly>0?Math.max(0,monthly*12-yearly):0;
  const tone=({"free_start":"mint","growth_starter":"blue","growth":"indigo","growth_pro":"violet","growth_business":"gold","growth_enterprise":"teal","scale":"navy"})[plan.code]||"blue";
  return <article className="jv-sub-plan" data-tone={tone} data-current={currentPlan}>
    <div className="jv-plan-top">
      <span className="jv-plan-icon"><Icon name={custom?"overview":tier==="free"?"users":"plans"} size={22}/></span>
      {currentPlan?<span className="jv-plan-tag current">{t("Current plan")}</span>:reference?<span className="jv-plan-tag">{t("Reference price")}</span>:plan.code==="growth"?<span className="jv-plan-tag">{t("Recommended")}</span>:null}
    </div>
    <div className="jv-plan-heading"><h3>{plan.name}</h3><p>{plan.description||t("Business subscription")}</p></div>
    <div className="jv-plan-price">{custom?<strong>{t("Custom")}</strong>:price===null?<strong>{t("Unavailable")}</strong>:<><strong>₹{new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(price)}</strong><span>/{t(cycle==="yearly"?"year":"month")}</span></>}</div>
    {cycle==="yearly"&&saving>0&&<span className="jv-plan-saving">{t("Save")} ₹{new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(saving)} {t("yearly")}</span>}
    <div className="jv-plan-cap"><span><Icon name="users" size={15}/>{t("Customer capacity")}</span><b>{capacity!==null?money(capacity):t(custom?"Custom":"Unavailable")}</b></div>
    <ul className="jv-plan-feature-list">
      {tier==="custom"?<li><Icon name="check" size={14}/>{t("Tailored capacity and pricing")}</li>:tier==="unknown"?<li>{t("Confirm included features before choosing")}</li>:<>
        <li><Icon name="check" size={14}/>{t("Customers and daily deliveries")}</li>
        <li><Icon name="check" size={14}/>{t("Products and customer payments")}</li>
        <li data-locked={tier==="free"}>{tier==="free"?<LockKeyhole size={14}/>:<Icon name="check" size={14}/>}<span>{t("Reports, invoices and advanced tools")}</span></li>
      </>}
    </ul>
    <button type="button" className="jv-sub-btn jv-plan-cta" disabled={busy||currentPlan||!canChoose} onClick={()=>onChoose(plan)}>
      {t(busy?"Please wait...":currentPlan?"Current plan":custom?"Contact sales":!canChoose?"Check plan availability":"Choose plan")}
      {!busy&&!currentPlan&&canChoose&&<Icon name="arrow" size={15}/>}
    </button>
  </article>;
}

function MyPlanSection({subscription,onUpgrade}) {
  const {t}=useAmritStaticLanguage();
  if(!subscription)return <div className="jv-sub-panel jv-sub-empty"><span className="jv-sub-empty-icon"><Icon name="plans" size={25}/></span><h3>{t("No active subscription")}</h3><p>{t("Choose a plan to get started with JalVyapar.")}</p><button type="button" className="jv-sub-btn primary" onClick={onUpgrade}>{t("Explore plans")}<Icon name="arrow" size={15}/></button></div>;
  const plan=Array.isArray(subscription.subscription_plans)?subscription.subscription_plans[0]||{}:subscription.subscription_plans||{};
  const rawLimit=subscription.custom_customer_limit??plan.max_customers;
  const limit=rawLimit!=null&&Number.isFinite(Number(rawLimit))&&Number(rawLimit)>0?Number(rawLimit):null;
  const rawUsed=subscription.active_customer_count,used=rawUsed!=null&&Number.isFinite(Number(rawUsed))?Math.max(0,Number(rawUsed)):null;
  const percent=limit&&used!=null?Math.min(100,Math.max(0,used/limit*100)):null;
  const accessTier=resolveFeatureTier(subscription),rawStatus=String(subscription.status||"").toLowerCase();
  const shownStatus=accessTier==="restricted"&&["active","trialing"].includes(rawStatus)?"Access unavailable":subscription.status;
  const validUntil=subscription.access_expires_at||subscription.ends_at||subscription.trial_ends_at;
  const planType=subscription.is_complimentary?t("Complimentary"):plan.code==="free_start"?t("Free"):plan.is_custom?t("Custom"):t("Paid");
  return <div className="jv-sub-membership">
    <section className="jv-member-card">
      <div className="jv-member-top"><span className="jv-member-icon"><Icon name="plans" size={25}/></span><Status value={shownStatus}/></div>
      <p className="jv-sub-eyebrow">{t("Your Current Membership")}</p>
      <h2>{plan.name||t("Subscription")}</h2>
      <p className="jv-member-description">{plan.description||t("Business subscription")}</p>
      <div className="jv-member-details"><div><small>{t("Billing Cycle")}</small><b>{subscription.billing_cycle?t(subscription.billing_cycle):"—"}</b></div><div><small>{t("Started On")}</small><b>{formatDate(subscription.starts_at)}</b></div><div><small>{t("Valid Until")}</small><b>{validUntil?formatDate(validUntil):t("Not specified")}</b></div></div>
      <button type="button" onClick={onUpgrade} className="jv-sub-btn jv-member-cta">{t("Change subscription")}<Icon name="arrow" size={16}/></button>
    </section>
    <section className="jv-sub-panel jv-capacity-panel">
      <div className="jv-sub-panel-heading"><div><h3>{t("Customer capacity")}</h3><p>{t("Active customers in your business")}</p></div><span className="jv-sub-empty-icon"><Icon name="users" size={21}/></span></div>
      <div className="jv-capacity-body">
        <div className="jv-capacity-ring" style={{"--usage":(percent??0)+"%"}}><div><strong>{used==null?"—":money(used)}</strong><span>{limit!=null?"/ "+money(limit):t(plan.is_custom?"Custom capacity":"Limit unavailable")}</span></div></div>
        <div className="jv-capacity-info"><b>{percent===null?t("Capacity unavailable"):Math.round(percent)+"%"}</b><span>{percent===null?t("Check your plan for details"):t("of customer limit used")}</span>{limit!=null&&used!=null&&<span>{money(Math.max(0,limit-used))} {t("customers remaining")}</span>}</div>
      </div>
      <div className="jv-info-list"><div><span>{t("Plan type")}</span><b>{planType}</b></div><div><span>{t("Access override")}</span><b>{t(subscription.full_access_override?"Enabled":"No")}</b></div></div>
      {subscription.grant_reason&&<p className="jv-sub-note">{subscription.grant_reason}</p>}
    </section>
  </div>;
}

function PaymentRow({payment,onUploadProof,onEditPending,onDeletePending,deletingId}) {
  const {t}=useAmritStaticLanguage();const pending=String(payment.payment_status||"").toLowerCase()==="pending";
  return <article className="jv-pay-row">
    <div className="jv-pay-ident"><span className="jv-pay-icon"><Icon name="payments" size={19}/></span><div><strong>{payment.subscription_plans?.name||payment.plan_name||t("Subscription")}</strong><small>#{String(payment.id||"").slice(0,8)} · {formatDate(payment.created_at)}</small></div></div>
    <div className="jv-pay-reference"><b>{String(payment.payment_method||"—").replaceAll("_"," ")}</b><small>{payment.reference_no? "UTR: "+payment.reference_no:t("No reference")}</small></div>
    <div className="jv-pay-amount"><b>{payment.amount!=null&&Number.isFinite(Number(payment.amount))?"₹"+new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(Number(payment.amount)):"—"}</b><Status value={payment.payment_status}/></div>
    <div className="jv-pay-actions">{pending?<><button type="button" className="jv-sub-btn mini" onClick={()=>onUploadProof(payment)}><Icon name="upload" size={13}/>{t("Proof")}</button><button type="button" className="jv-sub-btn mini" onClick={()=>onEditPending(payment)}><Icon name="edit" size={13}/>{t("Edit")}</button><button type="button" className="jv-sub-btn mini danger" disabled={deletingId===payment.id} onClick={()=>onDeletePending(payment)}><Icon name="trash" size={13}/>{t(deletingId===payment.id?"Deleting...":"Delete")}</button></>:<small>{payment.rejection_reason||payment.notes||"—"}</small>}</div>
  </article>;
}
function PaymentHistory({payments,loading,error,onRetry,onUploadProof,onEditPending,onDeletePending,deletingId,preview=false}) {
 const {t}=useAmritStaticLanguage();const [filter,setFilter]=useState("all"),[maxRows,setMaxRows]=useState(20);
 const visible=preview?payments.slice(0,3):payments.filter(p=>filter==="all"||String(p.payment_status||"").toLowerCase()===filter);
 const statuses=[...new Set(payments.map(p=>String(p.payment_status||"").toLowerCase()).filter(Boolean))];
 if(loading)return <BrandedLoadingState message="Loading transactions..." compact={preview}/>;
 return <section className="jv-sub-panel jv-payments">
  {error&&<div role="alert" className="jv-sub-alert danger"><span>{error}</span><button type="button" onClick={onRetry} className="jv-sub-btn mini">{t("Retry")}</button></div>}
  {!preview&&<div className="jv-pay-toolbar"><div><h3>{t("All Transactions")}</h3><small>{payments.length} {t("payment records")}</small></div><label><span className="sr-only">{t("Filter status")}</span><select value={filter} onChange={e=>{setFilter(e.target.value);setMaxRows(20);}}><option value="all">{t("All statuses")}</option>{statuses.map(status=><option key={status} value={status}>{t(status.replaceAll("_"," "))}</option>)}</select></label></div>}
  {!visible.length?<div className="jv-sub-empty"><span className="jv-sub-empty-icon"><Icon name="payments" size={22}/></span><h3>{t(payments.length?"No matching transactions":"No transactions yet")}</h3><p>{t("Your payment records will appear here.")}</p></div>:<div className="jv-pay-list">{visible.slice(0,preview?3:maxRows).map(payment=><PaymentRow key={payment.id} payment={payment} onUploadProof={onUploadProof} onEditPending={onEditPending} onDeletePending={onDeletePending} deletingId={deletingId}/>)}</div>}
  {!preview&&visible.length>maxRows&&<button type="button" className="jv-sub-btn jv-show-more" onClick={()=>setMaxRows(n=>n+20)}>{t("Show more")} ({visible.length-maxRows})</button>}
 </section>;
}
export default function PublicSubscriptionPage({
  checkoutPath = "/subscription/checkout",
  loginPath = "/login",
  contactPath = "/contact",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const initialTabSetRef = useRef(false);

  const [tab, setTab] = useState("plans");
  const [cycle, setCycle] = useState("monthly");
  const [planTier, setPlanTier] = useState("all");
  const [plans, setPlans] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loggedIn,setLoggedIn]=useState(false);
  const [authReady,setAuthReady]=useState(false);
  const [sessionProblem,setSessionProblem]=useState(false);

  const [loadingPlans, setLoadingPlans] = useState(true);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [busyPlan, setBusyPlan] = useState("");
  const [error, setError] = useState("");
  const [accountError, setAccountError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [toastSuccess, setToastSuccess] = useState("");

  // Edit / Delete Pending Payment States
  const [editingPayment, setEditingPayment] = useState(null);
  const [editRef, setEditRef] = useState("");
  const [editMethod, setEditMethod] = useState("upi");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadPlans = useCallback(async () => {
    setLoadingPlans(true);
    setCatalogStatus("loading");
    setError("");
    try {
      const catalog = resolveSubscriptionCatalog(await getActivePlans(), FALLBACK_PLANS);
      setPlans(catalog.plans);
      setCatalogStatus(catalog.status);
      if (catalog.status !== "live") setError("Live pricing is unavailable. Reference prices are not confirmed offers.");
    } catch (e) {
      console.error(e);
      setPlans(FALLBACK_PLANS);
      setCatalogStatus("reference");
      setError("Live pricing is unavailable. Reference prices are not confirmed offers.");
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  const loadAccount = useCallback(async () => {
    setLoadingAccount(true);
    setAccountError("");

    try {
      const result = await getMySubscription();
      const data = result?.data ?? result ?? null;
      setSubscription(Array.isArray(data) ? data[0] || null : data);
    } catch (e) {
      console.error(e);
      setAccountError(e?.message || "Unable to load your subscription.");
      setSubscription(null);
    } finally {
      setLoadingAccount(false);
    }
  }, []);

  const loadPayments = useCallback(async () => {
    setLoadingPayments(true);
    setPaymentError("");

    try {
      const result = await getMyPayments();
      const data = result?.data ?? result ?? [];
      setPayments(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setPaymentError(e?.message || "Unable to load payment history.");
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setSessionProblem(false);
    let data;
    try{const result=await supabase.auth.getSession();if(result.error)throw result.error;data=result.data;}catch(error){console.error(error);setSessionProblem(true);setAuthReady(true);return;}
    const logged=Boolean(data?.session);setLoggedIn(logged);setAuthReady(true);

    if (logged) {
      if (!initialTabSetRef.current) {
        setTab(location.state?.lockedFeature?"plans":"overview");
        initialTabSetRef.current = true;
      }
      await Promise.allSettled([loadAccount(), loadPayments()]);
    } else {
      setSubscription(null);
      setPayments([]);
      setTab("plans");
    }
  }, [loadAccount, loadPayments, location.state?.lockedFeature]);

  useEffect(()=>{if(location.state?.lockedFeature)setTab("plans");},[location.key]);
  useEffect(() => {
    loadPlans();
    loadDashboard();
  }, [loadPlans, loadDashboard]);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;

      const logged = Boolean(session);
      setLoggedIn(logged);setAuthReady(true);setSessionProblem(false);

      if (logged) {
        loadAccount();
        loadPayments();
      } else {
        initialTabSetRef.current = false;
        setSubscription(null);
        setPayments([]);
        setTab("plans");
      }
    });

    return () => data.subscription.unsubscribe();
  }, [loadAccount, loadPayments]);

  const openEditModal = (payment) => {
    setToastSuccess("");
    setPaymentError("");
    setEditingPayment(payment);
    setEditRef(payment.reference_no || "");
    setEditMethod(payment.payment_method || "upi");
  };

  const handleUploadProof = (payment) => {
    navigate(
      `/subscription/payment-submission?paymentId=${encodeURIComponent(
        payment.id
      )}`
    );
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingPayment || savingEdit || !editRef.trim()) return;

    setSavingEdit(true);
    setPaymentError("");

    try {
      await updatePendingPayment(editingPayment.id, {
        paymentMethod: editMethod,
        referenceNo: editRef.trim(),
      });

      setPayments((prev) =>
        prev.map((item) =>
          item.id === editingPayment.id
            ? {
                ...item,
                reference_no: editRef.trim(),
                payment_method: editMethod,
                updated_at: new Date().toISOString(),
              }
            : item
        )
      );

      setToastSuccess("Pending payment updated.");
      setEditingPayment(null);
    } catch (e) {
      setPaymentError(e?.message || "Unable to update pending payment.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePending = async (payment) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Delete this pending payment request?"
    );
    if (!confirmed) return;

    setDeletingId(payment.id);
    setToastSuccess("");
    setPaymentError("");

    try {
      await deletePendingPayment(payment.id);

      setPayments((prev) =>
        prev.filter((item) => item.id !== payment.id)
      );
      setToastSuccess("Pending payment deleted.");
    } catch (e) {
      setPaymentError(e?.message || "Unable to delete pending payment.");
    } finally {
      setDeletingId("");
    }
  };

  const pendingPayments = useMemo(
    () =>
      payments.filter(
        (p) => String(p.payment_status || "").toLowerCase() === "pending"
      ),
    [payments]
  );

  const visiblePlans = useMemo(() => {
    const sorted = [...plans].sort((a, b) => {
      if (a.is_custom) return 1;
      if (b.is_custom) return -1;
      return Number(a.price_monthly || 0) - Number(b.price_monthly || 0);
    });

    if (planTier === "starter") {
      return sorted.filter(
        (p) => !p.is_custom && Number(p.max_customers || 0) <= 100
      );
    }

    if (planTier === "pro") {
      return sorted.filter(
        (p) => p.is_custom || Number(p.max_customers || 0) >= 250
      );
    }

    return sorted;
  }, [plans, planTier]);

  // Private workspace metadata is owned by RouteSEO.

  const choosePlan = async (plan) => {
    if (busyPlan || !catalogCanChoose(plan, cycle, catalogStatus !== "live")) return;

    if (plan.is_custom) {
      navigate(contactPath);
      return;
    }

    setBusyPlan(plan.code);

    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      const destination = `${checkoutPath}?${new URLSearchParams({
        plan: plan.code,
        cycle,
      }).toString()}`;

      if (!data?.session) {
        navigate(`${loginPath}?redirect=${encodeURIComponent(destination)}`);
        return;
      }

      navigate(destination);
    } catch (e) {
      console.error(e);
      setError("Unable to verify your login session. Please try again.");
    } finally {
      setBusyPlan("");
    }
  };

  const isActiveSubscription=resolveFeatureTier(subscription)!=="restricted";
  const currentPlanCode=Array.isArray(subscription?.subscription_plans)?subscription.subscription_plans[0]?.code:subscription?.subscription_plans?.code;

  const tabs = [
    ...(loggedIn
      ? [{ id: "overview", label: "Overview", icon: "overview" }]
      : []),
    { id: "plans", label: "Plans & Pricing", icon: "plans" },
    ...(loggedIn
      ? [{ id: "payments", label: "Payments", icon: "payments" }]
      : []),
  ];


  if(!authReady)return <BrandedLoadingState message="Checking your session..."/>;
  if(sessionProblem)return <main className="jv-sub-workspace"><div className="jv-sub-container"><div role="alert" className="jv-sub-alert danger"><span>{amritStaticT("Unable to verify your login session. Please try again.")}</span><button className="jv-sub-btn mini" type="button" onClick={loadDashboard}>{amritStaticT("Retry")}</button></div></div></main>;
  return (
    <main className="jv-sub-workspace min-h-screen">
      <div className="jv-sub-container">
        {location.state?.lockedFeature&&<div role="status" className="jv-sub-alert warning"><LockKeyhole size={20}/><div><strong>{amritStaticT("Premium plan required")}</strong><p>{amritStaticT("Choose a subscription to unlock this feature.")}</p></div></div>}
        <section className="jv-sub-hero">
          <div><div className="jv-sub-eyebrow"><Icon name="plans" size={15}/>{amritStaticT("Subscription centre")}</div><h1>{amritStaticT("Manage your subscription")}</h1><p>{amritStaticT("Choose a plan, track your customer capacity and manage payments.")}</p></div>
          <div className="jv-sub-hero-actions">{!loggedIn?<button type="button" className="jv-sub-btn hero" onClick={()=>navigate(loginPath)}>{amritStaticT("Sign in")}</button>:null}<button type="button" className="jv-sub-btn hero" onClick={()=>navigate(contactPath)}>{amritStaticT("Contact support")}<Icon name="arrow" size={15}/></button></div>
        </section>
        {tabs.length>1&&<nav className="jv-sub-tabs" aria-label={amritStaticT("Subscription workspace")}>{tabs.map(item=><button key={item.id} type="button" aria-current={tab===item.id?"page":undefined} onClick={()=>setTab(item.id)}><Icon name={item.icon} size={18}/><span>{amritStaticT(item.label)}</span>{item.id==="payments"&&pendingPayments.length>0&&<b>{pendingPayments.length}</b>}</button>)}</nav>}
        {toastSuccess&&<div role="status" className="jv-sub-alert success"><Icon name="check" size={19}/><span>{toastSuccess}</span><button type="button" aria-label={amritStaticT("Dismiss")} onClick={()=>setToastSuccess("")}><Icon name="close" size={17}/></button></div>}
        {tab==="overview"&&loggedIn&&<section className="jv-sub-section">
          {loadingAccount?<BrandedLoadingState message="Loading subscription..."/>:accountError?<div role="alert" className="jv-sub-alert danger"><span>{accountError}</span><button type="button" className="jv-sub-btn mini" onClick={loadAccount}>{amritStaticT("Retry")}</button></div>:<MyPlanSection subscription={subscription} onUpgrade={()=>setTab("plans")}/>}
          {pendingPayments.length>0&&<div className="jv-sub-alert warning"><Icon name="clock" size={21}/><div><strong>{pendingPayments.length} {amritStaticT("pending payment requests")}</strong><p>{amritStaticT("Manual payments are awaiting verification.")}</p></div><button type="button" className="jv-sub-btn mini" onClick={()=>setTab("payments")}>{amritStaticT("View payments")}<Icon name="arrow" size={13}/></button></div>}
          <div className="jv-sub-section-head"><div><h2>{amritStaticT("Recent payments")}</h2><p>{amritStaticT("Your latest subscription transactions")}</p></div><button type="button" className="jv-sub-btn mini" onClick={()=>setTab("payments")}>{amritStaticT("View all")}<Icon name="arrow" size={14}/></button></div>
          <PaymentHistory preview payments={payments} loading={loadingPayments} error={paymentError} onRetry={loadPayments} onUploadProof={handleUploadProof} onEditPending={openEditModal} onDeletePending={handleDeletePending} deletingId={deletingId}/>
        </section>}
        {tab==="plans"&&<section className="jv-sub-section">
          <div className="jv-sub-controls jv-sub-panel"><div className="jv-sub-section-head"><div><h2>{amritStaticT("Choose the right customer capacity")}</h2><p>{amritStaticT("Compare plans and choose your billing cycle.")}</p></div><div className="jv-sub-segment" aria-label={amritStaticT("Billing Cycle")}>{["monthly","yearly"].map(value=><button type="button" key={value} aria-pressed={cycle===value} onClick={()=>setCycle(value)}>{amritStaticT(value==="monthly"?"Monthly":"Yearly")}</button>)}</div></div>
          <div className="jv-sub-filters"><span>{amritStaticT("Filter capacity")}</span>{PLAN_TIERS.map(tier=><button key={tier.id} type="button" aria-pressed={planTier===tier.id} onClick={()=>setPlanTier(tier.id)}>{amritStaticT(tier.label)}</button>)}</div></div>
          {error&&<div role="alert" className="jv-sub-alert warning"><span>{error}</span>{catalogStatus==="reference"&&<button type="button" onClick={loadPlans} className="jv-sub-btn mini">{amritStaticT("Retry")}</button>}</div>}
          {loadingPlans?<BrandedLoadingState message="Loading plans..."/>:visiblePlans.length===0?<div className="jv-sub-panel jv-sub-empty"><h3>{amritStaticT("No plans match this filter.")}</h3><button type="button" className="jv-sub-btn" onClick={()=>setPlanTier("all")}>{amritStaticT("Show all plans")}</button></div>:<div className="jv-sub-plan-grid">{visiblePlans.map(plan=><PlanCard key={plan.id||plan.code} plan={plan} cycle={cycle} reference={catalogStatus!=="live"} onChoose={choosePlan} busy={busyPlan===plan.code} currentPlan={isActiveSubscription&&currentPlanCode===plan.code}/>)}</div>}
          <div className="jv-sub-contact-panel"><div><h3>{amritStaticT("Need higher customer capacity?")}</h3><p>{amritStaticT("Talk to our team about a tailored Scale plan.")}</p></div><button type="button" className="jv-sub-btn primary" onClick={()=>navigate(contactPath)}>{amritStaticT("Contact sales")}<Icon name="arrow" size={15}/></button></div>
        </section>}
        {tab==="payments"&&loggedIn&&<section className="jv-sub-section"><div className="jv-sub-section-head"><div><h2>{amritStaticT("Payment History")}</h2><p>{amritStaticT("View and manage your subscription transactions.")}</p></div></div><PaymentHistory payments={payments} loading={loadingPayments} error={paymentError} onRetry={loadPayments} onUploadProof={handleUploadProof} onEditPending={openEditModal} onDeletePending={handleDeletePending} deletingId={deletingId}/></section>}
        <footer className="jv-sub-footer"><ShieldCheck size={15}/><span>{amritStaticT("All prices in INR · Manual payments subject to verification")}</span></footer>
      </div>

      {/* Edit Pending Payment Modal */}
      {editingPayment && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !savingEdit) {
              setEditingPayment(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="public-edit-pending-title"
            className="w-full max-w-md overflow-hidden rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            <header className="flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <h3
                id="public-edit-pending-title"
                className="text-xs font-bold uppercase tracking-wider sm:text-sm"
              >{amritStaticT("Edit Pending Payment")}</h3>

              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditingPayment(null)}
                aria-label={amritStaticT("Close modal")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <Icon name="close" size={15} />
              </button>
            </header>

            <form onSubmit={handleSaveEdit} className="space-y-3.5 p-4">
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Payment Method")}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["upi", "UPI"],
                      ["bank_transfer", "Bank Transfer"],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setEditMethod(val)}
                        className={`h-9 rounded-xl border text-xs font-semibold transition ${
                          editMethod === val
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-200 bg-[#faf8f5]/70 text-slate-700"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="public-edit-utr"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >{amritStaticT("UTR / Transaction Reference")}</label>
                  <input
                    id="public-edit-utr"
                    type="text"
                    required
                    maxLength={120}
                    value={editRef}
                    onChange={(e) => setEditRef(e.target.value)}
                    placeholder={amritStaticT("Enter updated UTR or transaction ID")}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 font-mono text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditingPayment(null)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >{amritStaticT("Cancel")}</button>

                <button
                  type="submit"
                  disabled={savingEdit || !editRef.trim()}
                  className="h-9 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingEdit ? amritStaticT("Saving...") : amritStaticT("Save Changes")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

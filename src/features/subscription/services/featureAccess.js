const PAID_CODES = new Set(["growth_starter","growth","growth_pro","growth_business","growth_enterprise","scale"]);
const basePaths = new Set(["/dashboard","/customers","/customers/new","/products","/deliveries","/deliveries/new","/payments","/payments/new","/settings","/support","/subscription"]);
const safeSubpath = /^\/(?:subscription)(?:\/[^/]+)*$/;
const basicCustomerDetail = /^\/customers\/(?!import(?:\/|$)|new(?:\/|$))[^/]+(?:\/edit)?$/;
const basicProductDetail = /^\/products\/[^/]+$/;

export function resolveFeatureTier(subscription, now = Date.now()) {
  if (!subscription) return "restricted";
  const readDate = value => value == null ? null : Date.parse(value);
  const starts=readDate(subscription.starts_at), ends=readDate(subscription.ends_at), trial=readDate(subscription.trial_ends_at), expires=readDate(subscription.access_expires_at);
  if (!Number.isFinite(starts)||starts>now || [ends,trial,expires].some(value=>value!==null&&!Number.isFinite(value))) return "restricted";
  const status=String(subscription.status||"").toLowerCase();
  const valid=status==="active"?(ends===null||ends>now):status==="cancelled"?(ends!==null&&ends>now):status==="trialing"?((trial??ends)>now&&(ends===null||ends>now)):false;
  if(!valid)return "restricted";
  const plan=Array.isArray(subscription.subscription_plans)?subscription.subscription_plans[0]:subscription.subscription_plans;
  if(subscription.full_access_override===true&&(expires===null||expires>now))return "premium";
  if(PAID_CODES.has(plan?.code))return "premium";
  return plan?.code==="free_start"?"free":"restricted";
}
export function isBasicFeaturePath(path) {
  if(typeof path!=="string"||!path.startsWith("/")||path.startsWith("//"))return false;
  let raw;
  try {raw=decodeURIComponent(path.split(/[?#]/)[0]).toLowerCase().replace(/\/+$/,"")||"/";} catch{return false;}
  if(raw.includes("//")||raw.includes("\\")||raw.includes("%")||raw.split("/").some(segment=>segment==="."||segment===".."))return false;
  return basePaths.has(raw)||safeSubpath.test(raw)||basicCustomerDetail.test(raw)||basicProductDetail.test(raw);
}
export function canAccessFeature(tier,path) {
  return tier==="premium" || isBasicFeaturePath(path);
}
export function canAccessDashboardTab(tier,tab) {return tab==="today"||tier==="premium";}
const freeSections=new Set(["Profile","Products","Opening Amount","Opening Delivery","Payments","Deliveries"]);
export function canAccessCustomerSection(tier,section){return tier==="premium"||freeSections.has(section);}
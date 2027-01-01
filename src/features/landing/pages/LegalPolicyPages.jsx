import LegalContents from "../components/LegalContents";
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, FileText, Lock, Mail, Settings, ShieldCheck, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../../i18n/LanguageProvider";
import LandingNavbar from "../../../components/landing/LandingNavbar";
import LandingFooter from "../../../components/landing/LandingFooter";
import { PageHeadingArt } from "../components/SubpageIllustration";

const supportEmail = "care.amritjal@gmail.com";

const policies = [
  {
    path: "/refund-cancellation-policy", title: "Cancellation & Refund Policy", icon: CreditCard, tone: "payment",
    description: "Understand subscription cancellation, payment concerns and the process for requesting a refund review.",
    highlight: "Subscription payments and your business's customer payment records are separate. Recording a payment in JalVyapar does not transfer or refund money.",
    sections: [
      { title: "Scope and subscription charges", body: ["This page concerns payments made for access to JalVyapar's software, not payments that your own customers make to your water business. Before purchasing a paid plan, review the displayed plan, included features, customer limits, billing cycle and applicable charges."] },
      { title: "Cancellation and expiry", body: ["If you wish to stop using a paid plan or do not want to renew it, contact the support team with your account and plan details. The renewal terms and expiry conditions communicated when you purchased your plan remain relevant. Access to paid features may be restricted after expiry.", "A request to cancel a subscription does not by itself establish entitlement to a refund or delete your business account. Ask support to confirm what applies to the subscription you purchased."] },
      { title: "Requesting a refund review", body: ["If you believe you were charged incorrectly, made a duplicate payment or have another subscription payment concern, contact support so the payment and account can be reviewed. Refund eligibility and any applicable amount are subject to the conditions communicated for that purchase, the circumstances of the request and applicable law.", "Refund requests are reviewed manually on a case-by-case basis. We will explain applicable eligibility, any amount and next steps after reviewing the payment and account. This does not affect rights or remedies available under applicable law."] },
      { title: "Information to provide", body: ["Include your registered email or account identifier, the affected plan, amount and payment date, transaction reference if available, and a brief explanation of the issue. Provide only information needed to identify the payment."], bullets: ["Do not email your password, OTP, full card number or bank login details.", "Retain the payment receipt or transaction reference for verification.", "A correction to a customer payment record in the application is not a refund of an actual transaction."] },
      { title: "After a review", body: ["The support team may request reasonable verification and explain the applicable outcome. If an external payment provider is involved, that provider's processes or conditions may also be relevant. See our Terms & Conditions and Privacy Policy for related provisions."] },
    ],
  },
  {
    path: "/cookie-policy", title: "Cookie Policy", icon: Settings, tone: "preferences",
    description: "Learn how browser storage and similar technologies support the JalVyapar application, and how you can manage them.",
    highlight: "Changing your browser's cookie or site-data settings may remove your saved preferences or sign you out.",
    sections: [
      { title: "Cookies and similar technologies", body: ["Cookies are small pieces of information that a website may store or read in your browser. Local storage, session storage and browser caches are related technologies. They can remember settings, maintain application state or help a website load resources." ] },
      { title: "Application functionality", body: ["JalVyapar's web application uses browser storage to remember certain preferences, including the selected language and appearance. Authentication-related storage may be needed to keep a session available. Some workspace preferences, such as navigation layout or printer settings, may be saved locally on your device."] },
      { title: "Caching and installed web application", body: ["The web application includes progressive web application features. Browser-managed caches may retain application assets to improve loading or support parts of the installed experience. Cached assets do not guarantee that every function or account record is available offline."] },
      { title: "Third-party technologies", body: ["Where external services are involved in authentication, hosting, communications, payments or other functionality, those services may use their own technologies and have their own policies. Review the policies of services involved in authentication, hosting or other supported functionality for details of their own technologies."] },
      { title: "Your browser controls", body: ["Most browsers let you review, block or delete cookies and site data. You can also manage permissions and storage through your browser settings. Clearing application data may remove locally remembered preferences and can require signing in again.", "Changing a browser setting does not automatically delete information stored on the service. Refer to the Privacy Policy and Account & Data Deletion page for related account or data requests."] },
    ],
  },
  {
    path: "/acceptable-use-policy", title: "Acceptable Use Policy", icon: ShieldCheck, tone: "use",
    description: "Understand responsible use of JalVyapar and the expectations that protect business accounts, records and the platform.",
    highlight: "Use only authorised accounts, business records and access permissions. Protect customer, employee and account information.",
    sections: [
      { title: "Permitted business use", body: ["JalVyapar provides tools for legitimate business activities, including customer records, deliveries, inventory, financial records, billing and staff management. Use the features available under your account and applicable plan."] },
      { title: "Account and staff responsibilities", body: ["Keep login credentials confidential and provide access only to authorised personnel. Business owners are responsible for assigning appropriate staff permissions, reviewing activity and removing access when it is no longer needed."] },
      { title: "Responsible handling of information", body: ["Enter only information you are authorised to manage. Take reasonable steps to keep records accurate and maintain appropriate independent backups of critical business records. Handle customer and employee data in accordance with applicable requirements and our Privacy Policy."] },
      { title: "Prohibited activities", body: ["The existing Terms & Conditions prohibit use of the platform for unlawful, fraudulent, misleading or unauthorised purposes. Examples include:"], bullets: ["Attempting unauthorised access to another account, business information or restricted systems.", "Interfering with platform operation, availability, security or performance, or uploading malicious code.", "Attempting to exploit vulnerabilities or conducting unauthorised security testing.", "Distributing spam, harmful content or information that violates applicable laws."] },
      { title: "Security concerns and misuse", body: ["If you suspect unauthorised access or misuse, contact the support team promptly. Do not share confidential account credentials when reporting an issue. The Terms & Conditions describe when access may be restricted, suspended or terminated, subject to applicable requirements."] },
    ],
  },
  {
    path: "/account-deletion", title: "Account & Data Deletion", icon: Trash2, tone: "data",
    description: "Find out how to request account closure or deletion of personal information and what to consider before making a request.",
    highlight: "Account closure, deleting a business record and deleting personal data are different requests. Closure does not necessarily mean that all records are immediately removed.",
    sections: [
      { title: "Before requesting closure", body: ["Review any outstanding subscription obligations and keep appropriate independent copies of important records you are authorised to retain. Your access to business information may be affected by account closure. Do not share customer or employee records unnecessarily when contacting support."] },
      { title: "How to request account closure", body: ["Contact the support team using the official email below. State that you are requesting account closure, identify your registered account or business, and provide a brief description of the request. The support team may ask for reasonable verification of identity and account ownership."] },
      { title: "Personal information requests", body: ["You may also contact the team to request review of a personal information access, correction or deletion concern. Specify which information your request relates to and whether you are asking for account closure or review of specific information. Do not send passwords, OTPs or other sensitive authentication details."] },
      { title: "Customer and employee information", body: ["Information about customers and employees may be entered by an authorised business user. Such requests should identify the relevant account and the person's relationship to the business without unnecessarily disclosing other people's information. Appropriate authorisation and verification may be needed."] },
      { title: "Retention and review", body: ["As described in our Privacy Policy, some information may be retained where necessary for applicable legal, accounting, security or operational purposes, or to resolve disputes. Closing an account does not necessarily require immediate deletion of every related record. Requests are subject to review and applicable retention requirements.", "This page does not promise a fixed completion period or automatic deletion. Contact support for confirmation of the outcome relevant to your request."] },
    ],
  },
];

function LegalPolicyPage({ index }) {
  const { t, locale } = useLanguage();
  const policy = policies[index];
  const headingKind = ["payments","setup","security","invoice"][index];
  const related = [{path:"/privacy-policy",title:"Privacy Policy"},{path:"/terms",title:"Terms & Conditions"},...policies.filter(p=>p.path!==policy.path)];
  return <div className="al-home min-h-screen w-full ap-public jv-legal-page">
    <LandingNavbar/>
    <main className="relative min-w-0" id="main-content">
      <section className="ap-legal px-5 py-9 sm:px-8 sm:py-12 lg:px-10">
        <div className="mx-auto max-w-[1080px]">
          <div className="ap-legal-head border-b border-[#E5E9ED] pb-6">
            <nav aria-label={t("Breadcrumb")} className="mb-4 flex items-center gap-2 text-xs text-[#64748B]">
              <Link to="/" className="hover:text-[#087E85]">{t("Home")}</Link><span aria-hidden="true">/</span><span className="text-[#101F35]">{t(policy.title)}</span>
            </nav>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#087E85]">{t("Legal Information")}</p>
            <PageHeadingArt kind={headingKind}/>
            <h1 className="mt-3 text-[27px] font-bold tracking-tight text-[#173451] sm:text-[32px]">{t(policy.title)}</h1>
            <p className="mt-4 max-w-4xl text-[13px] leading-[1.8] text-[#405168] sm:text-[14px] sm:leading-[1.75]">{t(policy.description)}</p>
            <p className="mt-4 text-xs text-[#8291A2]">{t("Effective date:")} <time dateTime="2027-01-01">{new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date("2027-01-01T00:00:00Z"))}</time></p>
          </div>
          <div className="py-8">
            <p className="text-[13px] leading-[1.8] text-[#405168] sm:text-[14px] sm:leading-[1.75]">{t(policy.highlight)}</p>
          </div>
          <LegalContents sections={policy.sections}><div className="space-y-7">
            {policy.sections.map((section,i)=><section key={section.title} id={"policy-section-"+(i+1)} className="jv-policy-chapter border-b border-[#E7EAE8] pb-6 last:border-b-0">
              <h2 className="text-[15px] font-bold leading-7 text-[#173451] sm:text-[17px]">{i+1}. {t(section.title)}</h2>
              <div className="mt-2.5 space-y-3">{section.body.map(paragraph=><p key={paragraph} className="text-[13px] leading-[1.8] text-[#405168] sm:text-[14px] sm:leading-[1.75]">{paragraph}</p>)}</div>
              {section.bullets&&<ul className="mt-3 list-disc space-y-2 pl-5 text-[13px] leading-[1.8] text-[#405168] sm:text-[14px]">{section.bullets.map(bullet=><li key={bullet}>{bullet}</li>)}</ul>}
            </section>)}
          </div></LegalContents>
          <div className="mt-8 rounded-xl border border-[#E2E8E8] bg-[#F7F8F5] p-5">
            <h2 className="text-sm font-bold text-[#173451]">{t("Questions or requests")}</h2>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">Contact Saurabh Kumar, JalVyapar support and grievance contact, at Barhog, Bind, Nalanda, Bihar, India. Review the related Privacy Policy and Terms & Conditions before making an account or payment-related request.</p>
            <a href={"mailto:"+supportEmail} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#087E85] hover:underline"><Mail size={16}/>{supportEmail}</a>
          </div>
          <div className="mt-8 rounded-xl border border-[#E2E8E8] bg-[#F7F8F5] p-5">
            <h2 className="text-sm font-bold text-[#173451]">{t("Related legal information")}</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">{related.map(item=><Link key={item.path} to={item.path} className="flex items-center justify-between gap-2 text-sm font-semibold text-[#087E85] hover:underline">{t(item.title)}<ArrowRight size={15}/></Link>)}</div>
          </div>
          <div className="mt-10 border-t border-[#E5E9ED] pt-6"><Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#087E85] hover:underline"><ArrowLeft size={15}/>{t("Back to JalVyapar")}</Link></div>
        </div>
      </section>
    </main>
    <LandingFooter/>
  </div>;
}

export function RefundCancellationPage(){return <LegalPolicyPage index={0}/>;}
export function CookiePolicyPage(){return <LegalPolicyPage index={1}/>;}
export function AcceptableUsePage(){return <LegalPolicyPage index={2}/>;}
export function AccountDeletionPage(){return <LegalPolicyPage index={3}/>;}

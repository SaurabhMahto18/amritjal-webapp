import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Droplets, KeyRound, LockKeyhole, Mail, ShieldCheck, Truck, Users, Wallet } from "lucide-react";
import LanguageToggle from "../../../components/common/LanguageToggle";
import ThemeToggle from "../../../components/common/ThemeToggle";
import { BrandLogo, BRAND_LABEL } from "../../../components/common/BrandLogo";
import { useLanguage } from "../../../i18n/LanguageProvider";
import "./auth-shell.css";

const visuals = {
  login: { title: "Manage your customers, deliveries and business in one place.", nodes: [[Truck,"Deliveries"], [Users,"Customers"], [Wallet,"Payments"]], icon: Droplets, tagline:"Water Delivery Software" },
  signup: { title: "Set up your water business in one simple place.", nodes: [[Building2,"Business registration"],[Mail,"Email verification"],[CheckCircle2,"Awaiting admin approval"]], icon: Building2, tagline:"Start your journey" },
  reset: { title: "Secure access to your business", nodes: [[Mail,"Email address"],[KeyRound,"New password"],[ShieldCheck,"Account recovery"]], icon: LockKeyhole, tagline:"Account recovery" },
};

function AuthVisual({ variant, t }) {
  const scene = visuals[variant], Icon = scene.icon;
  return <aside className="auth-v2-scene relative isolate hidden min-w-0 flex-col justify-between overflow-hidden rounded-[32px] px-8 py-9 text-white lg:flex xl:px-12 xl:py-12" aria-label={t(scene.tagline)}>
    <div aria-hidden="true" className="auth-v2-grid absolute inset-0 -z-10" />
    <div aria-hidden="true" className="absolute -bottom-28 -right-28 size-[25rem] rounded-full border border-white/15" />
    <div aria-hidden="true" className="absolute -bottom-36 -right-36 size-[30rem] rounded-full border border-white/10" />
    <div>
      <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white"><Droplets size={15} />{t(scene.tagline)}</div>
      <p className="mt-6 max-w-[480px] text-[clamp(1.65rem,3vw,2.75rem)] font-extrabold leading-[1.16] tracking-tight text-white">{t(scene.title)}</p>
    </div>
    {/* Lightweight illustrative composition replaces decorative empty gradient space. */}
    <div className="auth-v2-orbit relative mx-auto my-8 flex aspect-square w-full max-w-[360px] items-center justify-center" aria-hidden="true">
      <div className="absolute inset-[12%] rounded-full border border-cyan-200/30" />
      <div className="absolute inset-[22%] rounded-full border border-dashed border-cyan-100/40" />
      <div className="auth-v2-core relative grid size-[42%] place-items-center rounded-[32%] border border-cyan-100/60 bg-cyan-300/20 shadow-[0_0_80px_-12px_#67e8f9]"><Icon className="size-[50%] text-white" strokeWidth={1.5} /></div>
      {scene.nodes.map(([NodeIcon,label],index)=><div key={label} className={`auth-v2-node auth-v2-node-${index} absolute flex max-w-[67%] items-center gap-2 rounded-2xl border border-white/30 bg-[#102a63] px-3 py-2.5 text-white shadow-xl`}>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-cyan-200/15 text-cyan-100"><NodeIcon size={19}/></span>
        <span className="text-xs font-semibold leading-tight">{t(label)}</span>
      </div>)}
      <span className="absolute left-[23%] top-[24%] size-2 rounded-full bg-cyan-100 shadow-[0_0_12px_#67e8f9]"/>
      <span className="absolute bottom-[21%] right-[23%] size-2 rounded-full bg-cyan-100 shadow-[0_0_12px_#67e8f9]"/>
    </div>
    <div className="relative flex flex-wrap items-center gap-3 border-t border-white/20 pt-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-cyan-100"><ShieldCheck size={23}/></span>
      <div className="text-sm font-semibold leading-snug text-white">{t("Secure access to your business")}</div>
    </div>
  </aside>;
}

function AuthShowcase({ variant, t }) {
  const scene = visuals[variant];
  const isSignup = variant === "signup";
  return <aside className="auth-v3-showcase" aria-label={t(scene.tagline)}>
    <div className="auth-v3-water" aria-hidden="true"><i/><i/><i/></div>
    <div className="auth-v3-story">
      <span className="auth-v3-kicker"><Droplets size={16}/>{t(scene.tagline)}</span>
      <p>{t(scene.title)}</p>
    </div>
    <div className={`auth-v3-art auth-v3-art-${variant}`} aria-hidden="true">
      {isSignup ? <ol className="auth-v3-steps">
        {scene.nodes.map(([Icon, label], index) => <li key={label}>
          <span className="auth-v3-step-number">{String(index+1).padStart(2,"0")}</span>
          <span className="auth-v3-step-icon"><Icon size={24}/></span>
          <span>{t(label)}</span>
          <span className="auth-v3-step-dot"/>
        </li>)}
      </ol> : <div className="auth-v3-workspace">
        <div className="auth-v3-window-bar"><span/><span/><span/><Droplets size={18}/></div>
        <div className="auth-v3-window-grid">
          <div className="auth-v3-window-aside"><i/><i/><i/><i/></div>
          <div className="auth-v3-window-body">
            {scene.nodes.map(([Icon,label])=><div className="auth-v3-mini-card" key={label}><span><Icon size={22}/></span><strong>{t(label)}</strong><i/></div>)}
            <div className="auth-v3-wave-chart"><svg viewBox="0 0 320 100" preserveAspectRatio="none"><path d="M0 80 C35 75 48 30 82 52 S130 89 166 44 S220 57 256 27 S300 24 320 8" fill="none" stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg><i/><i/><i/></div>
          </div>
        </div>
      </div>}
    </div>
    <div className="auth-v3-secure"><ShieldCheck size={21}/><span>{t("Secure access to your business")}</span></div>
  </aside>;
}

export default function AuthShell({ variant, eyebrow, title, description, children }) {
  const { t } = useLanguage();
  const redesigned = variant === "login" || variant === "signup";
  return <main className={`auth-v2 min-h-[100dvh] bg-slate-50 text-slate-900${redesigned ? " auth-v3" : ""}`} data-auth-page={variant}>
    <header className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-7 lg:px-9">
      <Link to="/" className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-indigo-500" aria-label={BRAND_LABEL}>
        <BrandLogo decorative/>
      </Link>
      <div className="flex items-center gap-2"><Link to="/" className="auth-v2-home hidden items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 sm:flex"><ArrowLeft size={15}/>{t("Home")}</Link><LanguageToggle compact className="w-[116px]"/><ThemeToggle compact/></div>
    </header>
    <div className="mx-auto grid w-full max-w-[1440px] items-start gap-8 px-4 pb-5 sm:px-7 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)] lg:px-9 lg:pb-10 xl:gap-12">
      {redesigned ? <AuthShowcase variant={variant} t={t}/> : <AuthVisual variant={variant} t={t}/>}
      <section className="auth-v2-panel mx-auto w-full min-w-0 max-w-[510px] self-center px-1 pb-7 pt-5 sm:px-5 lg:px-7 lg:pt-9" data-auth-variant={variant}>
        <div className="mb-6 lg:mb-7">
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.17em] text-indigo-600"><span className="size-2 rounded-full bg-cyan-500"/>{eyebrow}</p>
          <h1 className="mt-3 text-[clamp(1.75rem,4vw,2.65rem)] font-extrabold leading-tight tracking-[-0.045em] text-slate-950">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        </div>
        {children}
        <footer className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-slate-200 pt-4 text-[11px] font-medium text-slate-500">
          <span>© {new Date().getFullYear()} JalVyapar</span>
          <Link to="/privacy-policy" className="hover:underline">{t("Privacy Policy")}</Link>
          <Link to="/terms" className="hover:underline">{t("Terms of Service")}</Link>
        </footer>
      </section>
    </div>
  </main>;
}

import SubpageIllustration from "../../components/SubpageIllustration";
import { WorkflowShowcase, FAQArt, CTAArt } from "../../components/LandingIllustrations";
import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";

import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Users,
  Truck,
  Package,
  Wallet,
  FileText,
  BarChart3,
  UserRoundCog,
  MessageCircle,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Zap,
  Clock3,
  LayoutDashboard,
  Droplets,
  ClipboardList,
  TrendingUp,
  CircleCheck,
} from "lucide-react";

import LandingNavbar from "../../../../components/landing/LandingNavbar";
import LandingFooter from "../../../../components/landing/LandingFooter";

const features = [
  {
    number: "01",
    category: "Customer Operations",
    title: "Customer Management",
    description:
      "Keep customer information organised in one place. Maintain contact details, delivery addresses, customer status and business records without managing multiple registers.",
    icon: Users,
    points: [
      "Organised customer profiles",
      "Customer contact information",
      "Delivery address management",
      "CSV or JSON customer import",
    ],
    link: "/solutions/customer-management",
    linkLabel: "Explore customer management",
  },
  {
    number: "02",
    category: "Daily Operations",
    title: "Delivery Management",
    description:
      "Manage daily water jar deliveries with organised delivery records. Track customer-wise quantities and maintain a clear view of your delivery operations.",
    icon: Truck,
    points: [
      "Daily delivery entries",
      "Customer-wise delivery history",
      "Delivery quantity tracking",
      "Monthly customer delivery card",
      "Monthly CSV or Excel import",
      "Organised delivery records",
    ],
    link: "/solutions/delivery-management",
    linkLabel: "Explore delivery management",
  },
  {
    number: "03",
    category: "Inventory Operations",
    title: "Jar & Inventory Management",
    description:
      "Keep track of your jar inventory and related movements. Maintain better visibility into available stock and day-to-day jar operations.",
    icon: Package,
    points: [
      "Jar stock tracking",
      "Inventory movement records",
      "Jar transaction management",
      "Product catalog and stock records",
      "Better stock visibility",
    ],
    link: "/solutions/water-jar-suppliers",
    linkLabel: "Explore jar business solutions",
  },
  {
    number: "04",
    category: "Financial Operations",
    title: "Payments & Outstanding Balances",
    description:
      "Maintain payment records and monitor customer outstanding balances. Get a clearer picture of collected payments and pending amounts.",
    icon: Wallet,
    points: [
      "Payment entry management",
      "Customer payment history",
      "Outstanding balance tracking",
      "Transaction records",
    ],
    link: "/solutions/billing-invoices",
    linkLabel: "Explore billing solutions",
  },
  {
    number: "05",
    category: "Business Documentation",
    title: "Billing & Invoices",
    description:
      "Organise business billing and invoice records. Keep transaction information accessible and make everyday billing operations easier to manage.",
    icon: FileText,
    points: [
      "Invoice management",
      "Customer billing records",
      "Available invoice print layouts",
      "Better billing visibility",
    ],
    link: "/solutions/billing-invoices",
    linkLabel: "Explore billing & invoices",
  },
  {
    number: "06",
    category: "Business Intelligence",
    title: "Reports & Business Insights",
    description:
      "Understand your business activity through organised reports and summaries. Use business records to get a clearer view of operational performance.",
    icon: BarChart3,
    points: [
      "Business performance overview",
      "Delivery summaries",
      "Payment and collection records",
      "Expense tracking and summaries",
      "Excel and PDF export for supported reports",
    ],
    link: "/dashboard-preview",
    linkLabel: "Explore dashboard preview",
  },
  {
    number: "07",
    category: "Team Operations",
    title: "Employee Management",
    description:
      "Organise employee profiles and review attendance, salary and wallet records within employee details.",
    icon: UserRoundCog,
    points: [
      "Employee information",
      "Attendance records",
      "Salary and wallet entries",
      "Centralised employee details",
    ],
    link: "/solutions/water-distribution",
    linkLabel: "Explore distribution solutions",
  },
  {
    number: "08",
    category: "Customer Relations",
    title: "Customer Communication",
    description:
      "Maintain contact records and prepare customer follow-ups. The WhatsApp composer opens an external message draft for manual sending; automatic delivery is not promised.",
    icon: MessageCircle,
    points: [
      "Customer contact records",
      "Editable WhatsApp message templates",
      "Open a message draft for manual sending",
      "Organised customer history",
    ],
    link: "/solutions/customer-management",
    linkLabel: "Explore customer solutions",
  },
];

const highlights = [
  {
    icon: LayoutDashboard,
    title: "One connected workspace",
    description:
      "Manage important business activities from one organised platform.",
  },
  {
    icon: Clock3,
    title: "Less manual work",
    description:
      "Reduce dependence on scattered registers and disconnected records.",
  },
  {
    icon: ShieldCheck,
    title: "Organised business records",
    description:
      "Keep important customer and operational information structured.",
  },
  {
    icon: Smartphone,
    title: "Access across devices",
    description:
      "Use a responsive interface designed for desktop and mobile screens.",
  },
];

const workflow = [
  {
    number: "01",
    title: "Set up your business",
    description:
      "Submit your business registration for review. Once approved, organise your business information.",
    icon: Droplets,
  },
  {
    number: "02",
    title: "Manage daily operations",
    description:
      "Add customers, record deliveries and manage jar inventory.",
    icon: ClipboardList,
  },
  {
    number: "03",
    title: "Track your business",
    description:
      "Maintain payment, billing, expense and business records.",
    icon: TrendingUp,
  },
];

const faqs = [
  {
    question: "What is JalVyapar?",
    answer:
      "JalVyapar is a water delivery and jar business management platform designed to help water jar suppliers, RO water businesses and distributors organise their daily business operations.",
  },
  {
    question: "Which business activities can I manage?",
    answer:
      "You can manage customer records, assigned products, daily and bulk deliveries, monthly cards, jar inventory, event booking records, payments, invoices, expenses, employee information and supported reports. Availability depends on your account and plan.",
  },
  {
    question: "Can I manage customer delivery records?",
    answer:
      "Yes. JalVyapar helps you maintain customer-wise delivery records and track delivery quantities and history.",
  },
  {
    question: "Is JalVyapar suitable for small water jar businesses?",
    answer:
      "Yes. The platform is designed for water jar suppliers, RO water businesses and water distributors looking to organise their business operations.",
  },
  {
    question: "Which modules are not yet complete in the web workspace?",
    answer:
      "The separate route management, load/unload, employee payments, employee leaves and bulk reports pages are not yet complete. Employee detail screens offer their own supported records. Business account access and plan eligibility apply.",
  },
  {
    question: "Can I access JalVyapar from mobile?",
    answer:
      "The landing experience is designed to be responsive across mobile, tablet and desktop screens. Application access depends on your account and supported platform features.",
  },
];

function SectionLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#DCEBEF] bg-white px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#087E80] shadow-sm">
      <span className="size-1.5 rounded-full bg-[#13B8BA]" />
      {children}
    </span>
  );
}

function FeatureCard({ feature }) {
  const Icon = feature.icon;

  return (
    <article className="ap-feature-card group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#E5EBEF] bg-white p-5 shadow-[0_4px_18px_rgba(36,38,43,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#B9DAD0] hover:shadow-[0_16px_36px_rgba(36,38,43,0.08)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF5F0] text-[#087E80] transition-colors duration-300 group-hover:bg-[#087E80] group-hover:text-white">
          <Icon size={22} strokeWidth={1.8} />
        </span>

        <span className="text-sm font-extrabold tracking-wider text-[#DCE5E9]">
          {feature.number}
        </span>
      </div>

      <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-[#087E80]">
        {feature.category}
      </p>

      <h3 className="mt-2 text-lg font-extrabold leading-snug tracking-tight text-[#071B2D]">
        {feature.title}
      </h3>

      <p className="mt-3 text-xs leading-6 text-[#718596] sm:text-[13px]">
        {feature.description}
      </p>

      <SubpageIllustration kind={["customer","delivery","stock","payments","invoice","reports","staff","communication"][Number(feature.number)-1]}/>
      <ul className="mt-5 space-y-3 border-t border-[#EDF1F3] pt-5">
        {feature.points.map((point) => (
          <li
            key={point}
            className="flex items-start gap-2.5 text-xs leading-5 text-[#526575]"
          >
            <CheckCircle2
              size={15}
              className="mt-0.5 shrink-0 text-[#087E80]"
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>

      <Link
        to={feature.link}
        className="mt-auto flex items-center justify-between gap-3 border-t border-[#EDF1F3] pt-5 mt-6 text-xs font-bold text-[#087E80] transition-colors hover:text-[#065F61]"
      >
        <span>{feature.linkLabel}</span>
        <ArrowUpRight
          size={16}
          className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </Link>

      <div className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[#13B8BA] transition-transform duration-300 group-hover:scale-x-100" />
    </article>
  );
}

function WorkflowCard({ item }) {
  const Icon = item.icon;

  return (
    <div className="relative rounded-[20px] border border-[#E4EBEF] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between">
        <span className="flex size-11 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#087E80]">
          <Icon size={21} />
        </span>

        <span className="text-2xl font-black tracking-tight text-[#E3EAED]">
          {item.number}
        </span>
      </div>

      <h3 className="mt-5 text-base font-extrabold text-[#071B2D]">
        {item.title}
      </h3>

      <p className="mt-2 text-xs leading-6 text-[#718596]">
        {item.description}
      </p>
    </div>
  );
}

export default function FeaturesPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();


  return (
    <div className="al-home min-h-screen w-full ap-public jv-features-page">
      <LandingNavbar />

      <main className="relative min-w-0">
        {/* =====================================
            HERO SECTION
        ====================================== */}
        <section className="ap-product-hero relative isolate overflow-hidden bg-[#071B2D] px-5 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-14 lg:px-14 lg:pb-24">
          <div className="pointer-events-none absolute -right-32 -top-40 size-[450px] rounded-full bg-[#087E80]/20 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-48 -left-32 size-[400px] rounded-full bg-[#13B8BA]/10 blur-[100px]" />

          <div className="relative z-10 mx-auto max-w-[1240px]">
            <nav
              aria-label={amritStaticT("Breadcrumb")}
              className="mb-10 flex flex-wrap items-center gap-2 text-xs font-medium text-[#91A6B6]"
            >
              <Link to="/" className="transition hover:text-[#13B8BA]">{amritStaticT("Home")}</Link>
              <span>/</span>
              <span aria-current="page" className="text-white">{amritStaticT("Features")}</span>
            </nav>

            <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2">
                  <Zap size={13} className="text-[#13B8BA]" />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#A8C5D1]">{amritStaticT("Everything your business needs")}</span>
                </div>

                <h1 className="mt-6 max-w-3xl text-[38px] font-black leading-[1.1] tracking-[-0.045em] text-white sm:text-5xl lg:text-[58px]">{amritStaticT("Run your water business.")}<span className="block text-[#13B8BA]">{amritStaticT("All in one place.")}</span>
                </h1>

                <p className="mt-6 max-w-2xl text-sm leading-7 text-[#A7B8C5] sm:text-base sm:leading-8">{amritStaticT("From customer management and daily deliveries to jar inventory, payments and business reports — organise your water jar business with one connected platform.")}</p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    to="/signup"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#13B8BA] px-6 text-sm font-extrabold text-[#071B2D] shadow-[0_8px_24px_rgba(19,184,186,0.18)] transition hover:-translate-y-0.5 hover:bg-[#32CDCE]"
                  >{amritStaticT("Start Free Trial")}<ArrowRight size={17} />
                  </Link>

                  <Link
                    to="/pricing"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-6 text-sm font-bold text-white transition hover:border-[#13B8BA]/60 hover:bg-white/10"
                  >{amritStaticT("View Pricing")}<ArrowUpRight size={16} />
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[#A7B8C5]">
                  {[
                    "Customer records",
                    "Delivery tracking",
                    "Business management",
                  ].map((item) => (
                    <span key={item} className="flex items-center gap-2">
                      <CircleCheck size={14} className="text-[#13B8BA]" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* HERO PRODUCT PREVIEW */}
              <div className="relative mx-auto w-full max-w-[490px]">
                <div className="absolute -inset-5 rounded-[32px] bg-[#13B8BA]/10 blur-2xl" />

                <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#102A3E] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.3)] sm:p-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-[#13B8BA]/15 text-[#13B8BA]">
                        <Droplets size={19} />
                      </span>

                      <div>
                        <p className="text-xs font-extrabold text-white">
                          JalVyapar
                        </p>
                        <p className="mt-0.5 text-[9px] text-[#8FA8B8]">{amritStaticT("Business Overview")}</p>
                      </div>
                    </div>

                    <span className="rounded-full border border-[#13B8BA]/20 bg-[#13B8BA]/10 px-3 py-1.5 text-[9px] font-bold text-[#55D1CF]">{amritStaticT("Dashboard")}</span>
                  </div>

                  <div className="mt-5">
                    <p className="text-[10px] font-medium text-[#91A6B6]">{amritStaticT("Your business at a glance")}</p>
                    <h3 className="mt-1 text-xl font-black text-white">{amritStaticT("Business Overview")}</h3>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      {
                        label: "Customers",
                        value: "Customer records",
                        icon: Users,
                      },
                      {
                        label: "Deliveries",
                        value: "Daily tracking",
                        icon: Truck,
                      },
                      {
                        label: "Inventory",
                        value: "Jar management",
                        icon: Package,
                      },
                      {
                        label: "Payments",
                        value: "Payment records",
                        icon: Wallet,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="rounded-2xl border border-white/[0.07] bg-white/[0.045] p-3.5"
                        >
                          <span className="flex size-8 items-center justify-center rounded-lg bg-[#13B8BA]/10 text-[#13B8BA]">
                            <Icon size={16} />
                          </span>

                          <p className="mt-3 text-xs font-bold text-white">
                            {amritStaticT(item.label)}
                          </p>

                          <p className="mt-1 text-[9px] text-[#8FA8B8]">
                            {item.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.045] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold text-white">{amritStaticT("Connected business operations")}</p>
                      <BarChart3 size={16} className="text-[#13B8BA]" />
                    </div>

                    <div className="mt-4 space-y-3">
                      {[
                        "Customer management",
                        "Delivery management",
                        "Payments & billing",
                      ].map((item, index) => (
                        <div
                          key={item}
                          className="flex items-center gap-3"
                        >
                          <span className="flex size-6 items-center justify-center rounded-lg bg-[#13B8BA]/10 text-[9px] font-bold text-[#13B8BA]">
                            0{index + 1}
                          </span>

                          <span className="text-[10px] font-medium text-[#A7B8C5]">
                            {item}
                          </span>

                          <CheckCircle2
                            size={13}
                            className="ml-auto text-[#13B8BA]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="mt-4 text-center text-[9px] text-[#718B9D]">{amritStaticT("Illustrative product preview")}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================
            BENEFITS STRIP
        ====================================== */}
        <section className="ap-content border-b border-[#E8EEF0] bg-white px-5 py-8 sm:px-8 lg:px-14">
          <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {highlights.map((item,index) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#087E80]">
                    <Icon size={19} />
                  </span>

                  <div>
                    <h3 className="text-xs font-extrabold text-[#173451]">
                      {amritStaticT(item.title)}
                    </h3>
                    <p className="mt-1 text-[11px] leading-5 text-[#718596]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =====================================
            FEATURES GRID
        ====================================== */}
        <section className="ap-content bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14 lg:py-20">
          <div className="mx-auto max-w-[1240px]">
            <div className="mb-9 flex flex-col justify-between gap-5 sm:mb-11 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <SectionLabel>{amritStaticT("Explore the platform")}</SectionLabel>

                <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Everything you need to")}<span className="block text-[#087E80]">{amritStaticT("manage your business.")}</span>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-7 text-[#718596]">{amritStaticT("Discover the tools that help you organise your customers, deliveries, inventory and financial records.")}</p>
              </div>

              <Link
                to="/signup"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#087E80] px-5 text-xs font-bold text-white transition hover:bg-[#06696B]"
              >{amritStaticT("Get Started")}<ArrowRight size={15} />
              </Link>
            </div>

            <div className="ap-feature-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <FeatureCard key={feature.number} feature={feature} />
              ))}
            </div>
          </div>
        </section>

        {/* =====================================
            WORKFLOW SECTION
        ====================================== */}
        <section className="ap-content bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14 lg:py-20">
          <div className="mx-auto max-w-[1240px]">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <SectionLabel>{amritStaticT("Simple business workflow")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Get your business organised")}<span className="block text-[#087E80]">{amritStaticT("in three simple steps.")}</span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#718596]">{amritStaticT("Bring your everyday business activities into one organised workflow with JalVyapar. Some workflows depend on your plan and account access.")}</p>
            </div>

            <WorkflowShowcase steps={workflow.map(item=>[item.number,item.icon,item.title,item.description])} t={amritStaticT}/>
          </div>
        </section>

        {/* =====================================
            WHO IS IT FOR
        ====================================== */}
        <section className="ap-content bg-[#F5F9FC] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionLabel>{amritStaticT("Built for water businesses")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Designed around your")}<span className="block text-[#087E80]">{amritStaticT("everyday operations.")}</span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#718596]">{amritStaticT("Whether you supply water jars locally or manage a distribution business, JalVyapar helps you keep important business activities organised.")}</p>

              <Link
                to="/solutions/water-jar-suppliers"
                className="mt-7 inline-flex items-center gap-2 text-sm font-extrabold text-[#087E80] transition hover:text-[#065F61]"
              >{amritStaticT("Explore business solutions")}<ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                {
                  title: "Water Jar Suppliers",
                  description:
                    "Manage customers, jar inventory and daily deliveries.",
                  icon: Droplets,
                },
                {
                  title: "RO Water Businesses",
                  description:
                    "Organise customer records and recurring operations.",
                  icon: ShieldCheck,
                },
                {
                  title: "Water Distributors",
                  description:
                    "Maintain delivery, team and business records.",
                  icon: Truck,
                },
                {
                  title: "Delivery Businesses",
                  description:
                    "Keep customer and transaction information organised.",
                  icon: ClipboardList,
                },
              ].map((item,index) => {
                const Icon = item.icon;
                return (<div key={item.title}
                    className="rounded-2xl border border-[#E3EBEF] bg-white p-5 shadow-sm"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-[#EAF5F0] text-[#087E80]">
                      <Icon size={19} />
                    </span>

                    <h3 className="mt-4 text-sm font-extrabold text-[#173451]">
                      {amritStaticT(item.title)}
                    </h3>
                    <SubpageIllustration compact kind={["water","security","distribution","communication"][index]}/>
                    <p className="mt-2 text-xs leading-6 text-[#718596]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================
            FAQ SECTION
        ====================================== */}
        <section className="ap-content bg-white px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="mx-auto max-w-[900px]">
            <div className="mb-8 text-center">
              <SectionLabel>{amritStaticT("Frequently asked questions")}</SectionLabel>

              <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] text-[#071B2D] sm:text-4xl">{amritStaticT("Questions about our features")}</h2>

              <p className="mt-3 text-sm leading-7 text-[#718596]">{amritStaticT("Find answers about the JalVyapar platform and its business management capabilities.")}</p>
            </div>

            <div className="ap-faq-art-wrap"><FAQArt/></div>
            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <details
                  key={faq.question}
                  className="group rounded-2xl border border-[#E5EBEF] bg-[#FCFCFA] p-5 transition-colors open:border-[#B9DAD0] open:bg-[#F7FBF9] sm:p-6"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-extrabold text-[#173451] marker:hidden">
                    <span className="flex items-start gap-3">
                      <span className="text-xs font-extrabold text-[#087E80]">
                        0{index + 1}
                      </span>
                      {faq.question}
                    </span>

                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EAF5F0] text-[#087E80] transition-transform group-open:rotate-45">
                      <span className="text-lg leading-none">+</span>
                    </span>
                  </summary>

                  <p className="mt-4 pl-7 text-xs leading-7 text-[#718596] sm:text-sm">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================
            FINAL CTA
        ====================================== */}
        <section className="ap-cta-block bg-[#071B2D] px-5 py-14 sm:px-8 sm:py-16 lg:px-14">
          <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[26px] border border-white/10 bg-gradient-to-br from-[#102F42] to-[#0B2436] px-6 py-10 text-center sm:px-10 sm:py-14">
            <div className="pointer-events-none absolute -right-20 -top-32 size-72 rounded-full bg-[#13B8BA]/15 blur-[80px]" />

            <div className="relative z-10 mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#13B8BA]/20 bg-[#13B8BA]/10 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#58D4D1]">
                <Droplets size={13} />{amritStaticT("Take control of your business")}</span>

              <h2 className="mt-5 text-3xl font-black leading-tight tracking-[-0.04em] text-white sm:text-4xl">{amritStaticT("Ready to organise your")}<span className="block text-[#13B8BA]">{amritStaticT("water business?")}</span>
              </h2>

              <p className="mt-4 text-sm leading-7 text-[#A7B8C5]">{amritStaticT("Bring your customers, deliveries, inventory and business records together with JalVyapar.")}</p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  to="/signup"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#13B8BA] px-6 text-sm font-extrabold text-[#071B2D] transition hover:bg-[#32CDCE]"
                >{amritStaticT("Start Free Trial")}<ArrowRight size={17} />
                </Link>

                <a
                  href="mailto:care.amritjal@gmail.com"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-6 text-sm font-bold text-white transition hover:bg-white/10"
                >{amritStaticT("Contact Us")}<ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";

import { useEffect, useState } from "react";
import {
  Users,
  Truck,
  Package,
  Wallet,
  Receipt,
  ChartNoAxesCombined,
  UserRoundCog,
  MessageCircle,
  ArrowUpRight,
  Check,
  Clock3,
  FileText,
  CalendarDays,
  ClipboardList,
  Boxes,
  Sparkles,
  X,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    number: "01",
    title: "Daily Delivery Tracking",
    description:
      "Record daily deliveries, track quantities and maintain customer-wise delivery history.",
    icon: Truck,
    type: "delivery",
    span: "lg:col-span-7",
  },
  {
    number: "02",
    title: "Invoices & Billing",
    description:
      "Create customer invoices and keep billing records organised.",
    icon: Receipt,
    type: "billing",
    span: "lg:col-span-5",
  },
  {
    number: "03",
    title: "Customer Management",
    description:
      "Keep customer profiles, contact details and account information together.",
    icon: Users,
    type: "customers",
    span: "lg:col-span-5",
  },
  {
    number: "04",
    title: "Jar Management",
    description:
      "Monitor jar operations and maintain visibility into your inventory.",
    icon: Package,
    type: "inventory",
    span: "lg:col-span-4",
  },
  {
    number: "05",
    title: "Payments & Ledger",
    description:
      "Track customer payments, outstanding balances and ledger transactions.",
    icon: Wallet,
    type: "payments",
    span: "lg:col-span-4",
  },
  {
    number: "06",
    title: "Reports & Analytics",
    description:
      "Review business activity and understand operations through reports.",
    icon: ChartNoAxesCombined,
    type: "reports",
    span: "lg:col-span-4",
  },
  {
    number: "07",
    title: "Employee Management",
    description:
      "Manage employee information and keep team operations organised.",
    icon: UserRoundCog,
    type: "employees",
    span: "lg:col-span-6",
  },
  {
    number: "08",
    title: "Customer Communication",
    description:
      "Access communication tools for customer updates and follow-ups.",
    icon: MessageCircle,
    type: "communication",
    span: "lg:col-span-6",
  },
];

const additionalCapabilities = [
  "Customer records",
  "Daily delivery records",
  "Jar inventory visibility",
  "Payment transactions",
  "Customer invoices",
  "Business reports",
  "Employee information",
  "Customer follow-ups",
];

/* -----------------------------------------
   SHARED COMPONENTS
----------------------------------------- */

function FeatureIcon({ icon: Icon }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#D5EEEE] bg-[#EAF8F7] text-[#087E80]">
      <Icon size={21} strokeWidth={1.9} />
    </span>
  );
}

function PreviewPanel({ children }) {
  return (
    <div className="mt-5 rounded-xl border border-[#E4EDF1] bg-[#F6FAFC] p-3.5 sm:p-4">
      {children}
    </div>
  );
}

function PreviewHeading({ icon: Icon, title, subtitle }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#087E80] shadow-sm">
            <Icon size={16} />
          </span>
        )}

        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#183449]">
            {title}
          </p>
          {subtitle && (
            <p className="mt-0.5 text-[9px] text-[#8395A3]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <span className="shrink-0 rounded-full border border-[#D8EDEC] bg-white px-2.5 py-1 text-[9px] font-bold text-[#087E80]">{amritStaticT("Preview")}</span>
    </div>
  );
}

/* -----------------------------------------
   01. DELIVERY PREVIEW
----------------------------------------- */

function DeliveryPreview() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const items = [
    { label: "Delivery records", icon: ClipboardList },
    { label: "Customer history", icon: Users },
    { label: "Pending deliveries", icon: Clock3 },
  ];

  return (
    <PreviewPanel>
      <PreviewHeading
        icon={Truck}
        title="Daily delivery overview"
        subtitle="Organise your daily delivery operations"
      />

      <div className="mt-4 grid grid-cols-3 gap-2">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-lg border border-[#E7EEF1] bg-white p-2.5"
            >
              <Icon size={16} className="text-[#087E80]" />
              <p className="mt-2 text-[9px] font-semibold leading-4 text-[#526878]">
                {item.label}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E7EEF1] bg-white p-2.5">
        <CalendarDays size={15} className="shrink-0 text-[#087E80]" />
        <span className="text-[10px] font-medium text-[#647989]">{amritStaticT("Customer-wise delivery records")}</span>
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   02. BILLING PREVIEW
----------------------------------------- */

function BillingPreview() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <PreviewPanel>
      <PreviewHeading
        icon={FileText}
        title="Invoice management"
        subtitle="Organised billing records"
      />

      <div className="mt-4 space-y-3 rounded-lg border border-[#E7EEF1] bg-white p-3">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[#8395A3]">{amritStaticT("Customer")}</span>
          <span className="font-semibold text-[#344E60]">{amritStaticT("Customer account")}</span>
        </div>

        <div className="flex items-center justify-between text-[10px]">
          <span className="text-[#8395A3]">{amritStaticT("Billing period")}</span>
          <span className="font-semibold text-[#344E60]">{amritStaticT("Monthly")}</span>
        </div>

        <div className="flex items-center justify-between border-t border-dashed border-[#DFE8EC] pt-3">
          <span className="text-[10px] font-bold text-[#526878]">{amritStaticT("Invoice total")}</span>
          <span className="text-sm font-extrabold text-[#087E80]">
            ₹ —
          </span>
        </div>
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   03. CUSTOMER PREVIEW
----------------------------------------- */

function CustomerPreview() {
  const items = [
    {
      icon: Users,
      title: "Customer profile",
      subtitle: "Contact and account details",
    },
    {
      icon: Truck,
      title: "Delivery history",
      subtitle: "Customer-wise records",
    },
  ];

  return (
    <PreviewPanel>
      <div className="space-y-2">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="flex items-center gap-3 rounded-lg border border-[#E7EEF1] bg-white p-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF8F7] text-[#087E80]">
                <Icon size={17} />
              </span>

              <div className="min-w-0">
                <p className="text-[10px] font-bold text-[#344E60]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[9px] text-[#8395A3]">
                  {item.subtitle}
                </p>
              </div>

              <ArrowUpRight
                size={14}
                className="ml-auto shrink-0 text-[#91A2AE]"
              />
            </div>
          );
        })}
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   04. INVENTORY PREVIEW
----------------------------------------- */

function InventoryPreview() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const items = [
    "Stock records",
    "Jar tracking",
    "Inventory view",
  ];

  return (
    <PreviewPanel>
      <PreviewHeading
        icon={Package}
        title="Jar inventory"
        subtitle="Inventory management overview"
      />

      <div className="mt-4 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF8F7] text-[#087E80]">
          <Boxes size={21} />
        </span>

        <div>
          <p className="text-[11px] font-bold text-[#344E60]">{amritStaticT("Jar operations")}</p>
          <p className="mt-1 text-[9px] leading-4 text-[#8395A3]">{amritStaticT("Monitor inventory records and stock movement")}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {items.map((label) => (
          <div
            key={label}
            className="rounded-lg border border-[#E7EEF1] bg-white px-2 py-3 text-center"
          >
            <Check size={14} className="mx-auto text-[#087E80]" />
            <p className="mt-1.5 text-[9px] font-semibold leading-4 text-[#647989]">
              {label}
            </p>
          </div>
        ))}
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   05. PAYMENTS PREVIEW
----------------------------------------- */

function PaymentsPreview() {
  return (
    <PreviewPanel>
      <PreviewHeading
        icon={Wallet}
        title="Payment records"
        subtitle="Organised transaction tracking"
      />

      <div className="mt-4 space-y-2">
        {["Cash", "UPI", "Bank transfer"].map((method) => (
          <div
            key={method}
            className="flex items-center gap-3 rounded-lg border border-[#E7EEF1] bg-white px-3 py-2"
          >
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#EAF8F7] text-[#087E80]">
              <Wallet size={14} />
            </span>

            <span className="text-[10px] font-semibold text-[#526878]">
              {method}
            </span>

            <Check
              size={14}
              className="ml-auto text-[#087E80]"
            />
          </div>
        ))}
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   06. REPORTS PREVIEW
----------------------------------------- */

function ReportsPreview() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const heights = [35, 55, 42, 72, 58, 88, 68, 95, 74, 82, 60, 90];

  return (
    <PreviewPanel>
      <PreviewHeading
        icon={ChartNoAxesCombined}
        title="Reports & Analytics"
        subtitle="Review your business activity"
      />

      <div className="mt-4 rounded-lg border border-[#E7EEF1] bg-white p-3">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold text-[#526878]">{amritStaticT("Business insights")}</p>
          <ChartNoAxesCombined
            size={17}
            className="text-[#087E80]"
          />
        </div>

        <div className="mt-4 flex h-14 items-end gap-1.5">
          {heights.map((height, index) => (
            <span
              key={index}
              className="flex-1 rounded-t-sm bg-[#77C9C3]"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>

        <p className="mt-2 text-[9px] text-[#8395A3]">{amritStaticT("Illustrative report visual")}</p>
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   07. EMPLOYEE PREVIEW
----------------------------------------- */

function EmployeePreview() {
  const items = [
    "Employee records",
    "Team information",
    "Work organisation",
  ];

  return (
    <PreviewPanel>
      <PreviewHeading
        icon={UserRoundCog}
        title="Team management"
        subtitle="Organise employee information"
      />

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {items.map((label) => (
          <div
            key={label}
            className="flex items-center gap-2 rounded-lg border border-[#E7EEF1] bg-white p-3"
          >
            <Check size={14} className="shrink-0 text-[#087E80]" />
            <span className="text-[9px] font-semibold leading-4 text-[#526878]">
              {label}
            </span>
          </div>
        ))}
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   08. COMMUNICATION PREVIEW
----------------------------------------- */

function CommunicationPreview() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <PreviewPanel>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF8F7] text-[#087E80]">
          <MessageCircle size={19} />
        </span>

        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#344E60]">{amritStaticT("Customer communication")}</p>
          <p className="mt-1 text-[9px] leading-4 text-[#8395A3]">{amritStaticT("Tools for customer updates and follow-ups.")}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["Customer updates", "Follow-ups", "Communication"].map(
          (label) => (
            <span
              key={label}
              className="rounded-lg border border-[#DCEBEF] bg-white px-3 py-2 text-[9px] font-semibold text-[#526878]"
            >
              {label}
            </span>
          )
        )}
      </div>
    </PreviewPanel>
  );
}

/* -----------------------------------------
   PREVIEW MAPPING
----------------------------------------- */

const previews = {
  delivery: DeliveryPreview,
  billing: BillingPreview,
  customers: CustomerPreview,
  inventory: InventoryPreview,
  payments: PaymentsPreview,
  reports: ReportsPreview,
  employees: EmployeePreview,
  communication: CommunicationPreview,
};

/* -----------------------------------------
   FEATURE CARD
----------------------------------------- */

const featureDetails = {
  delivery: [
    "Maintain daily delivery entries for each customer.",
    "Review delivery quantities and customer-wise history.",
    "Keep pending and completed delivery information organised.",
  ],
  billing: [
    "Prepare and maintain customer-wise invoices.",
    "Keep monthly billing records in one place.",
    "Make it easier to review billed amounts and invoice history.",
  ],
  customers: [
    "Keep customer contact and account information together.",
    "Review each customer's delivery history.",
    "Access customer records without searching through separate registers.",
  ],
  inventory: [
    "Maintain visibility into jar stock and inventory records.",
    "Track jar-related operations and stock movement.",
    "Keep inventory information organised for daily business use.",
  ],
  payments: [
    "Record customer payments and transaction details.",
    "Review outstanding balances and ledger entries.",
    "Keep cash, UPI and bank transfer records organised.",
  ],
  reports: [
    "Review key business activity in one place.",
    "Understand delivery, billing and payment trends.",
    "Use organised reports to support day-to-day decisions.",
  ],
  employees: [
    "Maintain employee and team information.",
    "Keep work-related details organised.",
    "Access employee records from one workspace.",
  ],
  communication: [
    "Keep customer updates and follow-up activity organised.",
    "Make customer communication easier to manage.",
    "Keep follow-up information accessible alongside customer records.",
  ],
};

function FeatureBentoCard({ feature, onSelect }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const Icon = feature.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(feature)}
      aria-label={`View details about ${feature.title}`}
      className="
        group relative flex min-h-[142px] w-full min-w-0 flex-col
        overflow-hidden rounded-2xl border border-[#E2EBF0]
        bg-white p-4 text-left
        shadow-[0_3px_16px_rgba(7,27,45,0.035)]
        transition-all duration-300
        hover:-translate-y-1 hover:border-[#A9D8D5]
        hover:shadow-[0_12px_28px_rgba(7,27,45,0.08)]
        focus-visible:outline-none focus-visible:ring-4
        focus-visible:ring-[#087E80]/20
      "
    >
      <div className="flex w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <FeatureIcon icon={Icon} />
          <span className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#0C9295]">{amritStaticT("FEATURE") + " "}{feature.number}
          </span>
        </div>
        <span className="text-lg font-extrabold text-[#E8EFF2]">
          {feature.number}
        </span>
      </div>

      <h3 className="mt-4 text-[15px] font-extrabold leading-tight tracking-tight text-[#071B2D]">
        {feature.title}
      </h3>
      <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-[#718596]">
        {feature.description}
      </p>

      <span className="mt-auto flex items-center gap-1.5 pt-3 text-[10px] font-bold text-[#087E80]">{amritStaticT("Explore feature")}<ArrowUpRight
          size={13}
          className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </span>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[#13B8BA] transition-transform duration-300 group-hover:scale-x-100" />
    </button>
  );
}

function FeatureDetailsModal({ feature, onClose }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const Icon = feature?.icon;
  const Preview = feature ? previews[feature.type] : null;

  useEffect(() => {
    if (!feature) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [feature, onClose]);

  if (!feature) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#071B2D]/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feature-modal-title"
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/70 bg-white p-5 shadow-[0_24px_80px_rgba(7,27,45,0.25)] sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={amritStaticT("Close feature details")}
          className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full border border-[#E3ECEF] bg-white text-[#526878] transition hover:bg-[#F1F7F8] hover:text-[#087E80] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/20"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-3 pr-10">
          <FeatureIcon icon={Icon} />
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#0C9295]">{amritStaticT("FEATURE") + " "}{feature.number} · AMRIT JAL
            </p>
            <h3
              id="feature-modal-title"
              className="mt-1 text-xl font-extrabold tracking-tight text-[#071B2D] sm:text-2xl"
            >
              {feature.title}
            </h3>
          </div>
        </div>

        <p className="mt-5 text-sm leading-7 text-[#647989]">
          {feature.description}
        </p>

        <div className="mt-5 rounded-2xl border border-[#E2EBF0] bg-[#F7FAFC] p-3 sm:p-4">
          <div className="mb-1 flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#EAF8F7] text-[#087E80]">
              <Sparkles size={15} />
            </span>
            <p className="text-xs font-extrabold text-[#183449]">{amritStaticT("Feature overview")}</p>
          </div>
          {Preview && <Preview />}
        </div>

        <div className="mt-5">
          <h4 className="text-sm font-extrabold text-[#071B2D]">{amritStaticT("What you can do")}</h4>
          <ul className="mt-3 space-y-3">
            {(featureDetails[feature.type] || []).map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-xs leading-5 text-[#526878]">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#0C9295]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-2 border-t border-[#E8EFF2] pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 rounded-xl border border-[#DCE7EC] px-4 text-xs font-bold text-[#526878] transition hover:bg-[#F5F9FC]"
          >{amritStaticT("Close")}</button>
          <a
            href="#contact"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#087E80] px-4 text-xs font-bold text-white transition hover:bg-[#06696B]"
          >{amritStaticT("Book a Free Demo")}<ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}

/* -----------------------------------------
   MAIN FEATURES SECTION
----------------------------------------- */

export default function FeaturesSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [selectedFeature, setSelectedFeature] = useState(null);

  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="relative scroll-mt-24 overflow-hidden bg-white px-4 py-11 sm:px-6 sm:py-14 lg:px-10 lg:py-16"
    >
      <div className="relative mx-auto max-w-[1340px]">
        <div className="mb-7 flex flex-col justify-between gap-4 sm:mb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DCEBEF] bg-[#F5FAFA] px-3 py-1.5">
              <Sparkles size={13} className="text-[#087E80]" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#087E80]">{amritStaticT("Everything your business needs")}</span>
            </div>

            <h2
              id="features-heading"
              className="text-balance text-[32px] font-extrabold leading-[1.12] tracking-[-0.045em] text-[#071B2D] sm:text-[42px] lg:text-[48px]"
            >{amritStaticT("One platform. Complete business")}{" "}
              <span className="text-[#0C9295]">{amritStaticT("control.")}</span>
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#718596]">{amritStaticT("Manage customers, deliveries, inventory, billing and everyday operations — all in one connected workspace.")}</p>
          </div>

          <a
            href="#contact"
            className="group inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#087E80] px-4 text-xs font-bold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#06696B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/20 lg:self-end"
          >{amritStaticT("Book a Free Demo")}<ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <FeatureBentoCard
              key={feature.number}
              feature={feature}
              onSelect={setSelectedFeature}
            />
          ))}
        </div>

        <div className="mt-7 rounded-2xl border border-[#E1EAF0] bg-[#F5F9FC] p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#EAF8F7] text-[#087E80]">
              <Check size={16} />
            </span>
            <div>
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#183449]">{amritStaticT("Also included in your workspace")}</h3>
              <p className="mt-0.5 text-[10px] text-[#8395A3]">{amritStaticT("More tools to keep your daily operations organised.")}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {additionalCapabilities.map((item) => (
              <div
                key={item}
                className="flex min-w-0 items-start gap-2 text-[11px] font-medium leading-5 text-[#647989] sm:text-xs"
              >
                <Check size={14} className="mt-0.5 shrink-0 text-[#0C9295]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <FeatureDetailsModal
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
      />
    </section>
  );
}

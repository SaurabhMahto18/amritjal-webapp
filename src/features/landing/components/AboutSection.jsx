import {
  Droplets,
  CircleCheck,
  Users,
  Truck,
  Package,
  Wallet,
  ArrowUpRight,
  Waves,
} from "lucide-react";

const benefits = [
  "Keep customer and delivery information organised",
  "Review payments and outstanding balances",
  "Manage jar operations and invoices",
  "Get a clearer view of day-to-day activity",
];

const workflows = [
  {
    icon: Users,
    title: "Customer Management",
    description: "Customer information in one place",
    tone: "cyan",
  },
  {
    icon: Truck,
    title: "Daily Deliveries",
    description: "Keep delivery records organised",
    tone: "blue",
  },
  {
    icon: Package,
    title: "Jar Operations",
    description: "Monitor your jar inventory",
    tone: "amber",
  },
  {
    icon: Wallet,
    title: "Payments & Billing",
    description: "Track invoices and collections",
    tone: "violet",
  },
];

const workflowTone = {
  cyan: "bg-[#103A40] text-[#087E80]",
  blue: "bg-[#142F49] text-[#80B9F5]",
  amber: "bg-[#40351F] text-[#E9C477]",
  violet: "bg-[#302849] text-[#BBA8F4]",
};

export default function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#F3F8F7] px-4 py-10 sm:px-6 sm:py-12 lg:px-10 lg:py-14"
    >
      {/* Subtle water-inspired background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-36 top-8 -z-10 size-80 rounded-full bg-[#0D9F9B]/[0.08] blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 bottom-0 -z-10 size-80 rounded-full bg-[#167F9A]/[0.06] blur-[110px]"
      />

      <div className="mx-auto grid w-full max-w-[1240px] items-center gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 xl:gap-16">
        {/* Product overview */}
        <div className="relative mx-auto w-full max-w-[560px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="size-[230px] rounded-full border border-[#35C8BE]/[0.13] sm:size-[310px]" />
            <div className="absolute size-[300px] rounded-full border border-[#35C8BE]/[0.08] sm:size-[410px]" />
          </div>

          <div className="relative overflow-hidden rounded-[22px] border border-[#DCE9E6] bg-white p-4 shadow-[0_18px_48px_rgba(16,54,49,0.09)] sm:rounded-[26px] sm:p-5">
            <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#087E80] via-[#35C8BE] to-[#75D9D2]" />

            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#087E80]">
                  One connected workspace
                </p>
                <h3 className="mt-1 text-xl font-black tracking-tight text-[#18332F] sm:text-[22px]">
                  Meet Amrit Jal
                </h3>
                <p className="mt-1 text-[11px] text-[#788B85] sm:text-xs">
                  Your business, organised in one place.
                </p>
              </div>

              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#18B7B0] to-[#087E80] text-white shadow-lg shadow-[#087E80]/20 sm:size-11">
                <Droplets size={23} strokeWidth={1.9} />
              </span>
            </div>

            <div className="relative z-10 mt-5 grid grid-cols-1 gap-2.5 min-[390px]:grid-cols-2">
              {workflows.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#E7EFEC] bg-[#F7FAF9] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-[#9BD8D1] hover:bg-white hover:shadow-[0_8px_20px_rgba(16,54,49,0.06)]"
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-[11px] ${workflowTone[item.tone]}`}
                    >
                      <Icon size={18} strokeWidth={1.9} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <h4 className="break-words text-[11px] font-extrabold text-[#203A35] sm:text-xs">
                        {item.title}
                      </h4>
                      <p className="mt-1 break-words text-[10px] leading-[1.5] text-[#788B85]">
                        {item.description}
                      </p>
                    </div>

                    <ArrowUpRight
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 text-[#A0B0AA] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#087E80]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 mt-3 overflow-hidden rounded-xl border border-[#D6EBE7] bg-gradient-to-br from-[#EFF9F7] to-[#F4F8FB] p-3.5 sm:p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-5 -top-10 size-28 rounded-full border border-[#35C8BE]/10"
              />
              <div className="relative flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#087E80] shadow-sm">
                  <Waves size={19} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#203A35]">
                    Everything connected.
                  </p>
                  <p className="mt-1 text-[10px] leading-5 text-[#71857E]">
                    One platform for everyday business operations.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 px-0.5">
              <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#8A9993]">
                Amrit Jal · Business Management
              </span>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[#087E80]">
                <Droplets size={12} />
                Manage with clarity
              </span>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-3 -left-2 flex size-10 items-center justify-center rounded-xl border border-[#E1ECE8] bg-white text-[#087E80] shadow-lg sm:-left-4"
          >
            <Droplets size={19} />
          </span>
        </div>

        {/* About and benefits */}
        <div className="w-full min-w-0 lg:py-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D5E9E4] bg-white px-3 py-1.5 shadow-sm">
            <span className="size-1.5 rounded-full bg-[#35C8BE]" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#087E80]">
              About Amrit Jal
            </span>
          </div>

          <h2
            id="about-heading"
            className="mt-4 max-w-[600px] text-balance text-[29px] font-black leading-[1.12] tracking-[-0.04em] text-[#18332F] sm:text-[38px] lg:text-[42px]"
          >
            Less scattered work.
            <span className="block text-[#087E80]">
              More business clarity.
            </span>
          </h2>

          <p className="mt-3 max-w-[590px] text-[12px] leading-6 text-[#71817B] sm:text-[14px] sm:leading-7">
            Running a water delivery business involves customers, delivery
            records, jars, collections and invoices. Amrit Jal brings these
            everyday workflows into one digital workspace.
          </p>

          <ul className="mt-5 grid gap-2 sm:mt-6 sm:grid-cols-2">
            {benefits.map((item) => (
              <li
                key={item}
                className="flex min-w-0 items-start gap-2.5 rounded-xl border border-[#E3ECE8] bg-white px-3 py-2.5 transition duration-300 hover:border-[#B7DCD4] hover:bg-[#FBFEFD] hover:shadow-[0_6px_18px_rgba(16,54,49,0.045)]"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#E8F5F2] text-[#087E80]">
                  <CircleCheck size={13} strokeWidth={2.4} />
                </span>
                <span className="min-w-0 text-[11px] font-semibold leading-[1.6] text-[#596B65] sm:text-xs">
                  {item}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5 rounded-xl border border-[#D6E9E4] bg-gradient-to-r from-[#EAF7F4] to-[#F2F7FA] p-4 sm:mt-6 sm:p-4">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.15em] text-[#087E80]">
              Built around your daily work
            </p>
            <p className="mt-1.5 text-[13px] font-bold leading-6 text-[#203A35] sm:text-sm">
              Aapke business ka har zaroori hisaab, ab ek hi digital workspace
              mein.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

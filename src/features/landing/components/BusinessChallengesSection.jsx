
import {
  ClipboardList,
  Wallet,
  Bell,
  Truck,
  ArrowRight,
  Check,
  Droplets,
  FileText,
  Sparkles,
} from "lucide-react";

const comparisons = [
  {
    icon: ClipboardList,
    title: "Delivery Tracking",
    before:
      "Delivery details scattered across registers and WhatsApp messages.",
    after:
      "Record daily deliveries with organised customer-wise delivery history.",
    accent: "teal",
  },
  {
    icon: Wallet,
    title: "Payments & Dues",
    before:
      "Manually checking payments, pending dues and customer balances.",
    after:
      "Track payments, outstanding balances and customer ledgers in one place.",
    accent: "blue",
  },
  {
    icon: Bell,
    title: "Customer Management",
    before:
      "Searching through records to find customer details and updates.",
    after:
      "Access customer information, delivery history and account details together.",
    accent: "violet",
  },
  {
    icon: Truck,
    title: "Daily Operations",
    before:
      "Managing delivery schedules, jar stock and business records separately.",
    after:
      "Keep deliveries, jar inventory and daily business activities connected.",
    accent: "cyan",
  },
];

const accentStyles = {
  teal: {
    icon: "bg-[#E8F7F5] text-[#087E80]",
    line: "bg-[#13B8BA]",
  },
  blue: {
    icon: "bg-[#EDF4FC] text-[#477EBA]",
    line: "bg-[#6B9DD2]",
  },
  violet: {
    icon: "bg-[#F2EEFB] text-[#8266B5]",
    line: "bg-[#9A83CB]",
  },
  cyan: {
    icon: "bg-[#E8F6FA] text-[#278BA5]",
    line: "bg-[#4AAFC5]",
  },
};

export default function BusinessChallengesSection() {
  return (
    <section
      id="business-challenges"
      aria-labelledby="business-challenges-heading"
      className="relative overflow-hidden bg-[#F5F9FC] px-4 py-14 sm:px-6 sm:py-16 lg:px-10 lg:py-[76px]"
    >
      {/* Subtle background decoration */}
      <div className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-[#13B8BA]/[0.07] blur-[100px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-[#477EBA]/[0.07] blur-[110px]" />

      <div className="relative mx-auto grid max-w-[1340px] items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16 xl:gap-20">

        {/* LEFT CONTENT */}
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#DCEBEF] bg-white px-3.5 py-2 shadow-sm">
            <Sparkles size={14} className="text-[#0C9295]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#087E80]">
              A smarter way to manage
            </span>
          </div>

          <h2
            id="business-challenges-heading"
            className="max-w-[570px] text-[34px] font-extrabold leading-[1.13] tracking-[-0.045em] text-[#071B2D] sm:text-[43px] lg:text-[46px] xl:text-[51px]"
          >
            Your water business deserves{" "}
            <span className="text-[#0C9295]">
              better management.
            </span>
          </h2>

          <p className="mt-5 max-w-[490px] text-[14px] leading-7 text-[#647789] sm:text-[15px]">
            Registers, spreadsheets and scattered messages make
            everyday work harder than it needs to be. Bring your
            customers, deliveries, inventory and payments together
            with Amrit Jal.
          </p>

          {/* Highlight */}
          <div className="mt-6 flex max-w-[470px] items-center gap-3 rounded-2xl border border-[#DCEBEF] bg-white p-4 shadow-[0_5px_20px_rgba(7,27,45,0.035)]">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F7F5]">
              <Droplets size={21} className="text-[#087E80]" />
            </div>

            <div>
              <p className="text-[13px] font-bold text-[#071B2D]">
                Everything in one workspace
              </p>
              <p className="mt-0.5 text-xs leading-5 text-[#718395]">
                Less manual work. More control over your business.
              </p>
            </div>
          </div>

          {/* CTA */}
          <a
            href="#features"
            className="group mt-7 inline-flex min-h-[48px] items-center gap-3 rounded-xl bg-[#087E80] px-5 text-[13px] font-bold text-white shadow-[0_8px_20px_rgba(8,126,128,0.17)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#06696B] hover:shadow-[0_12px_25px_rgba(8,126,128,0.22)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087E80]/20"
          >
            Explore the solution
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </a>
        </div>

        {/* RIGHT COMPARISON */}
        <div className="min-w-0">

          {/* Comparison heading */}
          <div className="mb-4 flex items-center justify-between gap-3 px-1">
            <div>
              <p className="text-[13px] font-bold text-[#071B2D]">
                The difference is clear
              </p>
              <p className="mt-1 text-[11px] text-[#8191A0]">
                From scattered work to organised operations
              </p>
            </div>

            <span className="hidden rounded-full border border-[#DCEBEF] bg-white px-3 py-1.5 text-[10px] font-bold text-[#087E80] sm:inline-flex">
              BEFORE / AFTER
            </span>
          </div>

          <div className="space-y-3">
            {comparisons.map((item, index) => {
              const Icon = item.icon;
              const styles = accentStyles[item.accent];

              return (
                <article
                  key={item.title}
                  className="group relative overflow-hidden rounded-2xl border border-[#E1EAF0] bg-white shadow-[0_4px_18px_rgba(7,27,45,0.035)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5DFE1] hover:shadow-[0_12px_28px_rgba(7,27,45,0.07)]"
                >
                  <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

                    {/* BEFORE */}
                    <div className="flex min-w-0 gap-3 p-4 sm:p-4 lg:p-5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F3F6] text-[#708090] transition-colors group-hover:bg-[#E8F7F5] group-hover:text-[#087E80]">
                        <Icon size={19} strokeWidth={1.8} />
                      </div>

                      <div className="min-w-0">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="text-[9px] font-extrabold uppercase tracking-[0.13em] text-[#9AA7B2]">
                            {String(index + 1).padStart(2, "0")} / Before
                          </span>
                        </div>

                        <h3 className="text-[13px] font-bold text-[#263B4D]">
                          {item.title}
                        </h3>

                        <p className="mt-1.5 text-[11px] leading-[1.7] text-[#81909E] sm:text-xs">
                          {item.before}
                        </p>
                      </div>
                    </div>

                    {/* AFTER */}
                    <div className="relative flex min-w-0 gap-3 border-t border-[#EAF0F3] bg-[#F5FAFA] p-4 sm:border-l sm:border-t-0 sm:p-4 lg:p-5">
                      <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}>
                        <Check size={19} strokeWidth={2.3} />
                      </div>

                      <div className="min-w-0">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span className="text-[9px] font-extrabold uppercase tracking-[0.13em] text-[#087E80]">
                            With Amrit Jal
                          </span>
                        </div>

                        <p className="text-[11px] font-semibold leading-[1.7] text-[#385B60] sm:text-xs">
                          {item.after}
                        </p>
                      </div>

                      <div className={`absolute bottom-0 left-0 h-[2px] w-0 transition-all duration-500 group-hover:w-full ${styles.line}`} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Bottom note */}
          <div className="mt-4 flex items-center gap-2 px-1">
            <FileText size={14} className="shrink-0 text-[#0C9295]" />
            <p className="text-[11px] font-medium text-[#8191A0]">
              One connected platform for your everyday water business.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

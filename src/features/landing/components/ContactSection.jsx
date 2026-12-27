import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";

import {
  Mail,
  Phone,
  MessageCircle,
  ArrowUpRight,
  Headphones,
} from "lucide-react";

const contacts = [
  {
    icon: Mail,
    title: "Email Support",
    value: "care.amritjal@gmail.com",
    description: "Product enquiries and assistance",
    href: "mailto:care.amritjal@gmail.com",
    available: true,
    color: "text-[#087E80] bg-[#E8F8F6]",
  },
  {
    icon: Phone,
    title: "Call Support",
    value: "Coming soon",
    description: "Direct business assistance",
    available: false,
    color: "text-amber-600 bg-amber-50",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp",
    value: "Coming soon",
    description: "Quick questions and support",
    available: false,
    color: "text-emerald-600 bg-emerald-50",
  },
];

export default function ContactSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative scroll-mt-24 overflow-hidden bg-[#F5F9FC] px-4 py-12 sm:px-6 sm:py-14 lg:px-10 lg:py-16"
    >
      <div className="mx-auto max-w-[1340px]">

        {/* COMPACT HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#087E80]">
              <Headphones size={15} />{amritStaticT("Contact & Support")}</div>

            <h2
              id="contact-heading"
              className="text-3xl font-black tracking-tight text-[#071B2D] sm:text-4xl"
            >{amritStaticT("We're here to")}{" "}
              <span className="text-[#087E80]">{amritStaticT("help you.")}</span>
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">{amritStaticT("Have a question or need assistance? Get in touch with the Amrit Jal support team.")}</p>
          </div>

          <a
            href="mailto:care.amritjal@gmail.com"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-[#071B2D] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#087E80]"
          >{amritStaticT("Contact Us")}<ArrowUpRight size={16} />
          </a>
        </div>

        {/* CONTACT CARDS */}
        <div className="grid gap-3 md:grid-cols-3">
          {contacts.map((item) => {
            const Icon = item.icon;

            const content = (
              <div className="flex items-center gap-3">
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                >
                  <Icon size={21} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#071B2D]">
                      {amritStaticT(item.title)}
                    </h3>

                    {!item.available && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-400">{amritStaticT("SOON")}</span>
                    )}
                  </div>

                  <p
                    className={`mt-1 break-all text-xs font-semibold ${
                      item.available
                        ? "text-[#087E80]"
                        : "text-slate-400"
                    }`}
                  >
                    {item.value}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-500">
                    {item.description}
                  </p>
                </div>

                {item.available && (
                  <ArrowUpRight
                    size={17}
                    className="shrink-0 text-[#087E80] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                )}
              </div>
            );

            const className =
              "group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:border-[#A9DAD5] hover:shadow-md";

            return item.href ? (
              <a
                key={item.title}
                href={item.href}
                aria-label={`${item.title}: ${item.value}`}
                className={className}
              >
                {content}
              </a>
            ) : (
              <div key={item.title} className={className}>
                {content}
              </div>
            );
          })}
        </div>

        {/* SMALL FOOTNOTE */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <p className="text-[11px] text-slate-400">{amritStaticT("Official support availability will be announced soon.")}</p>

          <span className="text-[10px] font-bold tracking-wider text-[#087E80]">{amritStaticT("AMRIT JAL · SUPPORT")}</span>
        </div>
      </div>
    </section>
  );
}

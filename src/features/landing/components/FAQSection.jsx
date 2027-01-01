import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useState } from "react";
import {
  Plus,
  Minus,
  MessageCircle,
  ArrowUpRight,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { faqs } from "../data/faqs";

const whatsappNumber = "917366973933";

export default function FAQSection() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [active, setActive] = useState(0);

  const whatsappMessage =
    "Hello JalVyapar, I have a question about your water business management app.";

  return (
    <section
      id="faqs"
      aria-labelledby="faq-heading"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[#061722] px-4 py-10 sm:px-6 sm:py-12 lg:min-h-[100vh] lg:px-8 lg:py-0"
    >
      {/* Ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 -z-10 size-[340px] rounded-full bg-[#0D9F9B]/[0.13] blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 -z-10 size-[340px] rounded-full bg-[#168D91]/[0.09] blur-[110px]"
      />

      <div className="mx-auto grid w-full max-w-[1080px] items-start gap-7 lg:sticky lg:top-0 lg:min-h-screen lg:grid-cols-[0.78fr_1.22fr] lg:content-center lg:gap-9 xl:gap-11">
        {/* Introduction */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#35C8BE]/20 bg-white/[0.06] px-3 py-1.5">
            <span className="size-1.5 rounded-full bg-[#35C8BE]" />
            <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#65D8D0]">{amritStaticT("Help & support")}</span>
          </div>

          <h2
            id="faq-heading"
            className="mt-4 text-balance text-[30px] font-black leading-[1.08] tracking-[-0.045em] text-[#F3FAF8] sm:text-[38px] lg:text-[42px]"
          >{amritStaticT("Questions?")}<span className="block text-[#35C8BE]">{amritStaticT("We have answers.")}</span>
          </h2>

          <p className="mt-3 max-w-sm text-[12px] leading-6 text-[#A6BBB5] sm:text-[13px]">{amritStaticT("Find quick answers about using JalVyapar to manage your water delivery business. If you need a hand, our team is just a message away.")}</p>

          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
              whatsappMessage
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={amritStaticT("Chat with the JalVyapar team on WhatsApp")}
            className="group mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#0D9F9B] px-4 py-2 text-[11px] font-extrabold text-white shadow-[0_8px_22px_rgba(13,159,155,0.20)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#0B8582] hover:shadow-[0_12px_26px_rgba(13,159,155,0.25)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#35C8BE]/25"
          >
            <MessageCircle size={15} />{amritStaticT("Chat with our team")}<ArrowUpRight
              size={13}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </a>

          <p className="mt-2.5 text-[10px] text-[#829B9A]">{amritStaticT("We're happy to help you get started.")}</p>

          <div className="mt-6 hidden max-w-sm items-center gap-3 border-t border-white/10 pt-4 sm:flex">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-[#65D8D0]">
              <HelpCircle size={16} />
            </span>
            <div>
              <p className="text-[10px] font-bold text-[#EAF4F1]">{amritStaticT("Prefer personal assistance?")}</p>
              <p className="mt-0.5 text-[10px] text-[#91AAA4]">{amritStaticT("Connect directly with our support team.")}</p>
            </div>
          </div>
        </div>

        {/* FAQ cards */}
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#7FA09A]">{amritStaticT("Frequently asked questions")}</p>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[9px] font-bold text-[#9DB5AF]">
              {String(faqs.length).padStart(2, "0")}{" " + amritStaticT("answers")}</span>
          </div>

          <div className="space-y-2.5 lg:max-h-[min(64vh,600px)] lg:overflow-y-auto lg:overscroll-contain lg:scroll-smooth lg:pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {faqs.map((faq, index) => {
              const expanded = active === index;
              const answerId = `faq-answer-${index}`;

              return (
                <article
                  key={faq.question}
                  className={[
                    "overflow-hidden rounded-[15px] border bg-[#F9FCFB] transition duration-300",
                    expanded
                      ? "border-[#75C9C0] shadow-[0_8px_22px_rgba(0,0,0,0.15)]"
                      : "border-[#DDE9E5] shadow-[0_3px_10px_rgba(0,0,0,0.07)] hover:border-[#A9D5CE] hover:shadow-[0_7px_17px_rgba(0,0,0,0.11)]",
                  ].join(" ")}
                >
                  <button
                    type="button"
                    onClick={() => setActive(expanded ? -1 : index)}
                    aria-expanded={expanded}
                    aria-controls={answerId}
                    className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#087E80] sm:gap-3.5 sm:px-4 sm:py-4"
                  >
                    <span
                      className={[
                        "flex size-7 shrink-0 items-center justify-center rounded-lg text-[9px] font-black tracking-wide transition-colors",
                        expanded
                          ? "bg-[#087E80] text-white"
                          : "bg-[#EAF4F1] text-[#087E80]",
                      ].join(" ")}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="min-w-0 flex-1 text-[12px] font-extrabold leading-5 tracking-tight text-[#20332F] sm:text-[13px] sm:leading-5">
                      {faq.question}
                    </span>

                    <span
                      className={[
                        "flex size-7 shrink-0 items-center justify-center rounded-full transition duration-300",
                        expanded
                          ? "rotate-180 bg-[#087E80] text-white"
                          : "bg-[#EDF4F1] text-[#54716A]",
                      ].join(" ")}
                    >
                      {expanded ? <Minus size={14} /> : <Plus size={14} />}
                    </span>
                  </button>

                  <div
                    id={answerId}
                    role="region"
                    aria-label={faq.question}
                    hidden={!expanded}
                  >
                    <div className="border-t border-[#E7EFEC] px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
                      <p className="max-w-2xl pl-10 text-[11px] leading-[1.75] text-[#63766F] sm:pl-10 sm:text-[12px] sm:leading-6">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Support note */}
          <div className="mt-3 flex items-start gap-3 rounded-[15px] border border-[#35C8BE]/15 bg-[#0D3038]/80 px-3.5 py-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#16464B] text-[#65D8D0]">
              <Sparkles size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-[#EAF4F1]">{amritStaticT("Didn't find your answer?")}</p>
              <p className="mt-1 text-[10px] leading-5 text-[#A1B9B3]">{amritStaticT("Contact our team for help with JalVyapar and your water delivery business.")}</p>
            </div>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                whatsappMessage
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={amritStaticT("Get help on WhatsApp")}
              className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0D9F9B] text-white transition hover:bg-[#0B8582] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65D8D0]"
            >
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

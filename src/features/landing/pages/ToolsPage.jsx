import { PageHeadingArt } from "../components/SubpageIllustration";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";

import LandingNavbar from "../../../components/landing/LandingNavbar";
import LandingFooter from "../../../components/landing/LandingFooter";

import ToolCard from "../components/ToolCard";
import { tools } from "../data/tools";

import "../styles/tools.css";

export default function ToolsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();


  return (
    <div className="al-home min-h-screen w-full ap-public jv-tool-directory">
      <LandingNavbar />

      <main className="relative min-w-0">
        {/* HERO */}
        <section
          aria-labelledby="tools-heading"
          className="ap-tools tools-hero relative overflow-hidden px-5 pb-9 pt-7 sm:px-8 sm:pb-11 sm:pt-9 lg:px-10"
        >
          <div className="relative z-10 mx-auto max-w-[1080px]">
            <nav
              aria-label={amritStaticT("Breadcrumb")}
              className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#64748B]"
            >
              <a href="/" className="transition hover:text-[#087E85]">{amritStaticT("Home")}</a>
              <span aria-hidden="true">›</span>
              <span aria-current="page" className="text-[#173451]">{amritStaticT("Tools")}</span>
            </nav>

            <div className="inline-flex items-center gap-2 rounded-full border border-[#DDE8E7] bg-white px-3 py-1.5">
              <span className="size-1.5 rounded-full bg-[#20C5C4]" />
              <span className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#263D55] sm:text-[10px]">{amritStaticT("Free tools · No signup")}</span>
            </div>

            <PageHeadingArt kind="tools"/>
            <h1
              id="tools-heading"
              className="mt-4 max-w-4xl text-balance text-[29px] font-bold leading-[1.16] tracking-tight text-[#173451] sm:text-[36px] lg:text-[40px]"
            >{amritStaticT("Free water tools for your")}<span className="block text-[#087E85]">{amritStaticT("home & business.")}</span>
            </h1>

            <p className="mt-3 max-w-2xl text-[13px] leading-[1.8] text-[#526171] sm:text-[14px] sm:leading-[1.75]">{amritStaticT("Simple calculators for water expenses, TDS readings, jar delivery profit and pH levels. Choose a tool to get started. Your calculations run directly in your browser.")}</p>
          </div>
        </section>

        {/* TOOLS GRID */}
        <section
          aria-labelledby="tools-list-heading"
          className="ap-tools bg-[#F7F9FA] px-5 py-8 sm:px-8 sm:py-10 lg:px-10"
        >
          <div className="mx-auto max-w-[1080px]">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2
                  id="tools-list-heading"
                  className="text-xl font-bold tracking-tight text-[#173451] sm:text-[22px]"
                >{amritStaticT("Pick a tool and start calculating.")}</h2>
                <p className="mt-2 text-[13px] leading-6 text-[#64748B] sm:text-sm">{amritStaticT("Free and easy-to-use calculators for everyday water needs.")}</p>
              </div>

              <span className="w-fit rounded-full border border-[#DDE5E9] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#526171]">
                {tools.length}{" " + amritStaticT("tools · More on the way")}</span>
            </div>

            <div className="ap-tool-grid grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </div>
        </section>

        {/* PRIVACY NOTE */}
        <section className="ap-tools bg-[#EEF3F4] px-5 py-7 sm:px-8 sm:py-8 lg:px-10">
          <div className="mx-auto flex max-w-[1080px] flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <h2 className="text-[14px] font-bold text-[#173451] sm:text-[15px]">{amritStaticT("Your calculations stay in your browser.")}</h2>
            <p className="text-[13px] leading-6 text-[#64748B] sm:text-sm">{amritStaticT("No account required for these tools.")}</p>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

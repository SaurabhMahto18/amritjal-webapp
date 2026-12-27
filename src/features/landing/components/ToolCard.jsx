import SubpageIllustration from "./SubpageIllustration";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { Link } from "react-router-dom";

function ToolIcon({ type }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (type) {
    case "water":
      return (
        <svg {...common}>
          <path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11Z" />
          <path d="M9 15a3 3 0 0 0 3 3" />
        </svg>
      );

    case "flask":
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
          <path d="M8 15h8" />
        </svg>
      );

    case "truck":
      return (
        <svg {...common}>
          <path d="M3 6h11v11H3z" />
          <path d="M14 10h4l3 3v4h-7z" />
          <circle cx="7.5" cy="18" r="1.5" />
          <circle cx="17.5" cy="18" r="1.5" />
        </svg>
      );

    case "ph":
      return (
        <svg {...common}>
          <path d="M4 19h16M6 16V9M10 16V5M14 16v-4M18 16V7" />
        </svg>
      );

    default:
      return null;
  }
}

export default function ToolCard({ tool }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <Link
      to={`/tools/${tool.id}`}
      className="ap-tool-card group relative flex min-h-[148px] flex-col overflow-hidden rounded-[18px] border border-[#E2EAE9] bg-white p-3.5 shadow-[0_2px_10px_rgba(16,31,53,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-[#8BD8D1] hover:shadow-[0_12px_26px_rgba(16,31,53,0.09)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#63D6D2]/25 sm:min-h-[156px] sm:p-4"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 size-24 rounded-full bg-[#E8F7F4] opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      />

      <div className="relative flex items-center justify-between">
        <span className="flex size-8 items-center justify-center rounded-[11px] border border-[#DDEDEA] bg-[#EFF8F6] text-[#087E85] transition-colors duration-300 group-hover:border-[#B9E6DF] group-hover:bg-[#E2F5F1]">
          <ToolIcon type={tool.icon} />
        </span>

        <span className="rounded-full bg-[#F4F7F7] px-2 py-1 text-[9px] font-bold tracking-[0.12em] text-[#71818B]">
          {tool.number}
        </span>
      </div>

      <SubpageIllustration compact kind={({water:"home",flask:"tools",truck:"reports",ph:"ph"})[tool.icon]}/>
      <h3 className="relative mt-3 text-[13px] font-extrabold leading-[1.35] tracking-[-0.015em] text-[#101F35] transition-colors group-hover:text-[#087E85] sm:text-sm">
        {amritStaticT(tool.title)}
      </h3>

      <p className="relative mt-1.5 line-clamp-2 text-[11px] leading-[1.6] text-[#64748B] sm:text-xs">
        {amritStaticT(tool.description)}
      </p>

      <span className="relative mt-auto flex items-center gap-1 pt-3 text-[10px] font-extrabold text-[#087E85] transition-all duration-300 group-hover:gap-2 sm:text-[11px]">{amritStaticT("Open calculator")}<ArrowIcon />
      </span>
    </Link>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

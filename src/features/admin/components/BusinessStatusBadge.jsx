import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
export default function BusinessStatusBadge({
  suspended = false,
  size = "md",
  dark = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const isSmall = size === "sm";

  const sizeClasses = isSmall
    ? "gap-1.5 px-2 py-0.5 text-[11px]"
    : "gap-1.5 px-2.5 py-1 text-xs";

  if (suspended) {
    return (
      <span
        className={`inline-flex shrink-0 items-center rounded-full font-semibold tracking-tight transition-colors ${sizeClasses} ${
          dark
            ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30"
            : "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
        }`}
      >
        <span
          className={`rounded-full bg-rose-500 ${
            isSmall ? "h-1.5 w-1.5" : "h-2 w-2"
          }`}
        />
        <span>Suspended</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-semibold tracking-tight transition-colors ${sizeClasses} ${
        dark
          ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
          : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
      }`}
    >
      <span
        className={`relative flex ${isSmall ? "h-1.5 w-1.5" : "h-2 w-2"}`}
      >
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span
          className={`relative inline-flex rounded-full bg-emerald-500 ${
            isSmall ? "h-1.5 w-1.5" : "h-2 w-2"
          }`}
        />
      </span>
      <span>{amritStaticT("Active")}</span>
    </span>
  );
}

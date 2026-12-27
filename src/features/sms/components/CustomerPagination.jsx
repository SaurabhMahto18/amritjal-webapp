import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

export default function CustomerPagination({
  page = 1,
  totalPages = 1,
  totalCustomers = 0,
  onPageChange,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!totalCustomers || totalPages <= 1) return null;

  const getPages = () => {
    const pages = [];
    const start = Math.max(1, page - 1);
    const end = Math.min(totalPages, page + 1);

    if (start > 1) pages.push(1);
    if (start > 2) pages.push("...");

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < totalPages - 1) pages.push("...");
    if (end < totalPages) pages.push(totalPages);

    return pages;
  };

  const navButtonClass =
    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex w-full items-center justify-between gap-2 overflow-x-auto px-3.5 py-3">
      <p className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-500">{amritStaticT("Page") + " "}<strong className="font-bold text-slate-800">{page}</strong>{" " + amritStaticT("of")}{" "}
        <strong className="font-bold text-slate-800">{totalPages}</strong>
      </p>

      <div className="flex shrink-0 flex-nowrap items-center gap-1">
        <button
          type="button"
          className={navButtonClass}
          disabled={page === 1}
          onClick={() => onPageChange?.(1)}
          aria-label={amritStaticT("First page")}
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          className={navButtonClass}
          disabled={page === 1}
          onClick={() => onPageChange?.(page - 1)}
          aria-label={amritStaticT("Previous page")}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        {getPages().map((item, index) =>
          item === "..." ? (
            <span
              key={`ellipsis-${index}`}
              className="shrink-0 px-1 text-xs font-semibold text-slate-400"
            >
              ...
            </span>
          ) : (
            <button
              type="button"
              key={item}
              onClick={() => onPageChange?.(item)}
              aria-current={page === item ? "page" : undefined}
              className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition ${
                page === item
                  ? "border-[#4F46E5] bg-[#4F46E5] text-white shadow-2xs"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className={navButtonClass}
          disabled={page === totalPages}
          onClick={() => onPageChange?.(page + 1)}
          aria-label={amritStaticT("Next page")}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          className={navButtonClass}
          disabled={page === totalPages}
          onClick={() => onPageChange?.(totalPages)}
          aria-label={amritStaticT("Last page")}
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

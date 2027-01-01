import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { FileText } from "lucide-react";
import { MONEY_KEYS, getCellValue } from "../utils/reportHelpers";

export default function ReportTable({ rows = [], columns = [], offset = 0, total = rows.length }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-12 text-center shadow-2xs">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
          <FileText size={20} />
        </div>

        <p className="mt-3 text-xs font-bold text-slate-800">
          No records found
        </p>

        <p className="mt-1 text-[11px] text-slate-500">
          {amritStaticT("There are no entries for this report in the selected period.")}
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile Compact Cards */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((row, index) => {
          const primaryColumn = columns[0];
          const secondaryColumns = columns.slice(1);

          return (
            <article
              key={row.id || index}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#faf8f5]/80 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {primaryColumn?.[1] || "Record"}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-bold text-slate-900">
                    {getCellValue(row, primaryColumn?.[0])}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                  #{offset + index + 1}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 p-3.5">
                {secondaryColumns.map(([key, label]) => {
                  const isMoney = MONEY_KEYS.has(key);
                  return (
                    <div key={key} className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">
                        {label}
                      </p>
                      <p
                        className={`mt-0.5 break-words text-xs ${
                          isMoney
                            ? "font-extrabold tabular-nums text-indigo-700"
                            : "font-semibold text-slate-700"
                        }`}
                      >
                        {getCellValue(row, key)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop Ledger-Style Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-[#faf8f5]/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                {columns.map(([key, label]) => {
                  const isMoney = MONEY_KEYS.has(key);
                  return (
                    <th
                      key={key}
                      className={`whitespace-nowrap px-4 py-3 ${
                        isMoney ? "text-right" : ""
                      }`}
                    >
                      {label}
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.map((row, index) => (
                <tr
                  key={row.id || index}
                  className="transition hover:bg-[#faf8f5]/60"
                >
                  {columns.map(([key], colIndex) => {
                    const isMoney = MONEY_KEYS.has(key);
                    const isFirst = colIndex === 0;
                    return (
                      <td
                        key={key}
                        className={`whitespace-nowrap px-4 py-3 ${
                          isMoney
                            ? "text-right font-extrabold tabular-nums text-slate-900"
                            : isFirst
                            ? "font-semibold text-slate-900"
                            : "text-slate-600"
                        }`}
                      >
                        {getCellValue(row, key)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-[#faf8f5]/50 px-4 py-2.5 text-[11px] font-medium text-slate-500">
          <span>{amritStaticT("Showing")} {offset + 1}–{offset + rows.length} / {total} {amritStaticT("records")}</span>
          <span className="text-indigo-600">JalVyapar Report</span>
        </div>
      </div>
    </>
  );
}

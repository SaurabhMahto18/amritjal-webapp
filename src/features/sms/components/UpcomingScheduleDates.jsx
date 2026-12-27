import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { CalendarDays, Clock3, CalendarOff } from "lucide-react";

import {
  formatScheduleDate,
  generateScheduleDates,
} from "../utils/scheduleGenerator";

export default function UpcomingScheduleDates({
  reminder,
  count = 4,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const dates = generateScheduleDates(reminder, {
    count,
  });

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F1423] text-indigo-400">
            <CalendarDays size={14} />
          </span>
          <h3 className="text-xs font-bold tracking-wider text-slate-800 uppercase">{amritStaticT("Upcoming Schedule Dates")}</h3>
        </div>

        {reminder?.enabled && dates.length > 0 && (
          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">{amritStaticT("Next") + " "}{dates.length} runs
          </span>
        )}
      </div>

      {/* States */}
      {!reminder?.enabled ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-500">
          <CalendarOff size={15} className="shrink-0 text-slate-400" />
          <span>Enable payment reminder above to preview upcoming dates.</span>
        </div>
      ) : dates.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-500">
          <CalendarOff size={15} className="shrink-0 text-slate-400" />
          <span>
            No upcoming dates generated. Please check your reminder schedule.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {dates.map((date, idx) => {
            const isNext = idx === 0;
            return (
              <div
                key={date}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                  isNext
                    ? "border-indigo-200 bg-indigo-50/60 shadow-2xs"
                    : "border-slate-200/80 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Clock3
                    size={14}
                    className={`shrink-0 ${
                      isNext ? "text-[#4F46E5]" : "text-slate-400"
                    }`}
                  />
                  <span
                    className={`truncate text-xs font-bold ${
                      isNext ? "text-indigo-950" : "text-slate-700"
                    }`}
                  >
                    {formatScheduleDate(date)}
                  </span>
                </div>

                {isNext && (
                  <span className="shrink-0 rounded bg-[#4F46E5] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase">{amritStaticT("Next")}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

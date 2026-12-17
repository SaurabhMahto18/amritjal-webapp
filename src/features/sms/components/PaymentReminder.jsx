import { Calendar, AlertTriangle, AlertCircle } from "lucide-react";

import { DEFAULT_PAYMENT_REMINDER } from "../utils/smsConstants";
import { validatePaymentReminder } from "../utils/smsValidators";

import NotificationToggle from "./NotificationToggle";
import MessageChannelSelector from "./MessageChannelSelector";
import RepeatSelector from "./RepeatSelector";
import WeekdaySelector from "./WeekdaySelector";
import MonthlyDateSelector from "./MonthlyDateSelector";
import UpcomingScheduleDates from "./UpcomingScheduleDates";

export default function PaymentReminder({
  value = {},
  onChange,
  disabled = false,
}) {
  const reminder = {
    ...DEFAULT_PAYMENT_REMINDER,
    ...value,
  };

  const update = (key, nextValue) => {
    onChange?.({
      ...reminder,
      [key]: nextValue,
    });
  };

  const validation = validatePaymentReminder(reminder);

  return (
    <div className="space-y-4">
      {/* ENABLE REMINDER */}
      <NotificationToggle
        title="Enable Auto Notification"
        description="Automatically remind this customer about outstanding payments according to the selected schedule."
        checked={Boolean(reminder.enabled)}
        onChange={(checked) => update("enabled", checked)}
        disabled={disabled}
      />

      {reminder.enabled && (
        <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:p-5">
          {/* START DATE */}
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <Calendar className="h-3.5 w-3.5 text-[#4F46E5]" />
              <span>Reminder Start Date</span>
            </label>

            <input
              type="date"
              value={reminder.start_date || ""}
              onChange={(e) => update("start_date", e.target.value)}
              disabled={disabled}
              className="h-11 w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 shadow-2xs transition focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            />

            {validation.errors.start_date && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{validation.errors.start_date}</span>
              </p>
            )}
          </div>

          {/* CHANNEL */}
          <MessageChannelSelector
            value={reminder.channel}
            onChange={(channel) => update("channel", channel)}
            disabled={disabled}
          />

          {/* REPEAT */}
          <RepeatSelector
            value={reminder.repeat_type}
            onChange={(repeatType) => update("repeat_type", repeatType)}
            disabled={disabled}
          />

          {/* WEEKDAYS */}
          {reminder.repeat_type === "weekdays" && (
            <WeekdaySelector
              value={reminder.weekdays}
              onChange={(weekdays) => update("weekdays", weekdays)}
              disabled={disabled}
            />
          )}

          {/* MONTHLY DATES */}
          {reminder.repeat_type === "monthly" && (
            <MonthlyDateSelector
              value={reminder.month_dates}
              endOfMonth={reminder.end_of_month}
              onChange={(dates) => update("month_dates", dates)}
              onEndOfMonthChange={(checked) =>
                update("end_of_month", checked)
              }
              disabled={disabled}
            />
          )}

          {/* UPCOMING DATES */}
          <UpcomingScheduleDates reminder={reminder} count={4} />

          {/* VALIDATION */}
          {!validation.valid && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/90 px-3.5 py-2.5 text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-xs font-semibold">
                Complete all required schedule fields above before saving.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

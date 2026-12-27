import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  Eye,
  MapPin,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";

function parseLocalDate(value, endOfDay = false) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatEventDate(value) {
  const date = parseLocalDate(value);
  if (!date) return "Not set";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getEventTiming(event) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const start = parseLocalDate(event.startOn);
  const end = parseLocalDate(event.endOn || event.startOn, true);

  if (!start || !end) return "Date not set";
  if (start <= today && end >= today) return "Today";

  if (start > today) {
    const days = Math.ceil((start.getTime() - today.getTime()) / 86400000);
    return days === 1 ? "Tomorrow" : `In ${days}d`;
  }

  const days = Math.ceil((today.getTime() - end.getTime()) / 86400000);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

function getStatusTone(value, kind = "status") {
  const normalized = String(value || "").toLowerCase();

  if (!normalized) {
    return "border-[#E6E3DC] bg-[#FAF9F5] text-slate-500";
  }

  if (
    normalized.includes("paid") ||
    normalized.includes("complete") ||
    normalized.includes("confirmed") ||
    normalized.includes("done") ||
    normalized.includes("approved")
  ) {
    return "border-emerald-200/80 bg-emerald-50 text-emerald-700";
  }

  if (
    normalized.includes("cancel") ||
    normalized.includes("reject") ||
    normalized.includes("overdue")
  ) {
    return "border-rose-200/80 bg-rose-50 text-rose-700";
  }

  if (
    normalized.includes("pending") ||
    normalized.includes("partial") ||
    normalized.includes("progress")
  ) {
    return "border-amber-200/80 bg-amber-50 text-amber-700";
  }

  return kind === "payment"
    ? "border-violet-200/80 bg-violet-50 text-violet-700"
    : "border-indigo-200/80 bg-indigo-50 text-[#4F46E5]";
}

function StatusPill({ value, kind }) {
  const label = value
    ? String(value)
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : kind === "payment"
    ? "Unpaid"
    : "Scheduled";

  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-bold leading-4 ${getStatusTone(
        value,
        kind
      )}`}
    >
      {label}
    </span>
  );
}

export default function EventTable({ events = [], onEdit, onDelete }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-left text-sm">
        <thead className="border-b border-[#E6E3DC] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3.5">{amritStaticT("Event & Venue")}</th>
            <th className="px-4 py-3.5">{amritStaticT("Customer")}</th>
            <th className="px-4 py-3.5">{amritStaticT("Schedule")}</th>
            <th className="px-4 py-3.5">{amritStaticT("Jar Rate")}</th>
            <th className="px-4 py-3.5">{amritStaticT("Event Status")}</th>
            <th className="px-4 py-3.5">{amritStaticT("Payment")}</th>
            <th className="px-5 py-3.5 text-right">{amritStaticT("Actions")}</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-[#E6E3DC]/70">
          {events.map((event) => {
            const sameDay = event.startOn && event.startOn === event.endOn;
            const phone = String(event.customerPhone || "").trim();

            return (
              <tr
                key={event.id}
                onClick={() => event.id && navigate(`/events/${event.id}`)}
                className="group cursor-pointer transition hover:bg-[#FAF9F5]/90"
              >
                {/* Event & Venue */}
                <td className="px-5 py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
                      <CalendarDays size={16} />
                    </div>
                    <div className="min-w-0 max-w-xs">
                      <p className="truncate font-bold text-[#20223A] group-hover:text-[#4F46E5]">
                        {event.eventName || "Customer Event"}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                        <MapPin size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">
                          {event.eventAddress ||
                            event.customerAddress ||
                            "Address not set"}
                        </span>
                      </p>
                    </div>
                  </div>
                </td>

                {/* Customer */}
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-[#20223A]">
                    {event.customerName || "Customer not set"}
                  </p>
                  {phone ? (
                    <a
                      href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      <Phone size={11} />
                      {phone}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-xs text-slate-400">No phone</p>
                  )}
                </td>

                {/* Schedule */}
                <td className="whitespace-nowrap px-4 py-3.5">
                  <p className="text-xs font-bold text-[#20223A]">
                    {formatEventDate(event.startOn)}
                    {!sameDay && event.endOn
                      ? ` – ${formatEventDate(event.endOn)}`
                      : ""}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#E6E3DC] bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                    <Clock3 size={10} className="text-[#4F46E5]" />
                    {getEventTiming(event)}
                  </span>
                </td>

                {/* Rate */}
                <td className="whitespace-nowrap px-4 py-3.5 font-extrabold tabular-nums text-[#20223A]">
                  {event.ratePerJar !== "" && event.ratePerJar !== undefined
                    ? `₹${Number(event.ratePerJar).toFixed(2)}`
                    : "—"}
                </td>

                {/* Status */}
                <td className="whitespace-nowrap px-4 py-3.5">
                  <StatusPill value={event.status} />
                </td>

                {/* Payment Status */}
                <td className="whitespace-nowrap px-4 py-3.5">
                  <StatusPill value={event.paymentStatus} kind="payment" />
                </td>

                {/* Actions */}
                <td
                  onClick={(e) => e.stopPropagation()}
                  className="whitespace-nowrap px-5 py-3.5 text-right"
                >
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        event.id && navigate(`/events/${event.id}`)
                      }
                      title={amritStaticT("Open event details")}
                      className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-[#E6E3DC] bg-white px-2.5 text-xs font-semibold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                    >
                      <Eye size={13} />
                      <span>{amritStaticT("Open")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit?.(event)}
                      title={amritStaticT("Edit event")}
                      aria-label={`Edit ${event.eventName || "event"}`}
                      className="flex size-8.5 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                    >
                      <Pencil size={14} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete?.(event)}
                      title={amritStaticT("Delete event")}
                      aria-label={`Delete ${event.eventName || "event"}`}
                      className="flex size-8.5 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

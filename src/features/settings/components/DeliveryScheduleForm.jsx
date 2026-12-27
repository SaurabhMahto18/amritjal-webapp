import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Save,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  Sun,
  Sunset,
  Share2,
  RefreshCw,
  Clock,
  CalendarOff,
  Plus,
  Trash2,
  Copy,
  Check,
  BellRing,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const DAYS_OF_WEEK = [
  { id: "mon", label: "Mon" },
  { id: "tue", label: "Tue" },
  { id: "wed", label: "Wed" },
  { id: "thu", label: "Thu" },
  { id: "fri", label: "Fri" },
  { id: "sat", label: "Sat" },
  { id: "sun", label: "Sun" },
];

const DEFAULT_SCHEDULE = {
  workingDays: ["mon", "tue", "wed", "thu", "fri", "sat"],
  morningShiftEnabled: true,
  morningStart: "06:30",
  morningEnd: "11:30",
  eveningShiftEnabled: true,
  eveningStart: "16:30",
  eveningEnd: "20:30",
  sameDayOrderCutoff: "15:00",
  autoHolidayAlert: true,
  holidays: [],
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-2.5 text-sm font-semibold text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function formatTime12h(time24) {
  if (!time24 || !time24.includes(":")) return time24 || "";
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return time24;
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, "0")}:${mStr} ${suffix}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DeliveryScheduleForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [businessId, setBusinessId] = useState(null);
  const [businessName, setBusinessName] = useState("Amrit Jal");
  const [existingAdditionalSettings, setExistingAdditionalSettings] = useState(
    {}
  );
  const [schedule, setSchedule] = useState(DEFAULT_SCHEDULE);

  const [newHolidayDate, setNewHolidayDate] = useState("");
  const [newHolidayReason, setNewHolidayReason] = useState("");
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const loadSchedule = useCallback(async () => {
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Please sign in to continue.");

      const { data: business, error: bizError } = await supabase
        .from("businesses")
        .select("id, name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (bizError) throw bizError;
      if (!business) throw new Error("Create your Agency Profile first.");

      setBusinessId(business.id);
      setBusinessName(business.name || "Amrit Jal");

      const { data: settings, error: settingsError } = await supabase
        .from("business_invoice_settings")
        .select("additional_settings")
        .eq("business_id", business.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      const savedAdditional = settings?.additional_settings || {};
      const savedSchedule = savedAdditional.deliverySchedule || {};

      // Migrate legacy single holiday if present
      const legacyHoliday =
        savedSchedule.nextHolidayDate &&
        (!savedSchedule.holidays || savedSchedule.holidays.length === 0)
          ? [
              {
                id: savedSchedule.nextHolidayDate,
                date: savedSchedule.nextHolidayDate,
                reason: savedSchedule.nextHolidayReason || "Scheduled Holiday",
              },
            ]
          : [];

      setExistingAdditionalSettings(savedAdditional);
      setSchedule({
        ...DEFAULT_SCHEDULE,
        ...savedSchedule,
        holidays: Array.isArray(savedSchedule.holidays)
          ? savedSchedule.holidays
          : legacyHoliday,
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to load delivery schedule.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  function toggleWorkingDay(dayId) {
    setSchedule((prev) => {
      const exists = prev.workingDays.includes(dayId);
      const nextDays = exists
        ? prev.workingDays.filter((d) => d !== dayId)
        : [...prev.workingDays, dayId];
      return { ...prev, workingDays: nextDays };
    });
    setStatus({ type: "", message: "" });
  }

  function updateField(key, value) {
    setSchedule((prev) => ({ ...prev, [key]: value }));
    setStatus({ type: "", message: "" });
  }

  function handleAddHoliday() {
    if (!newHolidayDate) {
      setStatus({
        type: "error",
        message: "Select a date before adding a holiday.",
      });
      return;
    }

    const alreadyExists = schedule.holidays.some(
      (h) => h.date === newHolidayDate
    );
    if (alreadyExists) {
      setStatus({
        type: "error",
        message: "This date is already listed in your holiday calendar.",
      });
      return;
    }

    const entry = {
      id: `${newHolidayDate}-${Date.now()}`,
      date: newHolidayDate,
      reason: newHolidayReason.trim() || "Scheduled Holiday",
    };

    setSchedule((prev) => ({
      ...prev,
      holidays: [...prev.holidays, entry].sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
    }));
    setNewHolidayDate("");
    setNewHolidayReason("");
    setStatus({ type: "", message: "" });
  }

  function handleRemoveHoliday(id) {
    setSchedule((prev) => ({
      ...prev,
      holidays: prev.holidays.filter((h) => h.id !== id),
    }));
    setStatus({ type: "", message: "" });
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!businessId) return;

    if (schedule.workingDays.length === 0) {
      setStatus({
        type: "error",
        message: "Select at least one active delivery day per week.",
      });
      return;
    }

    setSaving(true);
    setStatus({ type: "", message: "" });

    try {
      const mergedAdditionalSettings = {
        ...existingAdditionalSettings,
        deliverySchedule: schedule,
      };

      const { error } = await supabase
        .from("business_invoice_settings")
        .upsert(
          {
            business_id: businessId,
            additional_settings: mergedAdditionalSettings,
          },
          { onConflict: "business_id" }
        );

      if (error) throw error;

      setExistingAdditionalSettings(mergedAdditionalSettings);
      setStatus({
        type: "success",
        message: "Delivery & holiday schedule saved successfully.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Unable to save delivery schedule.",
      });
    } finally {
      setSaving(false);
    }
  }

  const offDaysLabels = useMemo(() => {
    return DAYS_OF_WEEK.filter((d) => !schedule.workingDays.includes(d.id)).map(
      (d) => d.label
    );
  }, [schedule.workingDays]);

  const upcomingHolidays = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return schedule.holidays.filter((h) => h.date >= todayKey);
  }, [schedule.holidays]);

  const broadcastMessage = useMemo(() => {
    const lines = [`*${businessName} — Delivery Schedule*`];

    if (schedule.morningShiftEnabled) {
      lines.push(
        `• Morning Shift: ${formatTime12h(schedule.morningStart)} – ${formatTime12h(
          schedule.morningEnd
        )}`
      );
    }
    if (schedule.eveningShiftEnabled) {
      lines.push(
        `• Evening Shift: ${formatTime12h(schedule.eveningStart)} – ${formatTime12h(
          schedule.eveningEnd
        )}`
      );
    }

    lines.push(
      offDaysLabels.length > 0
        ? `• Weekly Off: ${offDaysLabels.join(", ")}`
        : "• Open all 7 days"
    );

    if (schedule.sameDayOrderCutoff) {
      lines.push(
        `• Same-Day Extra Jar Cutoff: ${formatTime12h(
          schedule.sameDayOrderCutoff
        )}`
      );
    }

    if (upcomingHolidays.length > 0) {
      const next = upcomingHolidays[0];
      lines.push(
        `\n*Upcoming Holiday Notice:* Deliveries will remain closed on ${formatReadableDate(
          next.date
        )} (${next.reason}). Please order extra jars in advance!`
      );
    }

    return lines.join("\n");
  }, [businessName, schedule, offDaysLabels, upcomingHolidays]);

  async function handleCopyBroadcast() {
    try {
      await navigator.clipboard.writeText(broadcastMessage);
      setCopiedBroadcast(true);
      window.setTimeout(() => setCopiedBroadcast(false), 2000);
    } catch {
      // Ignore clipboard fallback
    }
  }

  function handleShareWhatsApp() {
    window.open(
      `https://wa.me{encodeURIComponent(broadcastMessage)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  if (loading) {
    return (
      <section className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
        <span className="ml-3 text-sm font-medium text-slate-500">{amritStaticT("Loading delivery schedule...")}</span>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
              <CalendarDays size={21} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Delivery & Holiday Schedule")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Manage weekly operating days, route shift windows, cutoff times & holidays.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSchedule}
              title={amritStaticT("Reload schedule")}
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <RefreshCw size={15} />
            </button>

            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200/80 transition hover:bg-emerald-600 hover:text-white"
            >
              <Share2 size={14} />{amritStaticT("Share Notice")}</button>
          </div>
        </div>

        {/* 1. Weekly Operating Days */}
        <div className="mt-6">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("1. Weekly Delivery Days")}</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Tap any day to switch between Active Delivery and Weekly Off.
              </p>
            </div>

            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
              {schedule.workingDays.length} active days / week
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
            {DAYS_OF_WEEK.map((day) => {
              const isActive = schedule.workingDays.includes(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => toggleWorkingDay(day.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-center transition active:scale-95 sm:py-3 ${
                    isActive
                      ? "border-[#25294D] bg-[#25294D] text-white shadow-xs"
                      : "border-[#E6E4DD] bg-[#FAF9F5] text-slate-400 hover:border-slate-300"
                  }`}
                >
                  <span className="text-xs font-extrabold">{day.label}</span>
                  <span
                    className={`mt-1 text-[9px] font-bold uppercase tracking-wider ${
                      isActive ? "text-emerald-300" : "text-rose-400"
                    }`}
                  >
                    {isActive ? amritStaticT("Open") : amritStaticT("Off")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Shift Windows & Same-Day Order Cutoff */}
        <div className="mt-6">
          <h3 className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("2. Delivery Shifts & Order Cutoff")}</h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Morning Shift */}
            <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                    <Sun size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#20223A] sm:text-sm">
                      Morning Shift
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Primary residential route
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={schedule.morningShiftEnabled}
                  onClick={() =>
                    updateField(
                      "morningShiftEnabled",
                      !schedule.morningShiftEnabled
                    )
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    schedule.morningShiftEnabled
                      ? "bg-[#25294D]"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-5 rounded-full bg-white shadow-xs transition-all ${
                      schedule.morningShiftEnabled ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Start
                  </span>
                  <input
                    type="time"
                    disabled={!schedule.morningShiftEnabled}
                    value={schedule.morningStart}
                    onChange={(e) => updateField("morningStart", e.target.value)}
                    className={`${INPUT_CLASS} bg-white disabled:opacity-50`}
                  />
                </div>
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    End
                  </span>
                  <input
                    type="time"
                    disabled={!schedule.morningShiftEnabled}
                    value={schedule.morningEnd}
                    onChange={(e) => updateField("morningEnd", e.target.value)}
                    className={`${INPUT_CLASS} bg-white disabled:opacity-50`}
                  />
                </div>
              </div>
            </div>

            {/* Evening Shift */}
            <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <Sunset size={16} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#20223A] sm:text-sm">
                      Evening Shift
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Shops, offices & second round
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={schedule.eveningShiftEnabled}
                  onClick={() =>
                    updateField(
                      "eveningShiftEnabled",
                      !schedule.eveningShiftEnabled
                    )
                  }
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    schedule.eveningShiftEnabled
                      ? "bg-[#25294D]"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-5 rounded-full bg-white shadow-xs transition-all ${
                      schedule.eveningShiftEnabled ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Start
                  </span>
                  <input
                    type="time"
                    disabled={!schedule.eveningShiftEnabled}
                    value={schedule.eveningStart}
                    onChange={(e) => updateField("eveningStart", e.target.value)}
                    className={`${INPUT_CLASS} bg-white disabled:opacity-50`}
                  />
                </div>
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    End
                  </span>
                  <input
                    type="time"
                    disabled={!schedule.eveningShiftEnabled}
                    value={schedule.eveningEnd}
                    onChange={(e) => updateField("eveningEnd", e.target.value)}
                    className={`${INPUT_CLASS} bg-white disabled:opacity-50`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Same-day Order Cutoff & Auto Reminder */}
          <div className="mt-4 grid grid-cols-1 gap-3.5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4 sm:grid-cols-2 sm:items-center">
            <div>
              <label
                htmlFor="sameDayOrderCutoff"
                className="flex items-center gap-1.5 text-xs font-bold text-[#20223A]"
              >
                <Clock size={14} className="text-indigo-600" />{amritStaticT("Same-Day Extra Jar Booking Cutoff")}</label>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Orders placed after this time are scheduled for the next morning route.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <input
                id="sameDayOrderCutoff"
                type="time"
                value={schedule.sameDayOrderCutoff}
                onChange={(e) =>
                  updateField("sameDayOrderCutoff", e.target.value)
                }
                className={`${INPUT_CLASS} max-w-[160px] bg-white`}
              />
              <span className="text-xs font-bold text-indigo-700">
                ({formatTime12h(schedule.sameDayOrderCutoff)})
              </span>
            </div>
          </div>
        </div>

        {/* 3. Multi-Holiday Calendar Manager */}
        <div className="mt-6 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarOff size={17} className="text-amber-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("3. Holiday & Plant Maintenance Dates")}</h3>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-bold text-amber-900">
              <BellRing size={13} className="text-amber-600" />
              <span>Remind 1 day prior</span>
              <input
                type="checkbox"
                checked={schedule.autoHolidayAlert}
                onChange={(e) =>
                  updateField("autoHolidayAlert", e.target.checked)
                }
                className="size-4 accent-[#25294D]"
              />
            </label>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
            <input
              type="date"
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className={`${INPUT_CLASS} bg-white`}
            />

            <input
              type="text"
              maxLength={100}
              value={newHolidayReason}
              onChange={(e) => setNewHolidayReason(e.target.value)}
              placeholder={amritStaticT("Holiday or maintenance reason (e.g. Holi / Plant Servicing)")}
              className={`${INPUT_CLASS} bg-white`}
            />

            <button
              type="button"
              onClick={handleAddHoliday}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700"
            >
              <Plus size={15} />{amritStaticT("Add Date")}</button>
          </div>

          {schedule.holidays.length > 0 ? (
            <div className="mt-3.5 space-y-2">
              {schedule.holidays.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/70 bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#20223A]">
                      {formatReadableDate(item.date)}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.reason}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveHoliday(item.id)}
                    aria-label={amritStaticT("Remove holiday")}
                    className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-slate-400">
              No upcoming holidays added yet. Add festival or plant maintenance dates above.
            </p>
          )}
        </div>

        {/* 4. Live Customer WhatsApp Notice Preview */}
        <div className="mt-5 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Customer WhatsApp Notice Preview
            </span>
            <button
              type="button"
              onClick={handleCopyBroadcast}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
            >
              {copiedBroadcast ? (
                <>
                  <Check size={12} />{" " + amritStaticT("Copied")}</>
              ) : (
                <>
                  <Copy size={12} />{" " + amritStaticT("Copy Text")}</>
              )}
            </button>
          </div>
          <pre className="whitespace-pre-wrap rounded-xl border border-[#ECEAE2] bg-white p-3 font-sans text-xs leading-5 text-slate-700">
            {broadcastMessage}
          </pre>
        </div>

        {/* Status Message */}
        {status.message && (
          <div
            className={`mt-5 flex items-start gap-2 rounded-xl border p-3.5 text-xs font-medium ${
              status.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            )}
            <span>{status.message}</span>
          </div>
        )}

        {/* Save Button */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1EFEA] pt-5">
          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Clock size={13} className="text-indigo-500" />
            {offDaysLabels.length > 0
              ? `Weekly off: ${offDaysLabels.join(", ")}`
              : "Operating 7 days a week"}
          </p>

          <button
            type="submit"
            disabled={saving || !businessId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? amritStaticT("Saving...") : amritStaticT("Save Schedule")}
          </button>
        </div>
      </section>
    </form>
  );
}

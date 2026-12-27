import { useLanguage as useAmritStaticLanguage } from "../../../../i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  IndianRupee,
  LoaderCircle,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Sparkles,
  UserCheck,
  UserPlus,
  UserRound,
} from "lucide-react";

import useEvents from "../../hooks/useEvents";

const EMPTY_FORM = {
  customerId: "",
  customerType: "existing",
  customerName: "",
  customerPhone: "",
  customerAddress: "",
  agentEnabled: true,
  eventName: "",
  startOn: "",
  endOn: "",
  sameAsCustomerAddress: true,
  eventAddress: "",
  ratePerJar: "",
};

const QUICK_RATES = [25, 30, 35, 40, 50];

const inputClass =
  "min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

function SectionCard({ title, subtitle, badge, children }) {
  return (
    <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/70 p-3.5 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
          )}
        </div>
        {badge}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

function AddressInput({
  value,
  onChange,
  placeholder = "Enter address",
  disabled,
}) {
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="street-address"
        disabled={disabled}
        className={`${inputClass} pr-10`}
      />
      <MapPin
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
      />
    </div>
  );
}

function DateInput({ label, value, onChange, min, disabled }) {
  return (
    <Field label={label}>
      <div className="relative">
        <input
          type="date"
          value={value || ""}
          min={min}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={`${inputClass} pr-8 text-xs sm:text-sm`}
        />
        <CalendarDays
          size={15}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4F46E5]"
        />
      </div>
    </Field>
  );
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition touch-manipulation ${
        checked ? "bg-[#4F46E5]" : "bg-slate-300"
      } disabled:opacity-50`}
    >
      <span
        className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

export default function EventInfoTab({
  event,
  customer,
  customers = [],
  onUpdated,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { updateEvent, refresh } = useEvents();

  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const hydratedEventId = useRef(null);

  const activeCustomers = useMemo(
    () =>
      Array.isArray(customers)
        ? customers.filter(
            (item) => !item.archived && item.status !== "inactive"
          )
        : [],
    [customers]
  );

  const matchedCustomer = useMemo(() => {
    const targetId = String(
      form.customerId || event?.customerId || event?.customer_id || ""
    );
    return (
      activeCustomers.find((item) => String(item.id) === targetId) ||
      customers.find((item) => String(item.id) === targetId) ||
      customer ||
      null
    );
  }, [activeCustomers, customers, form.customerId, event, customer]);

  // Hydrate form when event loads or switches
  useEffect(() => {
    if (!event?.id) return;

    const customerId = String(
      event.customerId || event.customer_id || customer?.id || ""
    );

    const resolvedCustomer =
      customers.find((item) => String(item.id) === customerId) ||
      customer ||
      null;

    const isSameEvent = hydratedEventId.current === String(event.id);
    hydratedEventId.current = String(event.id);

    setForm((prev) => {
      // If customer list arrived slightly after initial render, only fill empty fields
      if (isSameEvent) {
        return {
          ...prev,
          customerId: prev.customerId || customerId,
          customerName:
            prev.customerName ||
            event.customerName ||
            event.customer_name ||
            resolvedCustomer?.name ||
            "",
          customerPhone:
            prev.customerPhone ||
            event.customerPhone ||
            event.customer_phone ||
            resolvedCustomer?.phone ||
            "",
          customerAddress:
            prev.customerAddress ||
            event.customerAddress ||
            event.customer_address ||
            resolvedCustomer?.address ||
            resolvedCustomer?.area ||
            "",
        };
      }

      return {
        customerId,
        customerType: customerId ? "existing" : "new",
        customerName:
          event.customerName ||
          event.customer_name ||
          resolvedCustomer?.name ||
          "",
        customerPhone:
          event.customerPhone ||
          event.customer_phone ||
          resolvedCustomer?.phone ||
          "",
        customerAddress:
          event.customerAddress ||
          event.customer_address ||
          resolvedCustomer?.address ||
          resolvedCustomer?.area ||
          "",
        agentEnabled: event.agentEnabled ?? event.agent_enabled ?? true,
        eventName: event.eventName || event.event_name || "",
        startOn: event.startOn || event.start_on || "",
        endOn:
          event.endOn ||
          event.end_on ||
          event.startOn ||
          event.start_on ||
          "",
        sameAsCustomerAddress:
          event.sameAsCustomerAddress ??
          event.same_as_customer_address ??
          true,
        eventAddress: event.eventAddress || event.event_address || "",
        ratePerJar: event.ratePerJar ?? event.rate_per_jar ?? "",
      };
    });

    if (!isSameEvent) {
      setError("");
      setSuccess("");
    }
  }, [event, customer, customers]);

  function update(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
    setError("");
    setSuccess("");
  }

  function applyCustomerProfile(targetCustomer) {
    if (!targetCustomer) return;

    setForm((previous) => ({
      ...previous,
      customerId: String(targetCustomer.id || previous.customerId),
      customerName: targetCustomer.name || previous.customerName,
      customerPhone: String(targetCustomer.phone || previous.customerPhone)
        .replace(/\D/g, "")
        .slice(0, 10),
      customerAddress:
        targetCustomer.address ||
        targetCustomer.area ||
        previous.customerAddress,
    }));
    setError("");
    setSuccess("");
  }

  function handleCustomerSelect(nextId) {
    const found =
      activeCustomers.find((item) => String(item.id) === String(nextId)) ||
      customers.find((item) => String(item.id) === String(nextId));

    setForm((previous) => ({
      ...previous,
      customerId: nextId,
      customerName: found?.name ?? previous.customerName,
      customerPhone: found?.phone
        ? String(found.phone).replace(/\D/g, "").slice(0, 10)
        : previous.customerPhone,
      customerAddress:
        found?.address || found?.area || previous.customerAddress,
    }));
    setError("");
    setSuccess("");
  }

  function handleCustomerType(value) {
    if (value === "new") {
      setForm((previous) => ({
        ...previous,
        customerType: "new",
        customerId: "",
      }));
    } else {
      const fallbackId = String(
        event?.customerId || event?.customer_id || customer?.id || ""
      );
      setForm((previous) => ({
        ...previous,
        customerType: "existing",
        customerId: fallbackId,
      }));
    }
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!event?.id) {
      setError("Event information not found.");
      return;
    }

    if (form.customerType === "existing" && !form.customerId) {
      setError("Please select an existing customer.");
      return;
    }

    if (!form.customerName.trim()) {
      setError("Please enter customer name.");
      return;
    }

    const phone = form.customerPhone.replace(/\D/g, "");

    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (!form.eventName.trim()) {
      setError("Please enter event name.");
      return;
    }

    if (!form.startOn || !form.endOn) {
      setError("Please select event start and end dates.");
      return;
    }

    if (form.endOn < form.startOn) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    if (
      form.ratePerJar !== "" &&
      (!Number.isFinite(Number(form.ratePerJar)) ||
        Number(form.ratePerJar) < 0)
    ) {
      setError("Please enter a valid rate per jar.");
      return;
    }

    const eventAddress = form.sameAsCustomerAddress
      ? form.customerAddress.trim()
      : form.eventAddress.trim();

    if (!eventAddress) {
      setError("Please enter the event address.");
      return;
    }

    const payload = {
      id: event.id,
      customerId: form.customerType === "existing" ? form.customerId : null,
      customerType: form.customerType,
      customerName: form.customerName.trim(),
      customerPhone: phone,
      customerAddress: form.customerAddress.trim(),
      agentEnabled: form.agentEnabled,
      eventName: form.eventName.trim(),
      startOn: form.startOn,
      endOn: form.endOn,
      sameAsCustomerAddress: form.sameAsCustomerAddress,
      eventAddress,
      ratePerJar: form.ratePerJar === "" ? null : Number(form.ratePerJar),
    };

    setSaving(true);

    try {
      await updateEvent(event.id, payload);
      await refresh();
      onUpdated?.(payload);
      setSuccess("Customer & event details updated successfully.");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      console.error("Event update failed:", err);
      setError(err?.message || "Unable to update event.");
    } finally {
      setSaving(false);
    }
  }

  if (!event) {
    return (
      <div className="rounded-2xl border border-[#E6E3DC] bg-white p-8 text-center">
        <AlertCircle size={28} className="mx-auto text-slate-400" />
        <p className="mt-2.5 text-sm font-bold text-[#20223A]">
          Event information not available.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E6E3DC] bg-white shadow-2xs">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-3 border-b border-[#E6E3DC] bg-[#FAF9F5] px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] ring-1 ring-indigo-100">
            <Sparkles size={17} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold text-[#20223A] sm:text-base">{amritStaticT("Customer & Event Details")}</h2>
            <p className="truncate text-[11px] text-slate-500">
              View or edit customer contact, schedule dates, venue & jar rate
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="space-y-4 p-3.5 sm:space-y-5 sm:p-6">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 sm:text-sm"
            >
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}

          {/* 1. CUSTOMER DETAILS (Always Visible & Editable) */}
          <SectionCard
            title="1. Customer Details"
            subtitle="Edit customer name, mobile number, or address for this event"
            badge={
              <div className="inline-flex rounded-xl border border-[#E6E3DC] bg-white p-0.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleCustomerType("existing")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition touch-manipulation ${
                    form.customerType === "existing"
                      ? "bg-[#4F46E5] text-white"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  <UserCheck size={12} />
                  <span>{amritStaticT("Registered")}</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleCustomerType("new")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition touch-manipulation ${
                    form.customerType === "new"
                      ? "bg-[#4F46E5] text-white"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  <UserPlus size={12} />
                  <span>Custom / New</span>
                </button>
              </div>
            }
          >
            <div className="space-y-3.5">
              {/* Current Linked Customer Snapshot Card */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-indigo-100 bg-white p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                    <UserRound size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                      {form.customerName || "Customer Name Not Set"}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {form.customerPhone || "No phone"}
                      {form.customerAddress ? ` · ${form.customerAddress}` : ""}
                    </p>
                  </div>
                </div>

                {matchedCustomer && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => applyCustomerProfile(matchedCustomer)}
                    className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E6E3DC] bg-[#FAF9F5] px-2.5 text-[11px] font-bold text-[#4F46E5] transition hover:bg-indigo-50 disabled:opacity-50"
                  >
                    <RefreshCw size={11} />
                    <span>Sync Profile</span>
                  </button>
                )}
              </div>

              {form.customerType === "existing" && (
                <Field label={amritStaticT("Linked Registered Customer *")}>
                  <select
                    value={form.customerId}
                    onChange={(e) => handleCustomerSelect(e.target.value)}
                    disabled={saving}
                    required
                    className={inputClass}
                  >
                    <option value="">Choose registered customer...</option>
                    {activeCustomers.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                        {item.phone ? ` · ${item.phone}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {/* Editable Customer Name & Mobile */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label={amritStaticT("Customer Name *")}>
                  <div className="relative">
                    <input
                      value={form.customerName}
                      onChange={(e) => update("customerName", e.target.value)}
                      placeholder={amritStaticT("Enter customer name")}
                      autoComplete="name"
                      disabled={saving}
                      required
                      className={`${inputClass} pr-9`}
                    />
                    <UserRound
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </Field>

                <Field label={amritStaticT("Mobile Number *")}>
                  <div className="relative">
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.customerPhone}
                      onChange={(e) =>
                        update(
                          "customerPhone",
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder={amritStaticT("10-digit mobile number")}
                      autoComplete="tel"
                      disabled={saving}
                      required
                      className={`${inputClass} pr-9 tabular-nums`}
                    />
                    <Phone
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </Field>
              </div>

              {/* Editable Customer Address */}
              <Field label={amritStaticT("Customer Address")}>
                <AddressInput
                  value={form.customerAddress}
                  onChange={(value) => update("customerAddress", value)}
                  placeholder="Enter customer address"
                  disabled={saving}
                />
              </Field>

              {/* Agent Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-[#E6E3DC] bg-white px-3 py-2.5">
                <div>
                  <span className="block text-xs font-bold text-[#20223A]">
                    Agent / Coordinator Booking
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Enable if booked through an agent
                  </span>
                </div>

                <Toggle
                  checked={form.agentEnabled}
                  onChange={(value) => update("agentEnabled", value)}
                  disabled={saving}
                />
              </div>
            </div>
          </SectionCard>

          {/* 2. EVENT SCHEDULE & VENUE */}
          <SectionCard
            title="2. Event Schedule & Venue"
            subtitle="Update event title, dates, and delivery location"
          >
            <div className="space-y-3">
              <Field label={amritStaticT("Event Name *")}>
                <input
                  value={form.eventName}
                  onChange={(e) => update("eventName", e.target.value)}
                  placeholder={amritStaticT("Enter event name")}
                  maxLength={100}
                  disabled={saving}
                  required
                  className={inputClass}
                />
                <p className="mt-1 text-right text-[10px] font-medium text-slate-400">
                  {form.eventName.length}/100
                </p>
              </Field>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <DateInput
                  label="Start Date *"
                  value={form.startOn}
                  onChange={(value) => {
                    setForm((previous) => ({
                      ...previous,
                      startOn: value,
                      endOn:
                        !previous.endOn || previous.endOn < value
                          ? value
                          : previous.endOn,
                    }));
                    setError("");
                    setSuccess("");
                  }}
                  disabled={saving}
                />

                <DateInput
                  label="End Date *"
                  value={form.endOn}
                  min={form.startOn}
                  onChange={(value) => update("endOn", value)}
                  disabled={saving}
                />
              </div>

              {/* Venue Address */}
              <div className="space-y-2 pt-1">
                <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#20223A]">
                  <input
                    type="checkbox"
                    checked={form.sameAsCustomerAddress}
                    onChange={(e) =>
                      update("sameAsCustomerAddress", e.target.checked)
                    }
                    disabled={saving}
                    className="size-4.5 shrink-0 rounded accent-[#4F46E5]"
                  />

                  <span>Event venue is same as customer address</span>

                  {form.sameAsCustomerAddress && (
                    <Check
                      size={15}
                      className="ml-auto shrink-0 text-emerald-600"
                    />
                  )}
                </label>

                {!form.sameAsCustomerAddress ? (
                  <Field label={amritStaticT("Event Venue Address *")}>
                    <AddressInput
                      value={form.eventAddress}
                      onChange={(value) => update("eventAddress", value)}
                      placeholder="Enter event venue or delivery location"
                      disabled={saving}
                    />
                  </Field>
                ) : (
                  <div className="rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-xs text-slate-600">
                    <span className="font-bold text-[#20223A]">Venue: </span>
                    {form.customerAddress || "Customer address will be used."}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          {/* 3. JAR PRICING */}
          <SectionCard
            title="3. Event Jar Rate"
            subtitle="Set default per-jar billing rate for this event"
          >
            <Field label={amritStaticT("Rate Per Jar (₹)")}>
              <div className="relative">
                <IndianRupee
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.ratePerJar}
                  onChange={(e) => update("ratePerJar", e.target.value)}
                  placeholder={amritStaticT("Enter rate per jar")}
                  disabled={saving}
                  className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
                />
              </div>

              {/* Quick Rate Presets */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Quick rates:
                </span>
                {QUICK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    disabled={saving}
                    onClick={() => update("ratePerJar", String(rate))}
                    className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold transition touch-manipulation ${
                      Number(form.ratePerJar) === rate
                        ? "border-[#4F46E5] bg-[#4F46E5] text-white"
                        : "border-[#E6E3DC] bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
                    }`}
                  >
                    ₹{rate}
                  </button>
                ))}
              </div>
            </Field>
          </SectionCard>
        </div>

        {/* Sticky Update Footer */}
        <div className="sticky bottom-0 z-20 border-t border-[#E6E3DC] bg-[#FAF9F5]/95 px-4 py-3 backdrop-blur-xs sm:flex sm:justify-end sm:px-6">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 touch-manipulation sm:w-auto sm:text-sm"
          >
            {saving ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                <span>{amritStaticT("Updating Event...")}</span>
              </>
            ) : (
              <>
                <Save size={17} />
                <span>{amritStaticT("Save Customer & Event Details")}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

import "../../../styles/modal-theme.css";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Check,
  IndianRupee,
  LoaderCircle,
  MapPin,
  Phone,
  Sparkles,
  UserCheck,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";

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

const QUICK_EVENT_NAMES = [
  "Wedding",
  "Reception",
  "Birthday",
  "Engagement",
  "Puja / Function",
  "Corporate Event",
];

const QUICK_RATES = [25, 30, 35, 40, 50];

const inputClass =
  "min-h-[44px] w-full min-w-0 rounded-xl border border-[#E6E3DC] bg-white px-3 text-sm font-medium text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60";

const labelClass =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#20223A]";

function getToday() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function SectionCard({ title, badge, children }) {
  return (
    <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/65 p-3.5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#20223A]">
          {title}
        </h3>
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

function AddressField({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClass} pr-10`}
        autoComplete="street-address"
      />
      <MapPin
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#4F46E5]"
      />
    </div>
  );
}

export default function EventFormModal({
  open,
  event,
  customers = [],
  onClose,
  onSave,
  saving = false,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const activeCustomers = useMemo(
    () =>
      Array.isArray(customers)
        ? customers.filter(
            (customer) =>
              !customer.archived && customer.status !== "inactive"
          )
        : [],
    [customers]
  );

  const selectedCustomer = useMemo(
    () =>
      activeCustomers.find(
        (customer) => String(customer.id) === String(form.customerId)
      ),
    [activeCustomers, form.customerId]
  );

  useEffect(() => {
    if (!open) return;

    setError("");

    if (event) {
      const customerId = event.customerId || "";

      setForm({
        ...EMPTY_FORM,
        customerId,
        customerType: customerId ? "existing" : "new",
        customerName: event.customerName || "",
        customerPhone: event.customerPhone || "",
        customerAddress: event.customerAddress || "",
        agentEnabled: event.agentEnabled ?? true,
        eventName: event.eventName || "",
        startOn: event.startOn || getToday(),
        endOn: event.endOn || event.startOn || getToday(),
        sameAsCustomerAddress: event.sameAsCustomerAddress ?? true,
        eventAddress: event.eventAddress || "",
        ratePerJar: event.ratePerJar ?? "",
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        customerType: activeCustomers.length > 0 ? "existing" : "new",
        startOn: getToday(),
        endOn: getToday(),
      });
    }
  }, [open, event, activeCustomers.length]);

  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (e) => {
      if (e.key === "Escape" && !saving) onClose?.();
    };

    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, saving, onClose]);

  useEffect(() => {
    if (form.customerType !== "existing" || !selectedCustomer) return;

    setForm((previous) => ({
      ...previous,
      customerName: selectedCustomer.name || "",
      customerPhone: selectedCustomer.phone || "",
      customerAddress:
        selectedCustomer.address || selectedCustomer.area || "",
    }));
  }, [form.customerType, selectedCustomer]);

  if (!open) return null;

  const update = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.customerName.trim()) {
      setError("Please enter customer name.");
      return;
    }

    const phone = form.customerPhone.replace(/\D/g, "");

    if (phone.length !== 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    let customerId = form.customerId;

    if (form.customerType === "existing") {
      if (!customerId) {
        setError("Please select an existing customer.");
        return;
      }
    } else {
      const matchedCustomer = activeCustomers.find(
        (customer) =>
          String(customer.phone || "").replace(/\D/g, "") === phone
      );

      if (!matchedCustomer) {
        setError(
          "This mobile number is not registered. Please create the customer in Customer Management first, then select Existing Customer."
        );
        return;
      }

      customerId = matchedCustomer.id;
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
      form.ratePerJar === "" ||
      !Number.isFinite(Number(form.ratePerJar)) ||
      Number(form.ratePerJar) < 0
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

    try {
      await onSave({
        id: event?.id,
        customerId,
        customerType: "existing",
        customerName: form.customerName.trim(),
        customerPhone: phone,
        customerAddress: form.customerAddress.trim(),
        agentEnabled: form.agentEnabled,
        eventName: form.eventName.trim(),
        startOn: form.startOn,
        endOn: form.endOn,
        sameAsCustomerAddress: form.sameAsCustomerAddress,
        eventAddress,
        ratePerJar: Number(form.ratePerJar),
      });
    } catch (saveError) {
      setError(saveError?.message || "Unable to save event.");
    }
  }

  return (
    <div
      className="amrit-form-overlay fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-form-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose?.();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="amrit-form-panel flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-[#E6E3DC] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
      >
        {/* Executive Header */}
        <header className="amrit-form-header flex shrink-0 items-center justify-between gap-3 bg-[#20223A] px-4 py-3.5 text-white sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
              <Sparkles size={18} />
            </div>
            <div className="min-w-0">
              <h2
                id="event-form-title"
                className="truncate text-base font-extrabold tracking-tight"
              >
                {event ? amritStaticT("Update Event") : amritStaticT("Create New Event")}
              </h2>
              <p className="truncate text-[11px] text-indigo-200">
                Customer details, event schedule & jar pricing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={amritStaticT("Close form")}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50 touch-manipulation"
          >
            <X size={18} />
          </button>
        </header>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:text-sm"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Customer Details */}
          <SectionCard
            title="1. Customer Details"
            badge={
              <div className="inline-flex rounded-xl border border-[#E6E3DC] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      customerType: "existing",
                    }));
                    setError("");
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition touch-manipulation ${
                    form.customerType === "existing"
                      ? "bg-[#4F46E5] text-white"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  <UserCheck size={12} />
                  <span>Existing</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      customerType: "new",
                      customerId: "",
                    }));
                    setError("");
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition touch-manipulation ${
                    form.customerType === "new"
                      ? "bg-[#4F46E5] text-white"
                      : "text-slate-600 hover:text-[#20223A]"
                  }`}
                >
                  <UserPlus size={12} />
                  <span>By Phone</span>
                </button>
              </div>
            }
          >
            <div className="space-y-3">
              {form.customerType === "existing" ? (
                <Field label={amritStaticT("Select Registered Customer *")}>
                  <select
                    value={form.customerId}
                    onChange={(e) => update("customerId", e.target.value)}
                    className={inputClass}
                    required
                  >
                    <option value="">Choose existing customer...</option>
                    {activeCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                        {customer.phone ? ` · ${customer.phone}` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <p className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                  Enter a registered 10-digit mobile number to link this event
                  automatically. Unregistered numbers must be added in{" "}
                  <strong>{amritStaticT("Customers")}</strong> first.
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label={amritStaticT("Customer Name *")}>
                  <div className="relative">
                    <input
                      value={form.customerName}
                      onChange={(e) => update("customerName", e.target.value)}
                      placeholder={amritStaticT("Customer name")}
                      className={`${inputClass} pr-9`}
                      autoComplete="name"
                      required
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
                      placeholder={amritStaticT("10-digit mobile")}
                      className={`${inputClass} pr-9 tabular-nums`}
                      autoComplete="tel"
                      required
                    />
                    <Phone
                      size={15}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                  </div>
                </Field>
              </div>

              <Field label={amritStaticT("Customer Address")}>
                <AddressField
                  value={form.customerAddress}
                  onChange={(value) => update("customerAddress", value)}
                  placeholder="Enter customer address"
                />
              </Field>

              {/* Agent Switch */}
              <div className="flex items-center justify-between rounded-xl border border-[#E6E3DC] bg-white px-3 py-2.5">
                <div>
                  <span className="block text-xs font-bold text-[#20223A]">
                    Agent / Coordinator Booking
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Enable if booked via an event coordinator
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={form.agentEnabled}
                  onClick={() => update("agentEnabled", !form.agentEnabled)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition touch-manipulation ${
                    form.agentEnabled ? "bg-[#4F46E5]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${
                      form.agentEnabled ? "left-[22px]" : "left-0.5"
                    }`}
                  />
                </button>
              </div>
            </div>
          </SectionCard>

          {/* 2. Event Details & Venue */}
          <SectionCard title="2. Event Schedule & Venue">
            <div className="space-y-3">
              <Field label={amritStaticT("Event Name *")}>
                <input
                  value={form.eventName}
                  onChange={(e) => update("eventName", e.target.value)}
                  placeholder={amritStaticT("e.g. Sharma Wedding Reception")}
                  maxLength={100}
                  className={inputClass}
                  required
                />
                {/* Quick Event Presets */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_EVENT_NAMES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => update("eventName", preset)}
                      className="rounded-lg border border-[#E6E3DC] bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] touch-manipulation"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <Field label={amritStaticT("Start Date *")}>
                  <div className="relative">
                    <input
                      type="date"
                      value={form.startOn}
                      onChange={(e) => {
                        const startOn = e.target.value;
                        setForm((previous) => ({
                          ...previous,
                          startOn,
                          endOn:
                            !previous.endOn || previous.endOn < startOn
                              ? startOn
                              : previous.endOn,
                        }));
                      }}
                      className={`${inputClass} pr-8 text-xs sm:text-sm`}
                      required
                    />
                    <CalendarDays
                      size={15}
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                    />
                  </div>
                </Field>

                <Field label={amritStaticT("End Date *")}>
                  <div className="relative">
                    <input
                      type="date"
                      min={form.startOn || undefined}
                      value={form.endOn}
                      onChange={(e) => update("endOn", e.target.value)}
                      className={`${inputClass} pr-8 text-xs sm:text-sm`}
                      required
                    />
                    <CalendarDays
                      size={15}
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4F46E5]"
                    />
                  </div>
                </Field>
              </div>

              {/* Venue Address Toggle */}
              <div className="space-y-2 pt-1">
                <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#20223A]">
                  <input
                    type="checkbox"
                    checked={form.sameAsCustomerAddress}
                    onChange={(e) =>
                      update("sameAsCustomerAddress", e.target.checked)
                    }
                    className="size-4.5 rounded accent-[#4F46E5]"
                  />
                  <span>Event venue is same as customer address</span>
                </label>

                {!form.sameAsCustomerAddress ? (
                  <Field label={amritStaticT("Event Venue Address *")}>
                    <AddressField
                      value={form.eventAddress}
                      onChange={(value) => update("eventAddress", value)}
                      placeholder="Enter banquet hall / venue address"
                    />
                  </Field>
                ) : (
                  <div className="rounded-xl border border-[#E6E3DC] bg-white px-3 py-2 text-xs text-slate-600">
                    <span className="font-semibold text-[#20223A]">Venue: </span>
                    {form.customerAddress || "Customer address will be used."}
                  </div>
                )}
              </div>
            </div>
          </SectionCard>

          {/* 3. Jar Pricing */}
          <SectionCard title="3. Event Jar Rate">
            <Field label={amritStaticT("Rate Per Jar (₹) *")}>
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
                  placeholder="0.00"
                  className={`${inputClass} pl-9 text-base font-extrabold tabular-nums`}
                  required
                />
              </div>

              {/* Quick Rate Chips */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Quick rates:
                </span>
                {QUICK_RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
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

        {/* Sticky Footer Actions */}
        <footer className="shrink-0 border-t border-[#E6E3DC] bg-[#FAF9F5] px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] flex-1 rounded-xl border border-[#E6E3DC] bg-white text-xs font-semibold text-[#20223A] transition hover:bg-slate-50 disabled:opacity-50 touch-manipulation sm:text-sm"
            >{amritStaticT("Cancel")}</button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#4338CA] active:scale-[0.99] disabled:opacity-60 touch-manipulation sm:text-sm"
            >
              {saving ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  <span>{amritStaticT("Saving...")}</span>
                </>
              ) : (
                <>
                  <Check size={16} />
                  <span>{event ? amritStaticT("Update Event") : amritStaticT("Save Event")}</span>
                </>
              )}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}

import { useEffect, useState } from "react";
import { UserRound, Phone, BriefcaseBusiness, CalendarDays, Wallet, MapPin, FileText, X, Save } from "lucide-react";

function todayLocal() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const createInitialForm = () => ({
  name: "",
  phone: "",
  role: "delivery_boy",
  address: "",
  joining_date: todayLocal(),
  monthly_salary: "",
  status: "active",
  notes: "",
});

const inputClass =
  "mt-1.5 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function SectionTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700">
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function EmployeeForm({ employee, onSave, onCancel }) {
  const [form, setForm] = useState(createInitialForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      ...createInitialForm(),
      ...employee,
      monthly_salary: employee?.monthly_salary ?? "",
    });
    setError("");
  }, [employee]);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await onSave({
        ...form,
        id: employee?.id,
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        notes: form.notes.trim(),
        monthly_salary: Number(form.monthly_salary),
      });
    } catch (err) {
      setError(err?.message || "Could not save employee.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
      <div className="min-h-0 space-y-4 overflow-y-auto px-1 pb-4">
        {error && (
          <div role="alert" className="rounded-xl border border-rose-100 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <section>
          <SectionTitle icon={UserRound} title="Basic information" subtitle="Employee identity and contact details" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-600">
              Employee name <span className="text-rose-500">*</span>
              <input
                required
                maxLength={120}
                autoComplete="name"
                className={inputClass}
                placeholder="Enter full name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
              />
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Mobile number <span className="text-rose-500">*</span>
              <input
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className={inputClass}
                placeholder="Enter mobile number"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Employee role
              <select className={inputClass} value={form.role} onChange={(e) => update("role", e.target.value)}>
                <option value="driver">Driver</option>
                <option value="delivery_boy">Delivery Boy</option>
                <option value="helper">Helper</option>
                <option value="manager">Manager</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Joining date <span className="text-rose-500">*</span>
              <input
                required
                type="date"
                className={inputClass}
                value={form.joining_date || ""}
                onChange={(e) => update("joining_date", e.target.value)}
              />
            </label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-4">
          <SectionTitle icon={Wallet} title="Employment & salary" subtitle="Salary and current employment status" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-600">
              Fixed monthly salary (₹) <span className="text-rose-500">*</span>
              <input
                required
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className={inputClass}
                placeholder="0.00"
                value={form.monthly_salary}
                onChange={(e) => update("monthly_salary", e.target.value)}
              />
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Employee status
              <select className={inputClass} value={form.status} onChange={(e) => update("status", e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
        </section>

        <section className="border-t border-slate-100 pt-4">
          <SectionTitle icon={MapPin} title="Additional details" subtitle="Address and internal notes" />
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-600">
              Address
              <textarea
                rows={2}
                className={`${inputClass} resize-y`}
                placeholder="Enter employee address"
                value={form.address || ""}
                onChange={(e) => update("address", e.target.value)}
              />
            </label>

            <label className="block text-xs font-semibold text-slate-600">
              Notes
              <textarea
                rows={2}
                className={`${inputClass} resize-y`}
                placeholder="Add any additional information"
                value={form.notes || ""}
                onChange={(e) => update("notes", e.target.value)}
              />
            </label>
          </div>
        </section>
      </div>

      <div className="sticky bottom-0 -mx-1 flex flex-col-reverse gap-2 border-t border-slate-200 bg-white/95 px-1 pt-3 pb-[max(env(safe-area-inset-bottom),0.25rem)] backdrop-blur sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <X size={16} />
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save size={16} />
          {saving ? "Saving..." : employee?.id ? "Update Employee" : "Save Employee"}
        </button>
      </div>
    </form>
  );
}

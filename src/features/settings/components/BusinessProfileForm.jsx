import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Save,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  X,
  FileText,
  Sparkles,
} from "lucide-react";

import {
  getAgencyProfile,
  saveAgencyProfile,
  uploadAgencyLogo,
} from "../services/settingsService";

const INITIAL_FORM = {
  name: "",
  phone: "",
  address: "",
  gstNumber: "",
  panNumber: "",
  registrationNumber: "",
  email: "",
  logoUrl: "",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

function FormField({ label, required = false, badge = null, children }) {
  return (
    <label className="block min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="block text-xs font-bold text-[#20223A] sm:text-sm">
          {label}
          {required && <span className="ml-1 text-rose-500">*</span>}
        </span>
        {badge}
      </div>
      {children}
    </label>
  );
}

export default function BusinessProfileForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [businessId, setBusinessId] = useState(null);

  const [logoPreview, setLogoPreview] = useState("");
  const [selectedLogo, setSelectedLogo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [logoError, setLogoError] = useState("");
  const [success, setSuccess] = useState("");

  // Load existing agency profile
  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getAgencyProfile();

      const business = result.business;
      const settings = result.settings || {};

      setBusinessId(business.id);

      const logoUrl = settings.business_logo_url || "";

      setForm({
        name: business.name || "",
        phone: settings.business_phone || "",
        address: settings.business_address || "",
        gstNumber: business.gst_number || "",
        panNumber: business.pan_number || "",
        registrationNumber: business.registration_number || "",
        email: result.email || "",
        logoUrl,
      });

      setLogoPreview(logoUrl);
      setSelectedLogo(null);
    } catch (err) {
      setError(err.message || "Unable to load agency profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  function handleLogoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setLogoError("Choose a PNG, JPG or WebP image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setLogoError("Image must be smaller than 2 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setLogoPreview(String(reader.result || ""));
      setSelectedLogo(file);
      setLogoError("");
      setError("");
      setSuccess("");
    };

    reader.onerror = () => {
      setLogoError("Unable to read this image. Please try another file.");
    };

    reader.readAsDataURL(file);
  }

  function cancelLogoChange() {
    setLogoPreview(form.logoUrl);
    setSelectedLogo(null);
    setLogoError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Agency name is required.");
      return;
    }

    if (!businessId) {
      setError("Business profile could not be identified. Please reload.");
      return;
    }

    setSaving(true);

    try {
      let savedLogoUrl = form.logoUrl;

      if (selectedLogo) {
        savedLogoUrl = await uploadAgencyLogo(selectedLogo, businessId);
      }

      await saveAgencyProfile({
        name: form.name,
        phone: form.phone,
        address: form.address,
        gstNumber: form.gstNumber,
        panNumber: form.panNumber,
        registrationNumber: form.registrationNumber,
        logoUrl: savedLogoUrl,
      });

      setForm((current) => ({
        ...current,
        logoUrl: savedLogoUrl || "",
      }));

      setLogoPreview(savedLogoUrl || "");
      setSelectedLogo(null);

      setSuccess("Agency profile updated successfully.");

      window.dispatchEvent(new Event("amrit-jal-business-updated"));
    } catch (err) {
      setError(err.message || "Unable to save agency profile.");
    } finally {
      setSaving(false);
    }
  }

  // Profile completion calculation
  const completionPercent = useMemo(() => {
    const checks = [
      Boolean(form.name.trim()),
      Boolean(logoPreview),
      Boolean(form.phone.trim()),
      Boolean(form.address.trim()),
      Boolean(form.gstNumber.trim()),
      Boolean(form.panNumber.trim()),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [form, logoPreview]);

  const isGstValid =
    form.gstNumber.trim().length > 0 &&
    GST_REGEX.test(form.gstNumber.trim().toUpperCase());
  const isPanValid =
    form.panNumber.trim().length > 0 &&
    PAN_REGEX.test(form.panNumber.trim().toUpperCase());

  if (loading) {
    return (
      <section className="flex min-h-[420px] items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <LoaderCircle size={21} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading agency profile...")}</div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave}>
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <Building2 size={21} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Agency Profile")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Your agency's brand identity, contact and tax registration details.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800">
            <Sparkles size={12} className="text-indigo-600" />
            Profile {completionPercent}% complete
          </span>
        </div>

        {/* Agency Logo Upload Card */}
        <div className="mt-5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt={amritStaticT("Agency logo")}
                  className="size-full object-contain p-1.5"
                />
              ) : (
                <ImageIcon size={28} className="text-indigo-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#20223A]">Agency Logo</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Displayed on your dashboard header, customer invoices, and receipts.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#25294D] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700">
                  <Upload size={14} />{amritStaticT("Choose Logo")}<input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoChange}
                    disabled={saving}
                    className="sr-only"
                  />
                </label>

                {selectedLogo && (
                  <button
                    type="button"
                    onClick={cancelLogoChange}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                  >
                    <X size={14} />{amritStaticT("Cancel")}</button>
                )}
              </div>

              <p className="mt-2 text-[11px] text-slate-400">
                PNG, JPG or WebP · Maximum 2 MB
              </p>
            </div>
          </div>

          {logoError && (
            <p className="mt-2.5 text-xs font-medium text-rose-600">
              {logoError}
            </p>
          )}
        </div>

        {/* Agency Information Fields */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          {/* Agency Name */}
          <FormField label={amritStaticT("Agency Name")} required>
            <input
              type="text"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder={amritStaticT("Enter agency name")}
              maxLength={120}
              required
              disabled={saving}
              className={INPUT_CLASS}
            />
          </FormField>

          {/* Contact Number */}
          <FormField label={amritStaticT("Contact Number")}>
            <input
              type="tel"
              value={form.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              placeholder="e.g. +91 98765 43210"
              maxLength={40}
              disabled={saving}
              className={INPUT_CLASS}
            />
          </FormField>

          {/* Address */}
          <div className="sm:col-span-2">
            <FormField label={amritStaticT("Business Address")}>
              <textarea
                rows={2}
                value={form.address}
                onChange={(event) => updateField("address", event.target.value)}
                placeholder="Enter complete agency address"
                maxLength={500}
                disabled={saving}
                className={`${INPUT_CLASS} resize-y`}
              />
            </FormField>
          </div>

          {/* GST */}
          <FormField
            label={amritStaticT("GST No")}
            badge={
              form.gstNumber.trim() && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    isGstValid
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {isGstValid ? "Valid GSTIN" : "15-char format"}
                </span>
              )
            }
          >
            <input
              type="text"
              value={form.gstNumber}
              onChange={(event) =>
                updateField("gstNumber", event.target.value.toUpperCase())
              }
              placeholder="e.g. 10AAAAA0000A1Z5"
              maxLength={15}
              disabled={saving}
              className={`${INPUT_CLASS} font-mono uppercase`}
            />
          </FormField>

          {/* PAN */}
          <FormField
            label={amritStaticT("PAN No")}
            badge={
              form.panNumber.trim() && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                    isPanValid
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {isPanValid ? "Valid PAN" : "10-char format"}
                </span>
              )
            }
          >
            <input
              type="text"
              value={form.panNumber}
              onChange={(event) =>
                updateField("panNumber", event.target.value.toUpperCase())
              }
              placeholder="e.g. ABCDE1234F"
              maxLength={10}
              disabled={saving}
              className={`${INPUT_CLASS} font-mono uppercase`}
            />
          </FormField>

          {/* Registration */}
          <FormField label={amritStaticT("Registration No")}>
            <input
              type="text"
              value={form.registrationNumber}
              onChange={(event) =>
                updateField("registrationNumber", event.target.value)
              }
              placeholder={amritStaticT("Udyam / Trade license number")}
              maxLength={100}
              disabled={saving}
              className={INPUT_CLASS}
            />
          </FormField>

          {/* Account Email */}
          <div>
            <FormField label={amritStaticT("Account Email")}>
              <input
                type="email"
                value={form.email}
                readOnly
                className={`${INPUT_CLASS} cursor-not-allowed bg-slate-100/80 text-slate-500`}
              />
            </FormField>
            <p className="mt-1 text-[11px] text-slate-400">
              Linked to your login account
            </p>
          </div>
        </div>

        {/* Live Invoice Header Preview */}
        <div className="mt-6 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <FileText size={12} className="text-indigo-600" />
            Live Invoice Brand Preview
          </p>
          <div className="flex items-center gap-3.5 rounded-xl border border-[#ECEAE2] bg-white p-3.5">
            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ECEAE2] bg-[#FAF9F5]">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt={amritStaticT("Preview")}
                  className="size-full object-contain p-1"
                />
              ) : (
                <Building2 size={20} className="text-indigo-500" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#20223A]">
                {form.name.trim() || "Your Agency Name"}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {form.address.trim() || "Your agency address will appear here"}
              </p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-semibold text-slate-500">
                {form.phone && <span>Ph: {form.phone}</span>}
                {form.gstNumber && (
                  <span className="font-mono text-indigo-700">
                    GSTIN: {form.gstNumber}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 size={17} className="shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Save Button */}
        <div className="mt-6 flex justify-end border-t border-[#F1EFEA] pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? amritStaticT("Saving...") : amritStaticT("Save Agency Profile")}
          </button>
        </div>
      </section>
    </form>
  );
}

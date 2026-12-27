import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import {
  QrCode,
  Save,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  Smartphone,
  LoaderCircle,
  Image as ImageIcon,
  Trash2,
  Building2,
  Upload,
  ExternalLink,
  Share2,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const BUCKET = "payment-qrs";

const INITIAL_FORM = {
  merchantName: "",
  upiId: "",
  upiPhone: "",
  qrUrl: "",
};

const COMMON_UPI_HANDLES = ["@okicici", "@oksbi", "@okaxis", "@ybl", "@paytm"];

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3.5 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function Field({ label, hint, badge = null, children }) {
  return (
    <label className="block min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs font-bold text-[#20223A] sm:text-sm">
          {label}
        </span>
        {badge}
      </div>
      {children}
      {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export default function UPIDetailsForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [businessId, setBusinessId] = useState(null);
  const [userId, setUserId] = useState(null);

  const [qrPreview, setQrPreview] = useState("");
  const [selectedQr, setSelectedQr] = useState(null);
  const [removeQr, setRemoveQr] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [errors, setErrors] = useState({});
  const [saveState, setSaveState] = useState("idle");
  const [copyState, setCopyState] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load existing UPI details
  useEffect(() => {
    let cancelled = false;

    async function loadDetails() {
      setLoading(true);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please sign in to continue.");

        const { data: business, error: businessError } = await supabase
          .from("businesses")
          .select("id, name")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (businessError) throw businessError;

        if (!business) {
          throw new Error(
            "Create your Agency Profile before configuring UPI details."
          );
        }

        const { data: settings, error: settingsError } = await supabase
          .from("business_invoice_settings")
          .select("upi_id, upi_phone, payment_qr_url")
          .eq("business_id", business.id)
          .maybeSingle();

        if (settingsError) throw settingsError;
        if (cancelled) return;

        setBusinessId(business.id);
        setUserId(user.id);

        setForm({
          merchantName: business.name || "",
          upiId: settings?.upi_id || "",
          upiPhone: settings?.upi_phone || "",
          qrUrl: settings?.payment_qr_url || "",
        });

        setQrPreview(settings?.payment_qr_url || "");
      } catch (error) {
        if (!cancelled) {
          setErrors({
            general: error.message || "Unable to load UPI details.",
          });
          setSaveState("error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDetails();

    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setSaveState("idle");
  }

  function applyUpiHandle(handle) {
    const raw = form.upiId.trim();
    const prefix = raw.includes("@") ? raw.split("@")[0] : raw;
    updateField("upiId", `${prefix || "business"}${handle}`);
  }

  function validate() {
    const nextErrors = {};

    if (form.upiId.trim()) {
      const upiPattern = /^[\w.-]{2,256}@[a-zA-Z0-9.-]{2,64}$/;

      if (!upiPattern.test(form.upiId.trim())) {
        nextErrors.upiId = "Enter a valid UPI ID, e.g. name@bank.";
      }
    }

    if (
      form.upiPhone.trim() &&
      !/^[6-9]\d{9}$/.test(form.upiPhone.trim())
    ) {
      nextErrors.upiPhone = "Enter a valid 10-digit Indian mobile number.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function processQrFile(file) {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrors((current) => ({
        ...current,
        qr: "Choose a PNG, JPG or WebP image.",
      }));
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setErrors((current) => ({
        ...current,
        qr: "QR image must be smaller than 3 MB.",
      }));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setSelectedQr(file);
      setQrPreview(String(reader.result || ""));
      setRemoveQr(false);

      setErrors((current) => ({
        ...current,
        qr: "",
        general: "",
      }));

      setSaveState("idle");
    };

    reader.onerror = () => {
      setErrors((current) => ({
        ...current,
        qr: "Unable to read this image. Please try another file.",
      }));
    };

    reader.readAsDataURL(file);
  }

  function handleQrUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    processQrFile(file);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    processQrFile(file);
  }

  function handleRemoveQr() {
    setSelectedQr(null);
    setQrPreview("");
    setRemoveQr(true);

    setErrors((current) => ({
      ...current,
      qr: "",
    }));

    setSaveState("idle");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleCopyUpi() {
    if (!form.upiId.trim()) {
      setErrors((current) => ({
        ...current,
        upiId: "Enter a UPI ID before copying.",
      }));
      return;
    }

    try {
      await navigator.clipboard.writeText(form.upiId.trim());
      setCopyState(true);
      window.setTimeout(() => setCopyState(false), 1800);
    } catch {
      setErrors((current) => ({
        ...current,
        upiId: "Unable to copy. Please copy the UPI ID manually.",
      }));
    }
  }

  function handleShareWhatsApp() {
    const upi = form.upiId.trim();
    if (!upi) return;
    const text = `Pay *${form.merchantName || "Amrit Jal"}* via UPI:\nUPI ID: ${upi}${
      form.upiPhone ? `\nUPI Mobile: ${form.upiPhone}` : ""
    }`;
    window.open(
      `https://wa.me{encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function uploadQrImage(file) {
    const extensionByType = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
    };

    const extension = extensionByType[file.type];

    if (!extension) {
      throw new Error("Unsupported QR image format.");
    }

    const filePath = `${userId}/${businessId}/payment-qr-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filePath);

    if (!data?.publicUrl) {
      throw new Error("Unable to generate QR image URL.");
    }

    return {
      url: data.publicUrl,
      path: filePath,
    };
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!validate()) {
      setSaveState("error");
      return;
    }

    if (!businessId || !userId) {
      setErrors({
        general: "Business profile not found. Please reload the page.",
      });
      setSaveState("error");
      return;
    }

    setSaving(true);
    setSaveState("idle");
    setErrors({});

    let uploadedPath = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user || user.id !== userId) {
        throw new Error("Your session has expired. Sign in again.");
      }

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("id", businessId)
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) {
        throw new Error("Business ownership could not be verified.");
      }

      let qrUrl = form.qrUrl || null;

      if (selectedQr) {
        const uploaded = await uploadQrImage(selectedQr);
        qrUrl = uploaded.url;
        uploadedPath = uploaded.path;
      }

      if (removeQr) {
        qrUrl = null;
      }

      const payload = {
        business_id: business.id,
        upi_id: form.upiId.trim() || null,
        upi_phone: form.upiPhone.trim() || null,
        payment_qr_url: qrUrl,
      };

      const { data: existing, error: readError } = await supabase
        .from("business_invoice_settings")
        .select("id")
        .eq("business_id", business.id)
        .maybeSingle();

      if (readError) throw readError;

      if (existing) {
        const { error } = await supabase
          .from("business_invoice_settings")
          .update({
            upi_id: payload.upi_id,
            upi_phone: payload.upi_phone,
            payment_qr_url: payload.payment_qr_url,
          })
          .eq("business_id", business.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("business_invoice_settings")
          .insert({
            ...payload,
            capsule_jar_charge: 200,
            thermal_jar_charge: 600,
            dispenser_jar_charge: 150,
          });

        if (error) throw error;
      }

      setForm((current) => ({
        ...current,
        qrUrl: qrUrl || "",
      }));

      setQrPreview(qrUrl || "");
      setSelectedQr(null);
      setRemoveQr(false);
      setSaveState("saved");
    } catch (error) {
      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }

      setSaveState("error");

      setErrors({
        general: error.message || "Unable to save UPI details.",
      });
    } finally {
      setSaving(false);
    }
  }

  const isUpiValid = /^[\w.-]{2,256}@[a-zA-Z0-9.-]{2,64}$/.test(
    form.upiId.trim()
  );

  const upiDeepLink = isUpiValid
    ? `upi://pay?pa=${encodeURIComponent(form.upiId.trim())}&pn=${encodeURIComponent(
        form.merchantName || "Merchant"
      )}&cu=INR`
    : "";

  if (loading) {
    return (
      <section className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading UPI details...")}</div>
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
              <QrCode size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("UPI & QR Payment Details")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Configure instant UPI ID and QR code for customer invoices.
              </p>
            </div>
          </div>

          {isUpiValid && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 py-2 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Share2 size={14} />{amritStaticT("Share UPI")}</button>
              <a
                href={upiDeepLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
              >
                <ExternalLink size={14} />
                Test App Link
              </a>
            </div>
          )}
        </div>

        {/* Merchant Name */}
        <div className="mt-5">
          <Field label={amritStaticT("Merchant / Business Name")}>
            <div className="flex items-center gap-3 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] px-3.5 py-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
                <Building2 size={15} />
              </span>
              <span className="text-sm font-bold text-[#20223A]">
                {form.merchantName || "Agency name not available"}
              </span>
            </div>
          </Field>
          <p className="mt-1 text-[11px] text-slate-400">
            Automatically synced with your Agency Profile.
          </p>
        </div>

        {/* UPI Fields */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="sm:col-span-2">
            <Field
              label={amritStaticT("UPI ID")}
              hint="Format: businessname@bank (tap a suffix below to quick-fill)"
              badge={
                isUpiValid && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 size={11} /> Valid UPI format
                  </span>
                )
              }
            >
              <div className="flex gap-2">
                <input
                  value={form.upiId}
                  onChange={(event) =>
                    updateField("upiId", event.target.value.trimStart())
                  }
                  placeholder="e.g. amritjal@okicici"
                  className={`${INPUT_CLASS} min-w-0 flex-1 font-mono`}
                  autoComplete="off"
                  spellCheck={false}
                />

                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-white px-4 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {copyState ? (
                    <>
                      <Check size={15} className="text-emerald-600" />{amritStaticT("Copied")}</>
                  ) : (
                    <>
                      <Copy size={15} />{amritStaticT("Copy")}</>
                  )}
                </button>
              </div>

              {/* Quick UPI Handle Suffixes */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {COMMON_UPI_HANDLES.map((handle) => (
                  <button
                    key={handle}
                    type="button"
                    onClick={() => applyUpiHandle(handle)}
                    className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    {handle}
                  </button>
                ))}
              </div>

              {errors.upiId && (
                <span className="text-xs font-medium text-rose-600">
                  {errors.upiId}
                </span>
              )}
            </Field>
          </div>

          <Field
            label={amritStaticT("UPI Mobile Number")}
            hint="Optional · 10-digit Indian mobile number"
          >
            <div className="relative">
              <Smartphone
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.upiPhone}
                onChange={(event) =>
                  updateField(
                    "upiPhone",
                    event.target.value.replace(/\D/g, "").slice(0, 10)
                  )
                }
                placeholder={amritStaticT("Enter 10-digit UPI mobile")}
                className={`${INPUT_CLASS} pl-10 font-mono`}
              />
            </div>

            {errors.upiPhone && (
              <span className="text-xs font-medium text-rose-600">
                {errors.upiPhone}
              </span>
            )}
          </Field>
        </div>

        {/* QR Upload & Live Invoice QR Card Preview */}
        <div className="mt-7 border-t border-[#F1EFEA] pt-6">
          <div>
            <h3 className="text-sm font-bold text-[#20223A] sm:text-base">{amritStaticT("Payment QR Code")}</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload your business UPI QR code to display on customer bills.
            </p>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_230px]">
            {/* Drag & Drop Upload Area */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex min-h-60 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/60"
                  : "border-[#DCD9D0] bg-[#FAF9F5]"
              }`}
            >
              <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                <Upload size={21} />
              </div>

              <p className="mt-3 text-sm font-bold text-[#20223A]">
                Drag & drop or choose QR image
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                PNG, JPG or WebP · Maximum 3 MB
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleQrUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={saving}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#25294D] px-5 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Upload size={15} />{amritStaticT("Choose QR Image")}</button>

              {selectedQr && (
                <p className="mt-3 max-w-full break-all text-xs font-semibold text-indigo-700">{amritStaticT("Selected:") + " "}{selectedQr.name}
                </p>
              )}

              {qrPreview && (
                <button
                  type="button"
                  onClick={handleRemoveQr}
                  disabled={saving}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700"
                >
                  <Trash2 size={14} />{amritStaticT("Remove QR")}</button>
              )}

              {errors.qr && (
                <p className="mt-3 text-xs font-medium text-rose-600">
                  {errors.qr}
                </p>
              )}
            </div>

            {/* Live Invoice QR Card Preview */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E6E4DD] bg-white p-4 shadow-2xs">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Invoice QR Preview
              </p>

              <div className="flex aspect-square w-full max-w-40 items-center justify-center overflow-hidden rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5]">
                {qrPreview ? (
                  <img
                    src={qrPreview}
                    alt={amritStaticT("Payment QR code preview")}
                    className="size-full object-contain p-2"
                  />
                ) : (
                  <div className="text-center">
                    <ImageIcon size={32} className="mx-auto text-slate-300" />
                    <p className="mt-2 text-[11px] font-medium text-slate-400">
                      No QR uploaded
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-2.5 max-w-full truncate text-center font-mono text-[11px] font-bold text-[#20223A]">
                {form.upiId.trim() || "yourname@bank"}
              </p>
              <p className="mt-0.5 text-center text-[10px] text-slate-400">
                Scan to pay via any UPI app
              </p>
            </div>
          </div>
        </div>

        {/* Error */}
        {errors.general && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{errors.general}</span>
          </div>
        )}

        {saveState === "saved" && (
          <div
            role="status"
            className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 size={17} className="shrink-0" />
            UPI details and QR image saved successfully.
          </div>
        )}

        {/* Save */}
        <div className="mt-6 flex justify-end border-t border-[#F1EFEA] pt-5">
          <button
            type="submit"
            disabled={saving || !businessId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            {saving ? amritStaticT("Saving...") : amritStaticT("Save UPI Details")}
          </button>
        </div>
      </section>
    </form>
  );
}

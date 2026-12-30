import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Save,
  ImagePlus,
  Trash2,
  EyeOff,
  Bell,
  MessageSquare,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
  Percent,
  CalendarClock,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  RefreshCw,
  FileSignature,
  Sparkles,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

import { SIGNATURE_BUCKET as BUCKET, SIGNATURE_UNAVAILABLE, resolvePrivateSignature } from "../../../lib/supabase/signatureStorage.js";

const SIGNATURE_ORIGIN = import.meta.env.VITE_SUPABASE_URL;
const MAX_FILE_SIZE = 2 * 1024 * 1024;

const DEFAULT_SETTINGS = {
  hideFixedQuantity: false,
  deliveryNotification: true,
  smsMessaging: true,
  whatsappMessaging: true,
  splitGst: false,
  productSubscriptionAdvancePayment: false,
  collectPastDueOnBooking: false,
  enableEStore: false,
};

const REMARK_TEMPLATES = [
  {
    label: "Thank You",
    text: "Dear Customer :)\nThank you for your business!",
  },
  {
    label: "Payment Reminder",
    text: "Please clear invoice dues within 7 days of billing. Thank you for choosing Amrit Jal!",
  },
  {
    label: "Jar Care Note",
    text: "Kindly return empty jars in clean condition during the next delivery cycle. Thank you!",
  },
];

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  disabled = false,
  tone = "bg-indigo-50 text-indigo-700 ring-indigo-100",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="flex items-center justify-between gap-3.5 border-b border-[#F1EFEA] px-4 py-4 last:border-b-0 sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ring-1 ${tone}`}
        >
          <Icon size={17} />
        </div>

        <div className="min-w-0">
          <p className="text-[13px] font-bold text-[#20223A] sm:text-sm">
            {title}
          </p>
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500 sm:text-xs sm:leading-5">
            {description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
            checked ? "bg-[#25294D]" : "bg-slate-300"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <span
            className={`absolute top-1 size-5 rounded-full bg-white shadow-xs transition-all duration-200 ${
              checked ? "left-[26px]" : "left-1"
            }`}
          />
        </button>

        <span
          className={`hidden w-16 text-right text-xs font-bold sm:block ${
            checked ? "text-indigo-700" : "text-slate-400"
          }`}
        >
          {checked ? amritStaticT("Enabled") : amritStaticT("Disabled")}
        </span>
      </div>
    </div>
  );
}

function SectionHeading({ title, description, badge }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-2 border-b border-[#F1EFEA] pb-4">
      <div>
        <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">
          {title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">{description}</p>
      </div>
      {badge}
    </div>
  );
}

export default function AdditionalDetailsForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const fileInputRef = useRef(null);

  const [businessId, setBusinessId] = useState(null);
  const [userId, setUserId] = useState(null);

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [initialSettings, setInitialSettings] = useState(DEFAULT_SETTINGS);

  const [signaturePath, setSignaturePath] = useState(null);
  const [signatureConfigured, setSignatureConfigured] = useState(false);
  const [signatureWarning, setSignatureWarning] = useState("");
  const [signatureFile, setSignatureFile] = useState(null);
  const [signaturePreview, setSignaturePreview] = useState("");
  const [removeSignature, setRemoveSignature] = useState(false);

  const [invoiceRemark, setInvoiceRemark] = useState("");
  const [initialRemark, setInitialRemark] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveState, setSaveState] = useState("idle");

  const hasUnsavedChanges = useMemo(() => {
    const settingsChanged =
      JSON.stringify(settings) !== JSON.stringify(initialSettings);
    const remarkChanged = invoiceRemark !== initialRemark;
    const signatureChanged = Boolean(signatureFile) || removeSignature;
    return settingsChanged || remarkChanged || signatureChanged;
  }, [
    settings,
    initialSettings,
    invoiceRemark,
    initialRemark,
    signatureFile,
    removeSignature,
  ]);

  const enabledCount = useMemo(
    () => Object.values(settings).filter(Boolean).length,
    [settings]
  );

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) {
        throw new Error("Please log in to manage Additional Details.");
      }

      const { data: business, error: businessError } = await supabase
        .from("businesses")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;
      if (!business) {
        throw new Error("No business profile found.");
      }

      setUserId(user.id);
      setBusinessId(business.id);

      const { data, error } = await supabase
        .from("business_invoice_settings")
        .select("signature_image_url, additional_settings, invoice_remark")
        .eq("business_id", business.id)
        .maybeSingle();

      if (error) throw error;

      const loadedRemark = data?.invoice_remark || "";
      const mergedSettings = {
        ...DEFAULT_SETTINGS,
        ...(data?.additional_settings || {}),
      };

      const savedSignature = data?.signature_image_url;
      const signature = await resolvePrivateSignature(savedSignature, {
        ownerId: user.id, businessId: business.id,
        supabaseUrl: SIGNATURE_ORIGIN, storage: supabase.storage,
      });
      setSignaturePath(signature.path);
      setSignatureConfigured(Boolean(savedSignature));
      setSignaturePreview(signature.url || "");
      setSignatureWarning(signature.warning);
      setInvoiceRemark(loadedRemark);
      setInitialRemark(loadedRemark);
      setSettings(mergedSettings);
      setInitialSettings(mergedSettings);

      setSignatureFile(null);
      setRemoveSignature(false);
      setSaveState("idle");
    } catch (error) {
      console.error("Load additional details failed:", error);
      setSaveState("error");
      setMessage(error.message || "Unable to load Additional Details.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    return () => {
      if (signaturePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(signaturePreview);
      }
    };
  }, [signaturePreview]);

  function updateSetting(key, value) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaveState("idle");
    setMessage("");
  }

  function handleSignatureSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage("Choose a PNG, JPG or WebP signature image.");
      setSaveState("error");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setMessage("Signature image must be smaller than 2 MB.");
      setSaveState("error");
      event.target.value = "";
      return;
    }

    if (signaturePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(signaturePreview);
    }

    setSignatureFile(file);
    setSignaturePreview(URL.createObjectURL(file));
    setSignatureWarning("");
    setRemoveSignature(false);
    setSaveState("idle");
    setMessage("");
  }

  function handleRemoveSignature() {
    if (signaturePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(signaturePreview);
    }

    setSignatureFile(null);
    setSignaturePreview("");
    setSignatureWarning("");
    setRemoveSignature(true);
    setSaveState("idle");
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!businessId || !userId) {
      setSaveState("error");
      setMessage("Business profile is unavailable. Reload this page.");
      return;
    }

    setSaving(true);
    setSaveState("idle");
    setMessage("");

    let uploadedPath = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user || user.id !== userId) {
        throw new Error("Your login session has changed. Please reload.");
      }

      let nextSignaturePath = signaturePath;
      let uploadedPreview = null;

      if (signatureFile) {
        const extension = {
          "image/png": "png",
          "image/jpeg": "jpg",
          "image/webp": "webp",
        }[signatureFile.type];

        uploadedPath = `${userId}/${businessId}/signature-${Date.now()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(uploadedPath, signatureFile, {
            cacheControl: "0",
            upsert: false,
            contentType: signatureFile.type,
          });

        if (uploadError) throw uploadError;

        const signature = await resolvePrivateSignature(uploadedPath, {
          ownerId: userId, businessId,
          supabaseUrl: SIGNATURE_ORIGIN, storage: supabase.storage,
        });
        if (!signature.url) throw new Error(signature.warning || SIGNATURE_UNAVAILABLE);
        nextSignaturePath = signature.path;
        uploadedPreview = signature.url;
      }

      if (removeSignature) {
        nextSignaturePath = null;
      }

      const trimmedRemark = invoiceRemark.trim();

      const payload = {
        business_id: businessId,
        // Preserve an unresolvable legacy reference on unrelated settings edits.
        // A valid old public URL is migrated to the canonical path on save.
        ...(signatureFile || removeSignature || signaturePath
          ? { signature_image_url: nextSignaturePath }
          : {}),
        invoice_remark: trimmedRemark || null,
        additional_settings: settings,
      };

      const { error: saveError } = await supabase
        .from("business_invoice_settings")
        .upsert(payload, { onConflict: "business_id" });

      if (saveError) throw saveError;

      setSignaturePath(nextSignaturePath);
      if (signatureFile) {
        setSignatureConfigured(true);
        setSignaturePreview(uploadedPreview || "");
        setSignatureWarning("");
      } else if (removeSignature) {
        setSignatureConfigured(false);
        setSignaturePreview("");
        setSignatureWarning("");
      }
      setSignatureFile(null);
      setRemoveSignature(false);
      setInitialSettings(settings);
      setInitialRemark(invoiceRemark);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSaveState("success");
      setMessage("Additional Details saved successfully.");
    } catch (error) {
      console.error("Save Additional Details failed:", error);

      if (uploadedPath) {
        await supabase.storage.from(BUCKET).remove([uploadedPath]);
      }

      setSaveState("error");
      setMessage(error.message || "Unable to save Additional Details.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="flex min-h-56 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <LoaderCircle size={22} className="animate-spin text-[#4F46E5]" />
        <span className="ml-3 text-sm font-medium text-slate-500">{amritStaticT("Loading Additional Details...")}</span>
      </section>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-4 shadow-[0_6px_24px_rgba(32,34,58,0.04)] sm:p-6">
        <SectionHeading
          title={amritStaticT("Additional Details")}
          description={amritStaticT("Signature, invoice preferences, notifications and messaging.")}
          badge={
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800">
              {enabledCount}{" " + amritStaticT("of") + " "}{Object.keys(DEFAULT_SETTINGS).length}{" " + amritStaticT("active")}</span>
          }
        />

        {/* 1. Signature Upload Card */}
        <div className="mb-6 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-indigo-200 bg-white sm:w-48">
              {signaturePreview ? (
                <img
                  src={signaturePreview}
                  alt={amritStaticT("Signature preview")}
                  referrerPolicy="no-referrer"
                  onError={() => { setSignaturePreview(""); setSignatureWarning(SIGNATURE_UNAVAILABLE); }}
                  className="h-full w-full object-contain p-2"
                />
              ) : (
                <div className="text-center text-slate-400">
                  <ImagePlus size={24} className="mx-auto mb-1.5 text-indigo-400" />
                  <span className="text-[11px] font-medium">
                    {signatureWarning ? amritStaticT("Signature unavailable") : amritStaticT("No signature uploaded")}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#20223A]">
                Authorized Signature Image
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Appears above the authorized signatory label on customer invoices.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleSignatureSelect}
                  className="block max-w-full text-xs text-slate-500 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#25294D] file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-indigo-700"
                />

                {(signatureFile || (signatureConfigured && !removeSignature)) && (
                  <button
                    type="button"
                    onClick={handleRemoveSignature}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 size={14} />{amritStaticT("Remove")}</button>
                )}
              </div>

              {signatureWarning && (
                <p role="alert" className="mt-2 text-xs font-medium text-amber-700">{amritStaticT(signatureWarning)}</p>
              )}
              <p className="mt-2 text-[11px] text-slate-400">
                PNG, JPG or WebP (transparent PNG recommended). Max 2 MB.
              </p>
            </div>
          </div>
        </div>

        {/* 2. Categorized Settings Toggles */}
        <div className="mb-6 space-y-4">
          {/* Group A: Invoice & Tax */}
          <div>
            <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Invoice & Tax Settings")}</h3>
            <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
              <ToggleRow
                icon={EyeOff}
                title="Hide Fixed Quantity"
                description="Hide the quantity of fixed products on the invoice."
                checked={settings.hideFixedQuantity}
                onChange={(value) => updateSetting("hideFixedQuantity", value)}
                tone="bg-indigo-50 text-indigo-700 ring-indigo-100"
              />

              <ToggleRow
                icon={Percent}
                title="Split GST into CGST & SGST"
                description="Show CGST and SGST separately on invoices instead of one combined GST line."
                checked={settings.splitGst}
                onChange={(value) => updateSetting("splitGst", value)}
                tone="bg-violet-50 text-violet-700 ring-violet-100"
              />
            </div>
          </div>

          {/* Group B: Notifications & Messaging */}
          <div>
            <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Notifications & Messaging")}</h3>
            <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
              <ToggleRow
                icon={Bell}
                title="Enable Delivery Notification"
                description="Notify the owner whenever a distributor delivers a product."
                checked={settings.deliveryNotification}
                onChange={(value) =>
                  updateSetting("deliveryNotification", value)
                }
                tone="bg-amber-50 text-amber-700 ring-amber-100"
              />

              <ToggleRow
                icon={MessageSquare}
                title="SMS Messaging"
                description="Enable or disable SMS messaging for this agency."
                checked={settings.smsMessaging}
                onChange={(value) => updateSetting("smsMessaging", value)}
                tone="bg-sky-50 text-sky-700 ring-sky-100"
              />

              <ToggleRow
                icon={MessageCircle}
                title="WhatsApp Messaging"
                description="Enable or disable WhatsApp messaging for this agency."
                checked={settings.whatsappMessaging}
                onChange={(value) => updateSetting("whatsappMessaging", value)}
                tone="bg-emerald-50 text-emerald-700 ring-emerald-100"
              />
            </div>
          </div>

          {/* Group C: Bookings, Subscriptions & Store */}
          <div>
            <h3 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Subscriptions, Events & Store")}</h3>
            <div className="overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white">
              <ToggleRow
                icon={CalendarClock}
                title="Enable Product Subscription Advance Payment"
                description="Require customers to pay in advance for product subscriptions."
                checked={settings.productSubscriptionAdvancePayment}
                onChange={(value) =>
                  updateSetting("productSubscriptionAdvancePayment", value)
                }
                tone="bg-indigo-50 text-indigo-700 ring-indigo-100"
              />

              <ToggleRow
                icon={ReceiptText}
                title="Collect Past Due On New Event Booking"
                description="Add pending amounts from previous events to a new event booking checkout."
                checked={settings.collectPastDueOnBooking}
                onChange={(value) =>
                  updateSetting("collectPastDueOnBooking", value)
                }
                tone="bg-rose-50 text-rose-700 ring-rose-100"
              />

              <ToggleRow
                icon={ShoppingBag}
                title="Enable E-Store"
                description="Allow customers to place orders through a public link."
                checked={settings.enableEStore}
                onChange={(value) => updateSetting("enableEStore", value)}
                tone="bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100"
              />
            </div>
          </div>
        </div>

        {settings.enableEStore && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
            <p className="text-xs font-bold text-amber-900">
              E-Store is enabled in settings
            </p>
            <p className="mt-1 text-[11px] leading-5 text-amber-800">
              A public ordering page and order-processing workflow must also be
              configured before customers can place orders.
            </p>
          </div>
        )}

        {/* 3. Invoice Remark + Quick Templates + Live Footer Preview */}
        <div className="border-t border-[#F1EFEA] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#20223A] sm:text-base">{amritStaticT("Invoice Remark")}</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Shown at the bottom of every customer invoice.
              </p>
            </div>

            {/* Quick-Fill Templates */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Sparkles size={11} className="text-indigo-500" /> Quick fill:
              </span>
              {REMARK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setInvoiceRemark(tpl.text);
                    setSaveState("idle");
                    setMessage("");
                  }}
                  className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-semibold text-[#20223A] transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {amritStaticT(tpl.label)}
                </button>
              ))}
              {invoiceRemark && (
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceRemark("");
                    setSaveState("idle");
                    setMessage("");
                  }}
                  className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                >{amritStaticT("Clear")}</button>
              )}
            </div>
          </div>

          <textarea
            rows={4}
            maxLength={2000}
            value={invoiceRemark}
            onChange={(event) => {
              setInvoiceRemark(event.target.value);
              setSaveState("idle");
              setMessage("");
            }}
            placeholder={"Dear Customer :)\nThank you for your business!"}
            className={`${INPUT_CLASS} resize-y`}
          />

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>Supports multi-line notes</span>
            <span className="tabular-nums">{invoiceRemark.length}/2000</span>
          </div>

          {/* Live Invoice Footer Preview */}
          <div className="mt-4 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-3.5">
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <FileSignature size={12} className="text-indigo-600" />
              Invoice Footer Preview
            </p>
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#ECEAE2] bg-white p-3.5 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Remarks
                </p>
                <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-700">
                  {invoiceRemark.trim() || "Thank you for your business!"}
                </p>
              </div>
              <div className="shrink-0 text-right">
                {signaturePreview ? (
                  <img
                    src={signaturePreview}
                    alt={amritStaticT("Signature")}
                    referrerPolicy="no-referrer"
                    onError={() => { setSignaturePreview(""); setSignatureWarning(SIGNATURE_UNAVAILABLE); }}
                    className="ml-auto h-10 max-w-[130px] object-contain"
                  />
                ) : (
                  <div className="ml-auto h-8 w-28 border-b border-slate-300" />
                )}
                <p className="mt-1 text-[10px] font-bold text-slate-500">{amritStaticT("Authorized Signatory")}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Message */}
        {message && (
          <div
            role="status"
            className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
              saveState === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {saveState === "success" ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            ) : (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        {/* Form Actions */}
        <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#F1EFEA] pt-5 sm:flex-row sm:items-center">
          <div className="text-center sm:text-left">
            {hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200/80">
                <span className="size-1.5 animate-pulse rounded-full bg-amber-500" />
                Unsaved changes
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">
                All settings are up to date
              </span>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={loadSettings}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-4 py-2.5 text-xs font-bold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
            >
              <RefreshCw size={15} />{amritStaticT("Reload Saved")}</button>

            <button
              type="submit"
              disabled={saving || !businessId}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25294D] px-5 py-2.5 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? amritStaticT("Saving...") : amritStaticT("Save Additional Details")}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}

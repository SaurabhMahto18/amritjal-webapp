import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useState } from "react";
import {
  MapPin,
  Building2,
  AlertCircle,
  MapPinned,
  LoaderCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Image as ImageIcon,
  Share2,
  Pencil,
  Save,
  X,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

function getMapsUrl(address) {
  if (!address?.trim()) return "";

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address
  )}`;
}

function getAddressParts(address) {
  if (!address?.trim()) return [];

  return address
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function InfoItem({ label, value }) {
  if (!value) return null;

  return (
    <div className="min-w-0 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="break-words text-xs font-bold text-[#20223A] sm:text-sm">
        {value}
      </p>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  children,
  onClick,
  disabled = false,
  variant = "secondary",
}) {
  const primary = variant === "primary";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "bg-[#25294D] text-white shadow-[0_6px_16px_rgba(37,41,77,0.18)] hover:bg-indigo-700"
          : "border border-[#E6E4DD] bg-white text-[#20223A] hover:bg-[#FAF9F5]"
      }`}
    >
      <Icon size={15} />
      {children}
    </button>
  );
}

export default function AgencyLocationForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [business, setBusiness] = useState(null);
  const [address, setAddress] = useState("");
  const [draftAddress, setDraftAddress] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const loadLocation = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please sign in to view agency location.");
      }

      const { data: businessData, error: businessError } = await supabase
        .from("businesses")
        .select("id, name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (businessError) throw businessError;

      if (!businessData) {
        throw new Error(
          "No business profile found. Please set up your agency profile first."
        );
      }

      setBusiness(businessData);

      const { data: settings, error: settingsError } = await supabase
        .from("business_invoice_settings")
        .select("business_address, business_logo_url")
        .eq("business_id", businessData.id)
        .maybeSingle();

      if (settingsError) throw settingsError;

      const savedAddr = settings?.business_address || "";
      setAddress(savedAddr);
      setDraftAddress(savedAddr);
      setLogoUrl(settings?.business_logo_url || "");
    } catch (err) {
      console.error("Load agency location failed:", err);
      setError(err.message || "Unable to load agency location.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocation();
  }, [loadLocation]);

  async function handleSaveAddress(event) {
    event.preventDefault();
    if (!business?.id) return;

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const trimmed = draftAddress.trim();

      const { error: saveError } = await supabase
        .from("business_invoice_settings")
        .upsert(
          {
            business_id: business.id,
            business_address: trimmed || null,
          },
          { onConflict: "business_id" }
        );

      if (saveError) throw saveError;

      setAddress(trimmed);
      setIsEditing(false);
      setSuccessMessage("Agency address updated successfully.");
      window.dispatchEvent(new Event("amrit-jal-business-updated"));
    } catch (err) {
      console.error("Save agency location failed:", err);
      setError(err.message || "Unable to update agency address.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyAddress() {
    if (!address) return;

    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      console.error("Copy address failed:", err);
      setError("Unable to copy address. Please copy it manually.");
    }
  }

  function handleOpenMaps() {
    if (!address) return;
    const mapsUrl = getMapsUrl(address);
    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  }

  function handleShareWhatsApp() {
    if (!address) return;
    const mapsUrl = getMapsUrl(address);
    const message = `*${business?.name || "Agency"}*\n${address}\n\nGoogle Maps: ${mapsUrl}`;
    window.open(
      `https://wa.me{encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  const addressParts = getAddressParts(address);

  if (loading) {
    return (
      <section className="flex min-h-[320px] items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white p-8">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <LoaderCircle size={21} className="animate-spin text-[#4F46E5]" />{amritStaticT("Loading agency location...")}</div>
      </section>
    );
  }

  if (error && !business) {
    return (
      <section className="rounded-[22px] border border-[#E6E4DD] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>

        <button
          type="button"
          onClick={loadLocation}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#25294D] px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
        >
          <RefreshCw size={15} />{amritStaticT("Try Again")}</button>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-white shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <MapPin size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Agency Location")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                View, edit, or share your registered agency address.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadLocation}
              title={amritStaticT("Refresh location")}
              className="flex size-9 items-center justify-center rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <RefreshCw size={15} />
            </button>

            {!isEditing && (
              <button
                type="button"
                onClick={() => {
                  setDraftAddress(address);
                  setIsEditing(true);
                  setSuccessMessage("");
                  setError("");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
              >
                <Pencil size={13} />{amritStaticT("Edit Address")}</button>
            )}
          </div>
        </div>

        <div className="my-5 border-t border-[#F1EFEA]" />

        {/* Agency Identity Banner */}
        <div className="mb-6 flex items-center gap-3.5 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5">
          <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white shadow-2xs sm:size-16">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={amritStaticT("Agency logo")}
                className="size-full object-contain p-1.5"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <ImageIcon size={26} className="text-slate-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold text-[#20223A] sm:text-base">
              {business?.name || "Agency Name"}
            </h3>

            <div className="mt-1 flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" />
              <p className="text-xs font-medium text-slate-500">
                Registered agency · Synced with mobile app
              </p>
            </div>
          </div>
        </div>

        {/* Address Display OR Edit Form */}
        {isEditing ? (
          <form
            onSubmit={handleSaveAddress}
            className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4"
          >
            <label
              htmlFor="agency-address-input"
              className="block text-xs font-bold text-[#20223A]"
            >{amritStaticT("Edit Registered Address")}</label>
            <textarea
              id="agency-address-input"
              rows={3}
              value={draftAddress}
              onChange={(e) => setDraftAddress(e.target.value)}
              placeholder="Street / Landmark, Locality, City, State, India, 800001"
              className="w-full rounded-xl border border-[#E6E4DD] bg-white p-3 text-sm text-[#20223A] outline-none transition focus:border-[#4F46E5] focus:ring-4 focus:ring-indigo-500/10"
            />
            <p className="text-[11px] text-slate-500">
              Tip: Separate locality, state, country, and 6-digit PIN code with commas for automatic breakdown.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setIsEditing(false);
                  setDraftAddress(address);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <X size={14} />{" " + amritStaticT("Cancel")}</button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25294D] px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {saving ? amritStaticT("Saving...") : amritStaticT("Save Address")}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Registered Address")}</label>

              {address && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                  <CheckCircle2 size={11} /> Saved Address
                </span>
              )}
            </div>

            {address ? (
              <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
                    <MapPin size={16} />
                  </span>

                  <p className="text-xs font-medium leading-6 text-[#20223A] sm:text-sm sm:leading-7">
                    {address}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-6 text-center">
                <MapPinned size={28} className="mx-auto mb-2.5 text-indigo-400" />

                <p className="text-sm font-bold text-[#20223A]">
                  No agency address available
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Click "Edit Address" above or update it from your mobile app.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Address Breakdown */}
        {!isEditing && addressParts.length > 0 && (
          <div className="mt-5 rounded-2xl border border-[#E6E4DD] p-4">
            <div className="mb-3 flex items-center gap-2">
              <MapPinned size={16} className="text-indigo-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#20223A]">{amritStaticT("Location Details")}</h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <InfoItem
                label="Address / Locality"
                value={
                  addressParts.slice(0, -3).join(", ") || addressParts[0]
                }
              />

              <InfoItem
                label="State / Region"
                value={
                  addressParts.length >= 3
                    ? addressParts[addressParts.length - 3]
                    : ""
                }
              />

              <InfoItem
                label="Country"
                value={addressParts[addressParts.length - 2] || ""}
              />

              <InfoItem
                label="PIN Code"
                value={
                  addressParts[addressParts.length - 1]?.match(/^\d{6}$/)
                    ? addressParts[addressParts.length - 1]
                    : ""
                }
              />
            </div>
          </div>
        )}

        {/* Invoice Address Preview */}
        {!isEditing && address && (
          <div className="mt-5 rounded-2xl border border-dashed border-[#DCD9D0] bg-[#FAF9F5] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Building2 size={15} className="text-indigo-600" />
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{amritStaticT("Invoice Header Preview")}</h3>
            </div>

            <div className="rounded-xl border border-[#ECEAE2] bg-white p-3.5">
              <p className="text-xs font-bold text-[#20223A] sm:text-sm">
                {business?.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-600">{address}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        {!isEditing && address && (
          <div className="mt-6 flex flex-col gap-2.5 border-t border-[#F1EFEA] pt-5 sm:flex-row sm:justify-end">
            <ActionButton
              icon={copied ? CheckCircle2 : Copy}
              onClick={handleCopyAddress}
            >
              {copied ? "Address Copied" : "Copy Address"}
            </ActionButton>

            <ActionButton
              icon={Share2}
              onClick={handleShareWhatsApp}
            >
              Share via WhatsApp
            </ActionButton>

            <ActionButton
              icon={ExternalLink}
              onClick={handleOpenMaps}
              variant="primary"
            >
              Open in Google Maps
            </ActionButton>
          </div>
        )}

        {/* Success Message */}
        {successMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </section>
  );
}

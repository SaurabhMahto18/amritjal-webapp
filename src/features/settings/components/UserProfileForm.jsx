import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useRef, useState } from "react";
import {
  UserRound,
  Camera,
  Save,
  Phone,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Mail,
  LoaderCircle,
  MessageSquare,
  MessageCircle,
  X,
  BadgeCheck,
} from "lucide-react";

import { supabase } from "../../../lib/supabase/client";
import { useAuth } from "../../auth/hooks/useAuth";

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function Field({ label, required, children, error }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-bold text-[#20223A] sm:text-sm">
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>

      {children}

      {error && (
        <span className="block text-xs font-medium text-rose-600">{error}</span>
      )}
    </label>
  );
}

export default function UserProfileForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const { user, loading: authLoading, refreshSession } = useAuth();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    fullName: "",
    mobileNumber: "",
    employeeRole: "",
    otpMethod: "sms",
  });

  const [savedAvatar, setSavedAvatar] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setLoading(false);
      return;
    }

    const metadata = user.user_metadata || {};

    setForm({
      fullName: metadata.full_name || metadata.fullName || "",
      mobileNumber: metadata.mobile_number || "",
      employeeRole: metadata.employee_role || "",
      otpMethod: metadata.otp_method || "sms",
    });

    const avatar = metadata.avatar_url || "";
    setSavedAvatar(avatar);
    setProfileImage(avatar);
    setLoading(false);
  }, [user, authLoading]);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setMessage("");
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((current) => ({
        ...current,
        photo: "Please select a valid image.",
      }));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({
        ...current,
        photo: "Image size must be below 2 MB.",
      }));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProfileImage(String(reader.result || ""));
      setErrors((current) => ({
        ...current,
        photo: "",
      }));
    };

    reader.readAsDataURL(file);
  }

  function handleResetPhoto() {
    setProfileImage(savedAvatar);
    setErrors((current) => ({ ...current, photo: "" }));
  }

  async function handleSave(event) {
    event.preventDefault();

    if (!user) {
      setMessage("Please sign in again.");
      setMessageType("error");
      return;
    }

    const nextErrors = {};

    if (!form.fullName.trim()) {
      nextErrors.fullName = "Full name is required.";
    }

    if (
      form.mobileNumber.trim() &&
      !/^[+()\-\s\d]{7,20}$/.test(form.mobileNumber.trim())
    ) {
      nextErrors.mobileNumber = "Enter a valid mobile number.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setMessage("Please correct the highlighted fields.");
      setMessageType("error");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: form.fullName.trim(),
          mobile_number: form.mobileNumber.trim(),
          employee_role: form.employeeRole.trim(),
          otp_method: form.otpMethod,
        },
      });

      if (error) throw error;

      await refreshSession();

      setMessage("Profile details updated successfully.");
      setMessageType("success");
    } catch (error) {
      setMessage(error.message || "Unable to update profile.");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-[22px] border border-[#E6E4DD] bg-white">
        <LoaderCircle className="animate-spin text-[#4F46E5]" size={24} />
        <span className="ml-3 text-sm font-medium text-slate-500">{amritStaticT("Loading profile...")}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <section className="overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-white shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EFEA] p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <UserRound size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("User Profile")}</h2>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Manage your personal account information and OTP preferences.
              </p>
            </div>
          </div>

          {user?.email_confirmed_at && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
              <BadgeCheck size={12} className="text-emerald-600" />
              Verified Account
            </span>
          )}
        </div>

        <div className="space-y-6 p-4 sm:p-6">
          {/* Profile Image Card */}
          <div className="flex flex-col gap-4 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4 sm:flex-row sm:items-center">
            <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E6E4DD] bg-white text-indigo-400 shadow-2xs sm:size-24">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={amritStaticT("Profile preview")}
                  className="size-full object-cover"
                />
              ) : (
                <UserRound size={38} />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#20223A]">Profile Photo</p>

              <p className="mt-0.5 text-xs text-slate-500">
                JPG, PNG or WebP. Maximum 2 MB.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25294D] px-4 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700"
                >
                  <Camera size={15} />{amritStaticT("Choose Photo")}</button>

                {profileImage !== savedAvatar && (
                  <button
                    type="button"
                    onClick={handleResetPhoto}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                  >
                    <X size={14} />{amritStaticT("Reset")}</button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />

              {errors.photo && (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.photo}
                </p>
              )}

              <p className="mt-2 text-[11px] font-medium text-amber-700">
                Photo preview only. Permanent upload activates once avatar storage is linked.
              </p>
            </div>
          </div>

          {/* Personal Information */}
          <div>
            <h3 className="text-sm font-bold text-[#20223A] sm:text-base">{amritStaticT("Personal Information")}</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Keep your name, contact number, and role up to date.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            <Field label={amritStaticT("Full Name")} required error={errors.fullName}>
              <input
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                placeholder={amritStaticT("Enter your full name")}
                className={INPUT_CLASS}
                autoComplete="name"
              />
            </Field>

            <Field label={amritStaticT("Mobile Number")} error={errors.mobileNumber}>
              <div className="relative">
                <Phone
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="tel"
                  value={form.mobileNumber}
                  onChange={(e) => updateField("mobileNumber", e.target.value)}
                  placeholder={amritStaticT("Enter mobile number")}
                  className={`${INPUT_CLASS} pl-10`}
                  autoComplete="tel"
                />
              </div>
            </Field>

            <Field label={amritStaticT("Email Address")}>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  value={user?.email || ""}
                  readOnly
                  className={`${INPUT_CLASS} cursor-not-allowed bg-slate-100/80 pl-10 text-slate-500`}
                />
              </div>

              <span className="block text-[11px] text-slate-400">
                Managed through your login account.
              </span>
            </Field>

            <Field label={amritStaticT("Employee Role")}>
              <input
                value={form.employeeRole}
                onChange={(e) => updateField("employeeRole", e.target.value)}
                placeholder={amritStaticT("e.g. Agency Owner, Manager")}
                className={INPUT_CLASS}
              />

              <span className="block text-[11px] text-slate-400">
                Display label only; does not alter account permissions.
              </span>
            </Field>
          </div>

          {/* OTP Preference Cards */}
          <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
                <ShieldCheck size={19} />
              </span>

              <div>
                <h3 className="text-sm font-bold text-[#20223A]">{amritStaticT("Mobile Verification Preference")}</h3>

                <p className="mt-0.5 text-xs text-slate-500">
                  Select your preferred channel for receiving OTP alerts.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                  form.otpMethod === "sms"
                    ? "border-[#25294D] bg-white shadow-2xs"
                    : "border-[#E6E4DD] bg-white/60 hover:bg-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                    <MessageSquare size={16} />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#20223A]">
                      SMS Verification
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      Standard text message OTP
                    </span>
                  </span>
                </span>
                <input
                  type="radio"
                  name="otpMethod"
                  checked={form.otpMethod === "sms"}
                  onChange={() => updateField("otpMethod", "sms")}
                  className="size-4 accent-[#25294D]"
                />
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                  form.otpMethod === "whatsapp"
                    ? "border-[#25294D] bg-white shadow-2xs"
                    : "border-[#E6E4DD] bg-white/60 hover:bg-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <MessageCircle size={16} />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#20223A]">
                      WhatsApp Verification
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      Instant WhatsApp OTP delivery
                    </span>
                  </span>
                </span>
                <input
                  type="radio"
                  name="otpMethod"
                  checked={form.otpMethod === "whatsapp"}
                  onChange={() => updateField("otpMethod", "whatsapp")}
                  className="size-4 accent-[#25294D]"
                />
              </label>
            </div>

            <p className="mt-3 text-[11px] text-slate-500">
              OTP delivery requires a connected verification provider.
            </p>
          </div>

          {/* Status */}
          {message && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
                messageType === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {messageType === "success" ? (
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
              )}

              <span>{message}</span>
            </div>
          )}

          {/* Save */}
          <div className="flex justify-end border-t border-[#F1EFEA] pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-3 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving ? amritStaticT("Saving...") : amritStaticT("Save Profile")}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}

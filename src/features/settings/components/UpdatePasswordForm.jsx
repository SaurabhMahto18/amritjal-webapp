import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useMemo, useState } from "react";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  Wand2,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const INITIAL_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 pr-12 text-sm text-[#20223A] outline-none transition placeholder:text-slate-400 focus:border-[#4F46E5] focus:bg-white focus:ring-4 focus:ring-indigo-500/10";

function PasswordField({
  label,
  name,
  value,
  onChange,
  visible,
  onToggle,
  placeholder,
  error,
  badge = null,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={name}
          className="block text-xs font-bold text-[#20223A] sm:text-sm"
        >
          {label}
        </label>
        {badge}
      </div>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={
            name === "currentPassword" ? "current-password" : "new-password"
          }
          className={`${INPUT_CLASS} ${
            error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10" : ""
          }`}
          aria-invalid={Boolean(error)}
        />

        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-[#20223A]"
          aria-label={visible ? amritStaticT("Hide password") : amritStaticT("Show password")}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export default function UpdatePasswordForm() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [form, setForm] = useState(INITIAL_FORM);

  const [visible, setVisible] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: "",
    }));

    setStatus("idle");
    setMessage("");
  }

  function toggleVisibility(field) {
    setVisible((current) => ({
      ...current,
      [field]: !current[field],
    }));
  }

  function handleGenerateStrongPassword() {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const nums = "23456789";
    const special = "@#$%&*!";
    const all = upper + lower + nums + special;

    const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
    const raw = [
      pick(upper),
      pick(lower),
      pick(nums),
      pick(special),
      ...Array.from({ length: 8 }, () => pick(all)),
    ]
      .sort(() => Math.random() - 0.5)
      .join("");

    setForm((current) => ({
      ...current,
      newPassword: raw,
      confirmPassword: raw,
    }));
    setVisible((current) => ({
      ...current,
      newPassword: true,
      confirmPassword: true,
    }));
    setErrors((current) => ({
      ...current,
      newPassword: "",
      confirmPassword: "",
    }));
    setStatus("idle");
    setMessage("");
  }

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: form.newPassword.length >= 8,
    },
    {
      label: "One uppercase letter (A–Z)",
      valid: /[A-Z]/.test(form.newPassword),
    },
    {
      label: "One lowercase letter (a–z)",
      valid: /[a-z]/.test(form.newPassword),
    },
    {
      label: "One number (0–9)",
      valid: /[0-9]/.test(form.newPassword),
    },
  ];

  const strengthMeta = useMemo(() => {
    const passed = passwordChecks.filter((c) => c.valid).length;
    const hasSpecial = /[^A-Za-z0-9]/.test(form.newPassword);
    const score = form.newPassword
      ? Math.min(4, passed + (hasSpecial && passed >= 3 ? 1 : 0))
      : 0;

    const levels = [
      { label: "Not entered", color: "bg-slate-200", text: "text-slate-400" },
      { label: "Weak", color: "bg-rose-500", text: "text-rose-600" },
      { label: "Fair", color: "bg-amber-500", text: "text-amber-700" },
      { label: "Good", color: "bg-indigo-500", text: "text-indigo-700" },
      { label: "Strong", color: "bg-emerald-500", text: "text-emerald-700" },
    ];

    return { score, ...levels[score] };
  }, [form.newPassword, passwordChecks]);

  const passwordsMatch =
    form.newPassword.length > 0 &&
    form.newPassword === form.confirmPassword;

  function validate() {
    const nextErrors = {};

    if (!form.currentPassword) {
      nextErrors.currentPassword = "Enter your current password.";
    }

    if (!form.newPassword) {
      nextErrors.newPassword = "Enter your new password.";
    } else {
      if (form.newPassword.length < 8) {
        nextErrors.newPassword = "Password must contain at least 8 characters.";
      } else if (!/[A-Z]/.test(form.newPassword)) {
        nextErrors.newPassword = "Include at least one uppercase letter.";
      } else if (!/[a-z]/.test(form.newPassword)) {
        nextErrors.newPassword = "Include at least one lowercase letter.";
      } else if (!/[0-9]/.test(form.newPassword)) {
        nextErrors.newPassword = "Include at least one number.";
      }
    }

    if (
      form.currentPassword &&
      form.newPassword &&
      form.currentPassword === form.newPassword
    ) {
      nextErrors.newPassword =
        "New password must differ from current password.";
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = "Confirm your new password.";
    } else if (form.newPassword !== form.confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setStatus("idle");
    setMessage("");

    if (!validate()) {
      setStatus("error");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user?.email) {
        throw new Error(
          "Your account email could not be verified. Please sign in again."
        );
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: form.currentPassword,
      });

      if (verifyError) {
        throw new Error("Your current password is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: form.newPassword,
      });

      if (updateError) throw updateError;

      setForm(INITIAL_FORM);
      setErrors({});

      setVisible({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });

      setStatus("success");
      setMessage("Your password has been updated successfully.");
    } catch (error) {
      console.error("Password update failed:", error);

      setStatus("error");
      setMessage(
        error.message || "Unable to update password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm(INITIAL_FORM);
    setErrors({});
    setVisible({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
    setStatus("idle");
    setMessage("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <section className="overflow-hidden rounded-[22px] border border-[#E6E4DD] bg-white shadow-[0_6px_24px_rgba(32,34,58,0.04)]">
        <div className="p-4 sm:p-6">
          {/* Header */}
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-700 ring-1 ring-rose-100">
              <LockKeyhole size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold tracking-tight text-[#20223A] sm:text-lg">{amritStaticT("Update Password")}</h2>

              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Change the password used to access your Amrit Jal account.
              </p>
            </div>
          </div>

          <div className="my-5 border-t border-[#F1EFEA]" />

          {/* Security notice */}
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5">
            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-indigo-700"
            />

            <div>
              <p className="text-xs font-bold text-[#20223A] sm:text-sm">
                Keep your account secure
              </p>

              <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
                Choose a strong, unique password. Never share your login
                credentials with anyone.
              </p>
            </div>
          </div>

          {/* Password fields */}
          <div className="max-w-xl space-y-5">
            <PasswordField
              label="Current Password"
              name="currentPassword"
              value={form.currentPassword}
              onChange={(event) =>
                updateField("currentPassword", event.target.value)
              }
              visible={visible.currentPassword}
              onToggle={() => toggleVisibility("currentPassword")}
              placeholder="Enter your current password"
              error={errors.currentPassword}
            />

            <PasswordField
              label="New Password"
              name="newPassword"
              value={form.newPassword}
              onChange={(event) =>
                updateField("newPassword", event.target.value)
              }
              visible={visible.newPassword}
              onToggle={() => toggleVisibility("newPassword")}
              placeholder="Create a new password"
              error={errors.newPassword}
              badge={
                <button
                  type="button"
                  onClick={handleGenerateStrongPassword}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-50"
                >
                  <Wand2 size={12} />{amritStaticT("Generate Strong")}</button>
              }
            />

            {/* Strength Meter & Requirements Card */}
            <div className="rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-bold text-[#20223A]">
                  Password strength
                </span>
                <span className={`font-extrabold ${strengthMeta.text}`}>
                  {strengthMeta.label}
                </span>
              </div>

              {/* 4-Bar Strength Gauge */}
              <div className="mb-3.5 grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      strengthMeta.score >= step
                        ? strengthMeta.color
                        : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {passwordChecks.map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 text-[11px] font-semibold ${
                      item.valid ? "text-emerald-700" : "text-slate-400"
                    }`}
                  >
                    {item.valid ? (
                      <CheckCircle2 size={14} className="shrink-0" />
                    ) : (
                      <span className="size-2 shrink-0 rounded-full bg-slate-300" />
                    )}

                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            <PasswordField
              label="Confirm New Password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={(event) =>
                updateField("confirmPassword", event.target.value)
              }
              visible={visible.confirmPassword}
              onToggle={() => toggleVisibility("confirmPassword")}
              placeholder="Re-enter your new password"
              error={errors.confirmPassword}
              badge={
                passwordsMatch && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 size={11} />{" " + amritStaticT("Passwords match")}</span>
                )
              }
            />
          </div>

          {/* Status */}
          {message && (
            <div
              role="status"
              className={`mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs font-medium ${
                status === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {status === "success" ? (
                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
              )}

              <span>{message}</span>
            </div>
          )}

          {status === "error" && !message && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
              <AlertCircle size={17} />
              Please correct the highlighted fields.
            </div>
          )}

          {/* Actions */}
          <div className="mt-7 flex flex-col-reverse gap-3 border-t border-[#F1EFEA] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-[11px] text-slate-400">
              <KeyRound size={14} className="text-indigo-600" />
              Secured and encrypted by Supabase Auth.
            </p>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-4 py-2.5 text-xs font-bold text-[#20223A] transition hover:bg-[#FAF9F5] disabled:opacity-50"
              >
                <RefreshCw size={15} />{amritStaticT("Reset")}</button>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25294D] px-6 py-2.5 text-xs font-bold text-white shadow-[0_8px_18px_rgba(37,41,77,0.2)] transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}

                {loading ? amritStaticT("Updating...") : amritStaticT("Update Password")}
              </button>
            </div>
          </div>
        </div>
      </section>
    </form>
  );
}

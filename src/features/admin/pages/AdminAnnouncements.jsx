import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Megaphone,
  Plus,
  Search,
  CalendarClock,
  Users,
  Eye,
  Pencil,
  Send,
  Archive,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sparkles,
  Building2,
  Clock,
  Loader2,
  ImagePlus,
  Trash2,
} from "lucide-react";

import {
  getAdminAnnouncements,
  getAnnouncementBusinesses,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  publishAnnouncement,
  archiveAnnouncement,
} from "../services/adminAnnouncementService";

import { supabase } from "../../../lib/supabase";

const TYPES = [
  { value: "general", label: "General" },
  { value: "important", label: "Important" },
  { value: "maintenance", label: "Maintenance" },
  { value: "billing", label: "Billing" },
];

const STATUSES = [
  { value: "all", label: "All Statuses" },
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const EMPTY_FORM = {
  title: "",
  message: "",
  announcement_type: "general",
  audience_type: "all",
  status: "draft",
  publish_at: "",
  expires_at: "",
  image_url: "",
  businessIds: [],
};

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3MB

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatCompactDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function useAnimatedCount(target, loading, duration = 550) {
  const isNumeric = typeof target === "number" && !Number.isNaN(target);
  const [display, setDisplay] = useState(isNumeric ? 0 : target);

  useEffect(() => {
    if (loading || !isNumeric) {
      setDisplay(target);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, loading, isNumeric, duration]);

  return display;
}

function StatusBadge({ status }) {
  const styles = {
    draft: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/90",
    scheduled: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/90",
    published: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/90",
    archived: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/90",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize sm:text-[11px] ${
        styles[status] || styles.draft
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      <span>{status}</span>
    </span>
  );
}

function TypeBadge({ type }) {
  const styles = {
    general: "bg-slate-100 text-slate-700 ring-1 ring-slate-200/80",
    important: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/80",
    maintenance: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80",
    billing: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/80",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
        styles[type] || styles.general
      }`}
    >
      {type}
    </span>
  );
}

function KpiCard({
  title,
  value,
  description,
  icon: Icon,
  featured = false,
  active = false,
  loading = false,
  accent = "emerald",
  onClick,
}) {
  const animated = useAnimatedCount(value, loading);

  const iconThemes = {
    featured:
      "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-sm shadow-emerald-500/25",
    emerald: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80",
    violet: "bg-violet-50 text-violet-600 ring-1 ring-violet-200/80",
    teal: "bg-teal-50 text-teal-600 ring-1 ring-teal-200/80",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:p-4 ${
        featured
          ? "border-slate-800 bg-[#090D16] text-white shadow-md"
          : active
            ? "border-emerald-500 bg-white shadow-xs ring-2 ring-emerald-500/20"
            : "border-slate-200/90 bg-white text-slate-900 hover:border-emerald-400/60"
      }`}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-emerald-500/20 blur-xl transition-transform duration-500 group-hover:scale-125"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className={`truncate text-[11px] font-semibold ${
              featured ? "text-slate-400" : "text-slate-500"
            }`}
          >
            {title}
          </p>

          {loading ? (
            <div
              className={`mt-1.5 h-6 w-12 animate-pulse rounded-md ${
                featured ? "bg-white/10" : "bg-slate-100"
              }`}
            />
          ) : (
            <p
              className={`mt-1 font-mono text-xl font-bold tracking-tight sm:text-2xl ${
                featured ? "text-white" : "text-slate-900"
              }`}
            >
              {animated.toLocaleString("en-IN")}
            </p>
          )}
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
            featured ? iconThemes.featured : iconThemes[accent]
          }`}
        >
          <Icon size={15} strokeWidth={2.2} />
        </div>
      </div>

      <p
        className={`mt-2 truncate text-[10px] sm:text-[11px] ${
          featured ? "text-slate-400" : "text-slate-400"
        }`}
      >
        {description}
      </p>
    </button>
  );
}

async function uploadAnnouncementImage(file) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const filePath = `announcements/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`;

  // Try uploading to Supabase storage bucket; fallback to Data URL if bucket isn't configured
  try {
    const { error: uploadError } = await supabase.storage
      .from("announcements")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (!uploadError) {
      const { data } = supabase.storage
        .from("announcements")
        .getPublicUrl(filePath);
      if (data?.publicUrl) return data.publicUrl;
    }
  } catch {
    // Fallback below
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Unable to read selected image."));
    reader.readAsDataURL(file);
  });
}

function AnnouncementForm({
  initialData,
  businesses,
  saving,
  onClose,
  onSubmit,
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [visible, setVisible] = useState(false);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...initialData,
    publish_at: toLocalDateTime(initialData?.publish_at),
    expires_at: toLocalDateTime(initialData?.expires_at),
    image_url:
      initialData?.image_url ||
      initialData?.imageUrl ||
      initialData?.banner_url ||
      "",
    businessIds: initialData?.businessIds || [],
  }));

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(
    initialData?.image_url ||
      initialData?.imageUrl ||
      initialData?.banner_url ||
      ""
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  const [businessSearch, setBusinessSearch] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e) => {
      if (e.key === "Escape" && !saving && !uploadingImage) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [saving, uploadingImage]);

  function handleClose() {
    if (saving || uploadingImage) return;
    setVisible(false);
    setTimeout(() => onClose(), 180);
  }

  const selectedCount = form.businessIds.length;
  const isScheduled = form.status === "scheduled";

  const filteredBusinesses = useMemo(() => {
    const search = businessSearch.trim().toLowerCase();
    if (!search) return businesses;

    return businesses.filter((business) =>
      [business.name, business.legal_name, business.email, business.district]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search))
    );
  }, [businesses, businessSearch]);

  function updateField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleImageSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setFormError("Image size must be under 3 MB.");
      return;
    }

    setFormError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview("");
    updateField("image_url", "");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function toggleBusiness(id) {
    setForm((previous) => {
      const exists = previous.businessIds.includes(id);

      return {
        ...previous,
        businessIds: exists
          ? previous.businessIds.filter((item) => item !== id)
          : [...previous.businessIds, id],
      };
    });
  }

  function handleAudienceChange(value) {
    setForm((previous) => ({
      ...previous,
      audience_type: value,
      businessIds: value === "all" ? [] : previous.businessIds,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!form.title.trim() || !form.message.trim()) {
      setFormError("Title and message are both required.");
      return;
    }

    if (form.audience_type === "selected" && form.businessIds.length === 0) {
      setFormError("Select at least one target business.");
      return;
    }

    const now = new Date();
    let effectivePublishDate = now;

    if (isScheduled) {
      if (!form.publish_at) {
        setFormError("Select a future date & time for scheduled broadcasts.");
        return;
      }
      effectivePublishDate = new Date(form.publish_at);
      if (effectivePublishDate <= now) {
        setFormError("Scheduled date & time must be in the future.");
        return;
      }
    }

    if (form.expires_at) {
      const expiryDate = new Date(form.expires_at);
      if (expiryDate <= effectivePublishDate) {
        setFormError(
          isScheduled
            ? "Active until date must be after the scheduled publish time."
            : "Active until date & time must be in the future."
        );
        return;
      }
    }

    let finalImageUrl = form.image_url || null;

    if (imageFile) {
      try {
        setUploadingImage(true);
        finalImageUrl = await uploadAnnouncementImage(imageFile);
      } catch (err) {
        setUploadingImage(false);
        setFormError(err.message || "Failed to upload announcement image.");
        return;
      } finally {
        setUploadingImage(false);
      }
    }

    const payload = {
      title: form.title,
      message: form.message,
      announcement_type: form.announcement_type,
      audience_type: form.audience_type,
      status: form.status,
      // Auto-set publish_at to current time when publishing immediately or drafting
      publish_at: isScheduled
        ? effectivePublishDate.toISOString()
        : now.toISOString(),
      expires_at: form.expires_at
        ? new Date(form.expires_at).toISOString()
        : null,
      image_url: finalImageUrl,
      businessIds: form.businessIds,
    };

    await onSubmit(payload);
  }

  const isBusy = saving || uploadingImage;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-[#090D16]/75 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={initialData?.id ? "Edit Announcement" : "Create Announcement"}
        className={`flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:rounded-2xl ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-8 scale-[0.98] opacity-0 sm:translate-y-3"
        }`}
      >
        {/* MOBILE DRAG PILL */}
        <div className="flex justify-center bg-[#090D16] pt-2 sm:hidden">
          <span className="h-1 w-9 rounded-full bg-white/20" />
        </div>

        {/* OBSIDIAN HEADER */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 bg-[#090D16] px-4 py-3.5 text-white sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950">
              <Megaphone size={17} strokeWidth={2.3} />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-white sm:text-base">
                {initialData?.id ? amritStaticT("Edit Broadcast") : amritStaticT("Compose Broadcast")}
              </h2>
              <p className="text-[11px] text-slate-400">
                Deliver platform announcements &amp; banners to businesses
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isBusy}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white active:scale-95 disabled:opacity-50"
            aria-label={amritStaticT("Close form")}
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6"
        >
          {formError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* IMAGE UPLOAD BANNER */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">{amritStaticT("Banner Image (Optional)")}</label>
              <span className="text-[10px] text-slate-400">
                PNG, JPG, WEBP · Max 3MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />

            {imagePreview ? (
              <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={imagePreview}
                  alt={amritStaticT("Announcement banner preview")}
                  className="aspect-[16/6] w-full object-cover"
                />
                <div className="absolute right-2 top-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg bg-[#090D16]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition hover:bg-[#090D16]"
                  >{amritStaticT("Change")}</button>
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label={amritStaticT("Remove image")}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600/90 text-white backdrop-blur-xs transition hover:bg-rose-600"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-4 text-left transition hover:border-emerald-500 hover:bg-emerald-50/30"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-2xs ring-1 ring-slate-200/80">
                  <ImagePlus size={17} />
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Click to upload announcement banner
                  </p>
                  <p className="text-[10.5px] text-slate-500">
                    Recommended 16:7 wide banner for business dashboards
                  </p>
                </div>
              </button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Announcement Title") + " "}<span className="text-rose-500">*</span>
            </label>

            <input
              value={form.title}
              onChange={(event) => updateField("title", event.target.value)}
              maxLength={180}
              required
              placeholder={amritStaticT("e.g., Scheduled Maintenance Window · Sunday 2 AM IST")}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Message") + " "}<span className="text-rose-500">*</span>
            </label>

            <textarea
              value={form.message}
              onChange={(event) => updateField("message", event.target.value)}
              rows={3}
              required
              placeholder="Write clear instructions or update details..."
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Category Type")}</label>

              <select
                value={form.announcement_type}
                onChange={(event) =>
                  updateField("announcement_type", event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
              >
                {TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Publish Mode")}</label>

              <select
                value={form.status}
                onChange={(event) => updateField("status", event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800 outline-none transition focus:border-emerald-500 focus:bg-white sm:text-sm"
              >
                <option value="published">Publish Now (Auto Start)</option>
                <option value="scheduled">Schedule for Later</option>
                <option value="draft">{amritStaticT("Save as Draft")}</option>
              </select>
            </div>
          </div>

          {/* SMART DATE SECTION: ONLY EXPIRY BY DEFAULT, START DATE ONLY WHEN SCHEDULED */}
          <div
            className={`grid grid-cols-1 gap-2.5 sm:gap-4 ${
              isScheduled ? "sm:grid-cols-2" : "sm:grid-cols-1"
            }`}
          >
            {isScheduled && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Schedule Publish Date & Time")}{" "}
                  <span className="text-rose-500">*</span>
                </label>

                <input
                  type="datetime-local"
                  value={form.publish_at}
                  onChange={(event) =>
                    updateField("publish_at", event.target.value)
                  }
                  min={toLocalDateTime(new Date().toISOString())}
                  required
                  className="w-full rounded-xl border border-violet-200 bg-violet-50/40 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700">{amritStaticT("Active Until (Expiry Date & Time)")}</label>
                {!isScheduled && (
                  <span className="text-[10px] font-medium text-emerald-700">
                    Starts automatically on publish
                  </span>
                )}
              </div>

              <input
                type="datetime-local"
                value={form.expires_at}
                onChange={(event) =>
                  updateField("expires_at", event.target.value)
                }
                min={
                  (isScheduled && form.publish_at) ||
                  toLocalDateTime(new Date().toISOString())
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">{amritStaticT("Target Audience")}</label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleAudienceChange("all")}
                className={`rounded-xl border p-3 text-left transition active:scale-[0.98] ${
                  form.audience_type === "all"
                    ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white"
                }`}
              >
                <Users size={16} className="text-emerald-600" />
                <p className="mt-1.5 text-xs font-bold text-slate-900">
                  All Businesses
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Broadcast platform-wide
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleAudienceChange("selected")}
                className={`rounded-xl border p-3 text-left transition active:scale-[0.98] ${
                  form.audience_type === "selected"
                    ? "border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-slate-50/60 hover:bg-white"
                }`}
              >
                <CheckCircle2 size={16} className="text-emerald-600" />
                <p className="mt-1.5 text-xs font-bold text-slate-900">
                  Selected Only
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Specific businesses ({selectedCount})
                </p>
              </button>
            </div>
          </div>

          {form.audience_type === "selected" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800">
                  Target Businesses ({selectedCount} selected)
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(
                        "businessIds",
                        filteredBusinesses.map((business) => business.id)
                      )
                    }
                    className="text-[11px] font-semibold text-emerald-700 hover:underline"
                  >{amritStaticT("Select filtered")}</button>

                  {selectedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => updateField("businessIds", [])}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >{amritStaticT("Clear")}</button>
                  )}
                </div>
              </div>

              <div className="relative mt-2">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={businessSearch}
                  onChange={(event) => setBusinessSearch(event.target.value)}
                  placeholder={amritStaticT("Search business name, email or district...")}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-emerald-500"
                />
              </div>

              <div className="mt-2 max-h-44 space-y-1 overflow-y-auto">
                {filteredBusinesses.map((business) => (
                  <label
                    key={business.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70 transition hover:bg-emerald-50/40"
                  >
                    <input
                      type="checkbox"
                      checked={form.businessIds.includes(business.id)}
                      onChange={() => toggleBusiness(business.id)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-900">
                        {business.name ||
                          business.legal_name ||
                          "Unnamed business"}
                      </span>

                      <span className="block truncate text-[10px] text-slate-500">
                        {[business.email, business.district, business.state]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </label>
                ))}

                {filteredBusinesses.length === 0 && (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No matching businesses found.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 sm:flex sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={isBusy}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >{amritStaticT("Cancel")}</button>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBusy && <Loader2 size={14} className="animate-spin" />}
              <span>
                {uploadingImage
                  ? "Uploading image..."
                  : saving
                    ? amritStaticT("Saving...")
                    : initialData?.id
                      ? amritStaticT("Save Changes")
                      : isScheduled
                        ? "Schedule Broadcast"
                        : form.status === "published"
                          ? "Publish Now"
                          : amritStaticT("Save Draft")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminAnnouncements() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [announcements, setAnnouncements] = useState([]);
  const [businesses, setBusinesses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [actionId, setActionId] = useState(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Broadcast Centre | JalVyapar HQ";

    let robotsMeta = document.querySelector('meta[name="robots"]');
    const existed = Boolean(robotsMeta);
    if (!robotsMeta) {
      robotsMeta = document.createElement("meta");
      robotsMeta.setAttribute("name", "robots");
      document.head.appendChild(robotsMeta);
    }
    const prevContent = robotsMeta.getAttribute("content");
    robotsMeta.setAttribute(
      "content",
      "noindex, nofollow, noarchive, nosnippet"
    );

    return () => {
      document.title = prevTitle;
      if (existed) {
        if (prevContent !== null) robotsMeta.setAttribute("content", prevContent);
        else robotsMeta.removeAttribute("content");
      } else {
        robotsMeta.remove();
      }
    };
  }, []);

  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError("");

      const [announcementData, businessData] = await Promise.all([
        getAdminAnnouncements(),
        getAnnouncementBusinesses(),
      ]);

      setAnnouncements(announcementData);
      setBusinesses(businessData);
    } catch (err) {
      console.error("Announcement loading failed:", err);
      if (!silent) {
        setError(err.message || "Unable to load announcements.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadData(true);
      }
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadData]);

  const filteredAnnouncements = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return announcements.filter((item) => {
      const matchesSearch =
        !normalizedSearch ||
        [item.title, item.message, item.announcement_type]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(normalizedSearch)
          );

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesType =
        typeFilter === "all" || item.announcement_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [announcements, search, statusFilter, typeFilter]);

  const stats = useMemo(
    () => ({
      total: announcements.length,
      published: announcements.filter((item) => item.status === "published")
        .length,
      scheduled: announcements.filter((item) => item.status === "scheduled")
        .length,
      reads: announcements.reduce(
        (sum, item) => sum + (item.read_count || 0),
        0
      ),
    }),
    [announcements]
  );

  function showMessage(message) {
    setSuccess(message);
    setError("");

    window.setTimeout(() => {
      setSuccess("");
    }, 3500);
  }

  async function handleFormSubmit(payload) {
    try {
      setSaving(true);
      setError("");

      if (editingAnnouncement?.id) {
        await updateAnnouncement(editingAnnouncement.id, payload);
        showMessage("Broadcast updated successfully.");
      } else {
        await createAnnouncement(payload);
        showMessage("Broadcast created successfully.");
      }

      setShowForm(false);
      setEditingAnnouncement(null);
      await loadData(true);
    } catch (err) {
      console.error("Announcement save failed:", err);
      setError(err.message || "Unable to save announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleEdit(item) {
    try {
      setError("");
      const data = await getAnnouncementById(item.id);
      setEditingAnnouncement(data);
      setShowForm(true);
    } catch (err) {
      setError(err.message || "Unable to open announcement.");
    }
  }

  async function handlePublish(item) {
    const confirmed = window.confirm(`Publish "${item.title}" now?`);
    if (!confirmed) return;

    try {
      setActionId(item.id);
      setError("");

      await publishAnnouncement(item.id);
      showMessage("Announcement published.");
      await loadData(true);
    } catch (err) {
      setError(err.message || "Unable to publish announcement.");
    } finally {
      setActionId(null);
    }
  }

  async function handleArchive(item) {
    const confirmed = window.confirm(`Archive "${item.title}"?`);
    if (!confirmed) return;

    try {
      setActionId(item.id);
      setError("");

      await archiveAnnouncement(item.id);
      showMessage("Announcement archived.");
      await loadData(true);
    } catch (err) {
      setError(err.message || "Unable to archive announcement.");
    } finally {
      setActionId(null);
    }
  }

  function openCreateForm() {
    setEditingAnnouncement(null);
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingAnnouncement(null);
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* COMPACT BROADCAST ACTION STRIP */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs sm:px-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-500/25">
            <Sparkles size={11} />
            <span>BROADCAST HUB</span>
          </span>
          <span className="hidden text-xs text-slate-500 sm:inline">
            Send updates to all or targeted businesses
          </span>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-teal-500 active:scale-95"
        >
          <Plus size={15} strokeWidth={2.4} />
          <span>New Broadcast</span>
        </button>
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700"
        >
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {/* INTERACTIVE KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 sm:gap-3">
        <KpiCard
          title="Total Broadcasts"
          value={stats.total}
          description="All announcement records"
          icon={FileText}
          featured
          loading={loading}
          onClick={() => setStatusFilter("all")}
        />

        <KpiCard
          title="Published"
          value={stats.published}
          description="Live to businesses"
          icon={Megaphone}
          accent="emerald"
          loading={loading}
          active={statusFilter === "published"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "published" ? "all" : "published"
            )
          }
        />

        <KpiCard
          title="Scheduled"
          value={stats.scheduled}
          description="Queued for publish"
          icon={CalendarClock}
          accent="violet"
          loading={loading}
          active={statusFilter === "scheduled"}
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "scheduled" ? "all" : "scheduled"
            )
          }
        />

        <KpiCard
          title="Read Receipts"
          value={stats.reads}
          description="Total verified views"
          icon={Eye}
          accent="teal"
          loading={loading}
          onClick={() => setStatusFilter("all")}
        />
      </div>

      {/* FILTER BAR & BROADCAST FEED */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="space-y-2.5 border-b border-slate-100 p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-2.5">
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={amritStaticT("Search title or message...")}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 sm:text-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label={amritStaticT("Filter by status")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {amritStaticT(status.label)}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label={amritStaticT("Filter by type")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              <option value="all">{amritStaticT("All Categories")}</option>
              {TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3].map((row) => (
              <div key={row} className="space-y-2 py-3 first:pt-0 last:pb-0">
                <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
                <div className="h-3 w-full max-w-md animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#090D16] text-emerald-400">
              <Megaphone size={22} />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">
              No broadcasts found
            </p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
              Create your first platform announcement or adjust active filters.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm"
            >
              <Plus size={14} />
              <span>Create Broadcast</span>
            </button>
          </div>
        ) : (
          <>
            {/* MOBILE COMPACT BROADCAST CARDS (< md) */}
            <ResponsiveOnly at="md" wide={false}>{()=>(<div data-jv-motion-list="true" className="divide-y divide-slate-100 md:hidden">
              {filteredAnnouncements.map((item) => {
                const thumbUrl =
                  item.image_url || item.imageUrl || item.banner_url;
                return (
                  <div key={item.id} className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TypeBadge type={item.announcement_type} />
                        <StatusBadge status={item.status} />
                      </div>

                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-600">
                        <Eye size={12} className="text-emerald-600" />
                        {item.read_count}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      {thumbUrl && (
                        <img
                          src={thumbUrl}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                          {item.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <Building2 size={11} className="text-slate-400" />
                          {item.audience_type === "all"
                            ? "All Businesses"
                            : `${item.target_count} Selected`}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={10} />
                          {formatCompactDate(item.publish_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          disabled={actionId === item.id}
                          aria-label={amritStaticT("Edit")}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-700 hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
                        >
                          <Pencil size={13} />
                        </button>

                        {item.status !== "published" &&
                          item.status !== "archived" && (
                            <button
                              type="button"
                              onClick={() => handlePublish(item)}
                              disabled={actionId === item.id}
                              aria-label={amritStaticT("Publish")}
                              className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              <Send size={13} />
                            </button>
                          )}

                        {item.status !== "archived" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(item)}
                            disabled={actionId === item.id}
                            aria-label={amritStaticT("Archive")}
                            className="rounded-lg bg-amber-50 p-1.5 text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <Archive size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP TABLE (>= md) */}
            <ResponsiveOnly at="md" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">{amritStaticT("Broadcast")}</th>
                    <th className="px-5 py-3">{amritStaticT("Category")}</th>
                    <th className="px-5 py-3">{amritStaticT("Audience")}</th>
                    <th className="px-5 py-3">{amritStaticT("Status")}</th>
                    <th className="px-5 py-3">{amritStaticT("Publish / Expiry")}</th>
                    <th className="px-5 py-3">{amritStaticT("Reads")}</th>
                    <th className="px-5 py-3 text-right">{amritStaticT("Actions")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredAnnouncements.map((item) => {
                    const thumbUrl =
                      item.image_url || item.imageUrl || item.banner_url;
                    return (
                      <tr
                        key={item.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="max-w-[320px] px-5 py-3.5">
                          <div className="flex items-start gap-3">
                            {thumbUrl && (
                              <img
                                src={thumbUrl}
                                alt=""
                                className="h-11 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-bold text-slate-900">
                                {item.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                                {item.message}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <TypeBadge type={item.announcement_type} />
                        </td>

                        <td className="px-5 py-3.5">
                          <p className="text-xs font-semibold text-slate-800">
                            {item.audience_type === "all"
                              ? "All Businesses"
                              : "Selected Businesses"}
                          </p>

                          {item.audience_type === "selected" && (
                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                              {item.target_count}{" " + amritStaticT("selected")}</p>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          <StatusBadge status={item.status} />
                        </td>

                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          <p>{formatDate(item.publish_at)}</p>
                          {item.expires_at && (
                            <p className="mt-0.5 text-[10.5px] text-amber-700">
                              Until {formatCompactDate(item.expires_at)}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {item.read_count}
                          </span>
                          <span className="ml-1 text-[11px] text-slate-400">
                            views
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              title={amritStaticT("Edit")}
                              onClick={() => handleEdit(item)}
                              disabled={actionId === item.id}
                              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-emerald-700 disabled:opacity-50"
                            >
                              <Pencil size={15} />
                            </button>

                            {item.status !== "published" &&
                              item.status !== "archived" && (
                                <button
                                  type="button"
                                  title={amritStaticT("Publish now")}
                                  onClick={() => handlePublish(item)}
                                  disabled={actionId === item.id}
                                  className="rounded-lg p-2 text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50"
                                >
                                  <Send size={15} />
                                </button>
                              )}

                            {item.status !== "archived" && (
                              <button
                                type="button"
                                title={amritStaticT("Archive")}
                                onClick={() => handleArchive(item)}
                                disabled={actionId === item.id}
                                className="rounded-lg p-2 text-amber-700 transition hover:bg-amber-50 disabled:opacity-50"
                              >
                                <Archive size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>
          </>
        )}

        <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-[11px] font-medium text-slate-500">{amritStaticT("Showing")}{" "}
          <strong className="font-mono text-slate-800">
            {filteredAnnouncements.length}
          </strong>{" "}{amritStaticT("of")}{" "}
          <strong className="font-mono text-slate-800">
            {announcements.length}
          </strong>{" "}
          broadcasts
        </div>
      </section>

      {showForm && (
        <AnnouncementForm
          initialData={editingAnnouncement}
          businesses={businesses}
          saving={saving}
          onClose={closeForm}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
}

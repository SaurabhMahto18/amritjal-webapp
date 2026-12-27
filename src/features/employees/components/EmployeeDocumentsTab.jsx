import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FileText,
  Upload,
  Trash2,
  Download,
  CheckCircle2,
  RotateCcw,
  FileImage,
  File,
  FolderOpen,
  Plus,
  Search,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";

import { employeeService } from "../services/employeeService";
import { Empty, ErrorText, StatusPill, dateLabel } from "./shared";

const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

const DOCUMENT_TYPES = [
  { value: "identity", label: "Identity Proof", short: "Identity" },
  { value: "address_proof", label: "Address Proof", short: "Address" },
  { value: "photo", label: "Employee Photo", short: "Photo" },
  { value: "agreement", label: "Agreement", short: "Agreement" },
  { value: "other", label: "Other Document", short: "Other" },
];

const initial = () => ({
  document_type: "identity",
  title: "",
});

function formatSize(bytes) {
  const size = Number(bytes || 0);

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}

function FileIcon({ mimeType }) {
  if (mimeType?.startsWith("image/")) {
    return <FileImage size={18} />;
  }

  if (mimeType === "application/pdf") {
    return <FileText size={18} />;
  }

  return <File size={18} />;
}

export default function EmployeeDocumentsTab({ employee }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [rows, setRows] = useState([]);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(initial);
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");

  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const result = await employeeService.documents(employee.id);
      setRows(result || []);
    } catch (e) {
      setError(e);
    }
  }, [employee.id]);

  useEffect(() => {
    load();
  }, [load]);

  function change(key, value) {
    setForm((old) => ({
      ...old,
      [key]: value,
    }));
  }

  function resetForm() {
    setFile(null);
    setForm(initial());
  }

  async function upload(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!file) {
      setError("Please choose a document first.");
      return;
    }

    if (file.size <= 0) {
      setError("The selected file is empty.");
      return;
    }

    if (file.size > MAX_SIZE) {
      setError("File size must be 10 MB or less.");
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only PDF, JPG, PNG and WEBP files are allowed.");
      return;
    }

    setBusy(true);

    try {
      await employeeService.uploadDocument(employee.id, file, {
        document_type: form.document_type,
        title: form.title.trim() || file.name,
      });

      resetForm();
      setSuccess("Employee document uploaded successfully.");
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function openDocument(row) {
    setError("");

    try {
      if (!row.storage_path) {
        throw new Error("Document storage path is missing.");
      }

      const url = await employeeService.documentUrl(row.storage_path);
      const opened = window.open(url, "_blank", "noopener,noreferrer");

      if (!opened) {
        setSuccess("Document link generated. Allow pop-ups to open it.");
      }
    } catch (err) {
      setError(err);
    }
  }

  async function remove(row) {
    const confirmed = window.confirm(
      `Delete "${row.title || row.file_name || "this document"}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(row.id);
    setError("");
    setSuccess("");

    try {
      await employeeService.deleteDocument(row.id);
      setSuccess("Document deleted successfully.");
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setDeletingId(null);
    }
  }

  const totalSize = useMemo(
    () => rows.reduce((sum, row) => sum + Number(row.file_size || 0), 0),
    [rows]
  );

  const typeCounts = useMemo(
    () =>
      rows.reduce((acc, row) => {
        const key = row.document_type || "other";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
    [rows]
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();

    return rows.filter((r) => {
      if (typeFilter !== "all" && (r.document_type || "other") !== typeFilter) {
        return false;
      }

      if (!term) return true;

      return [r.title, r.file_name, r.document_type].some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(term)
      );
    });
  }, [rows, typeFilter, query]);

  return (
    <div className="space-y-3.5 pb-24 lg:pb-6">
      <ErrorText error={error} />

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label={amritStaticT("Dismiss")}
            className="text-emerald-600 hover:text-emerald-800"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2-COLUMN SPLIT WORKSPACE (MATCHING ALL EMPLOYEE TABS) */}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[330px_1fr] lg:gap-4">
        {/* LEFT COLUMN: LIGHT GREY VAULT OVERVIEW + CATEGORY BREAKDOWN */}
        <aside className="space-y-3">
          {/* Light Grey Overview Card */}
          <section className="rounded-2xl border border-slate-200/90 bg-slate-100/90 p-4 text-slate-900 shadow-2xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Private Document Vault
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight text-slate-900">
                  {rows.length}{" "}
                  <span className="text-sm font-semibold text-slate-400">
                    {rows.length === 1 ? "file" : "files"}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Storage used:{" "}
                  <strong className="font-bold text-slate-700">
                    {formatSize(totalSize)}
                  </strong>
                </p>
              </div>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-2xs ring-1 ring-slate-200/80">
                <FolderOpen size={16} />
              </span>
            </div>

            {/* Direct Upload CTA */}
            <div className="mt-3.5 border-t border-slate-200/80 pt-3">
              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                  setModalOpen(true);
                }}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
              >
                <Upload size={14} />
                <span>{amritStaticT("Upload Document")}</span>
              </button>
            </div>
          </section>

          {/* Compact Category Breakdown */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
            <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">{amritStaticT("Document Categories")}</h3>
              <span className="text-[11px] font-semibold text-slate-400">
                Max 10 MB
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              {DOCUMENT_TYPES.map((item) => (
                <div
                  key={item.value}
                  className="flex items-center justify-between"
                >
                  <dt className="text-slate-500">{item.label}</dt>
                  <dd className="font-bold tabular-nums text-slate-800">
                    {typeCounts[item.value] || 0}
                  </dd>
                </div>
              ))}

              <div className="flex items-center justify-between rounded-xl bg-[#faf8f5] px-2.5 py-2 font-bold">
                <dt className="text-slate-700">Total Storage</dt>
                <dd className="tabular-nums text-indigo-600">
                  {formatSize(totalSize)}
                </dd>
              </div>
            </dl>
          </section>
        </aside>

        {/* RIGHT COLUMN: DOCUMENT LIBRARY */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          {/* Category Filter Pills + Search */}
          <div className="flex flex-col gap-2.5 border-b border-slate-100 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`h-8 shrink-0 rounded-xl px-3 text-xs font-semibold transition ${
                  typeFilter === "all"
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >{amritStaticT("All")}</button>

              {DOCUMENT_TYPES.map((item) => {
                const active = typeFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTypeFilter(item.value)}
                    className={`h-8 shrink-0 rounded-xl px-2.5 text-xs font-semibold transition ${
                      active
                        ? "bg-indigo-600 text-white shadow-2xs"
                        : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {item.short}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-0 sm:w-52">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={amritStaticT("Search title or file...")}
                aria-label={amritStaticT("Search documents")}
                className="h-8 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 pl-8 pr-7 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={amritStaticT("Clear search")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Document List */}
          {filtered.length ? (
            <div className="divide-y divide-slate-100">
              {filtered.map((row) => (
                <article
                  key={row.id}
                  className="flex min-w-0 items-center gap-3 px-3.5 py-3 transition hover:bg-[#faf8f5]/60 sm:px-4"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <FileIcon mimeType={row.mime_type} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {row.title || row.file_name || "Employee document"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {row.file_name || "Document"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <StatusPill value={row.document_type || "other"} />
                      <span>{dateLabel(row.created_at?.slice(0, 10))}</span>
                      {row.file_size ? (
                        <span>· {formatSize(row.file_size)}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openDocument(row)}
                      title={amritStaticT("Open / Download")}
                      aria-label={`Open ${row.file_name || "document"}`}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200/90 bg-white px-2.5 text-xs font-semibold text-indigo-600 shadow-2xs transition hover:bg-indigo-50"
                    >
                      <Download size={13} />
                      <span className="hidden sm:inline">{amritStaticT("Open")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy || deletingId === row.id}
                      onClick={() => remove(row)}
                      title={amritStaticT("Delete document")}
                      aria-label={`Delete ${row.file_name || "document"}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      {deletingId === row.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="p-6">
              {rows.length === 0 ? (
                <div className="py-6 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#faf8f5] text-slate-400">
                    <FolderOpen size={20} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    No documents yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Upload identity proof, address proof, photo, or agreement.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setModalOpen(true);
                    }}
                    className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-indigo-700"
                  >
                    <Upload size={13} />
                    <span>Upload first document</span>
                  </button>
                </div>
              ) : (
                <Empty>No documents match this filter.</Empty>
              )}
            </div>
          )}
        </section>
      </div>

      {/* FLOATING UPLOAD ACTION (MOBILE) */}
      <button
        type="button"
        onClick={() => {
          setError("");
          setSuccess("");
          setModalOpen(true);
        }}
        className="fixed bottom-20 right-4 z-30 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-95 lg:hidden"
      >
        <Plus size={16} />
        <span>Upload</span>
      </button>

      {/* UPLOAD MODAL / MOBILE BOTTOM SHEET */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-[#161822]/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) {
              setModalOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-document-title"
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200/80 bg-[#faf8f5] shadow-2xl sm:rounded-2xl"
          >
            {/* Dark Slate Modal Header */}
            <header className="sticky top-0 z-10 flex items-center justify-between bg-[#161822] px-4 py-3 text-white sm:px-5">
              <div className="flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" />
                <div>
                  <h3
                    id="upload-document-title"
                    className="text-xs font-bold uppercase tracking-wider sm:text-sm"
                  >{amritStaticT("Upload Document")}</h3>
                  <p className="text-[10px] text-slate-400">
                    PDF or image · Maximum 10 MB
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => setModalOpen(false)}
                aria-label={amritStaticT("Close modal")}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </header>

            <form onSubmit={upload} className="space-y-3.5 p-4">
              <ErrorText error={error} />

              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div>
                  <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Document Category
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DOCUMENT_TYPES.map((item) => {
                      const active = form.document_type === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => change("document_type", item.value)}
                          className={`h-8 rounded-xl border px-3 text-xs font-semibold transition ${
                            active
                              ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                              : "border-slate-200/90 bg-[#faf8f5]/70 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Document Title{" "}
                    <span className="font-normal text-slate-400">{amritStaticT("(Optional)")}</span>
                  </span>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => change("title", e.target.value)}
                    placeholder={amritStaticT("e.g. Aadhaar Card Front")}
                    className="h-10 w-full rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:text-sm"
                  />
                </label>

                <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-[#faf8f5]/70 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40">
                  <Upload size={22} className="mx-auto text-indigo-600" />
                  <p className="mt-1.5 text-xs font-bold text-slate-800">
                    {file ? "Change selected file" : "Choose a document"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    PDF, JPG, JPEG, PNG or WEBP · Maximum 10 MB
                  </p>
                  <input
                    type="file"
                    required={!file}
                    accept={ACCEPT}
                    onChange={(e) => {
                      setFile(e.target.files?.[0] || null);
                      setError("");
                    }}
                    className="sr-only"
                  />
                </label>

                {file && (
                  <div className="flex items-center gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-2.5">
                    <div className="rounded-lg bg-white p-2 text-indigo-600 shadow-2xs">
                      <FileIcon mimeType={file.type} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {file.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {formatSize(file.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setFile(null)}
                      aria-label={amritStaticT("Remove selected file")}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetForm}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw size={14} />
                  <span>{amritStaticT("Reset")}</span>
                </button>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>{busy ? "Uploading..." : amritStaticT("Upload Document")}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

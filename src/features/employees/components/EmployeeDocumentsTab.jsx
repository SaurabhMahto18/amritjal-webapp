
import { useCallback, useEffect, useState } from "react";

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
} from "lucide-react";

import { employeeService } from "../services/employeeService";

import {
  ErrorText,
  LoadingButton,
  StatusPill,
  dateLabel,
} from "./shared";

const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp";

const documentTypes = [
  { value: "identity", label: "Identity Proof" },
  { value: "address_proof", label: "Address Proof" },
  { value: "photo", label: "Employee Photo" },
  { value: "agreement", label: "Agreement" },
  { value: "other", label: "Other Document" },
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
    return <FileImage size={22} />;
  }

  if (mimeType === "application/pdf") {
    return <FileText size={22} />;
  }

  return <File size={22} />;
}

export default function EmployeeDocumentsTab({ employee }) {
  const [rows, setRows] = useState([]);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(initial);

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
      await employeeService.uploadDocument(
        employee.id,
        file,
        {
          document_type: form.document_type,
          title: form.title.trim() || file.name,
        }
      );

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
      // Service expects storage_path, not file_path
      if (!row.storage_path) {
        throw new Error("Document storage path is missing.");
      }

      const url = await employeeService.documentUrl(
        row.storage_path
      );

      // Open the signed private-storage URL
      const opened = window.open(
        url,
        "_blank",
        "noopener,noreferrer"
      );

      if (!opened) {
        setSuccess("Document link generated. Allow pop-ups to open it.");
      }
    } catch (err) {
      setError(err);
    }
  }

  async function remove(row) {
    const confirmed = window.confirm(
      `Delete "${row.file_name || "this document"}"? This cannot be undone.`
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

  const totalSize = rows.reduce(
    (sum, row) => sum + Number(row.file_size || 0),
    0
  );


  return (
    <div className="space-y-3 pb-24 sm:space-y-4 sm:pb-0">
      <ErrorText error={error} />
      {success && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 size={16} /> {success}
        </div>
      )}

      {/* Compact document overview */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
            <FolderOpen size={15} className="text-cyan-700" /> Documents
          </div>
          <p className="mt-1 text-xl font-bold text-slate-900">{rows.length}</p>
          <p className="text-[10px] text-slate-400">Files stored</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
            <FileText size={15} className="text-cyan-700" /> Storage used
          </div>
          <p className="mt-1 text-xl font-bold text-slate-900">{formatSize(totalSize)}</p>
          <p className="text-[10px] text-slate-400">Total file size</p>
        </div>
        
      </section>

      {/* App-style document library */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-3 py-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">My Documents</h3>
            <p className="mt-0.5 text-[10px] text-slate-500">{rows.length} saved document{rows.length === 1 ? "" : "s"}</p>
          </div>
          <span className="rounded-lg bg-cyan-50 px-2.5 py-1 text-[10px] font-semibold text-cyan-800">Private files</span>
        </div>

        {rows.length ? (
          <div className="divide-y divide-slate-100">
            {rows.map((row) => (
              <article key={row.id} className="flex min-w-0 items-center gap-3 px-3 py-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800">
                  <FileIcon mimeType={row.mime_type} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900">{row.title || row.file_name || "Employee document"}</p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-500">{row.file_name || "Document"}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                    <StatusPill value={row.document_type || "other"} />
                    <span>{dateLabel(row.created_at?.slice(0, 10))}</span>
                    {row.file_size ? <span>· {formatSize(row.file_size)}</span> : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => openDocument(row)} title="Open / Download" aria-label={`Open ${row.file_name || "document"}`} className="rounded-lg bg-cyan-50 p-2 text-cyan-800 hover:bg-cyan-100">
                    <Download size={16} />
                  </button>
                  <button type="button" disabled={busy || deletingId === row.id} onClick={() => remove(row)} title="Delete document" aria-label={`Delete ${row.file_name || "document"}`} className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 disabled:opacity-50">
                    {deletingId === row.id ? <span className="text-[10px]">...</span> : <Trash2 size={16} />}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><FolderOpen size={22} /></div>
            <p className="mt-3 text-sm font-semibold text-slate-800">No documents yet</p>
            <p className="mt-1 text-xs text-slate-500">Upload identity proof, address proof, photo or agreement.</p>
            <button type="button" onClick={() => { setError(""); setSuccess(""); setModalOpen(true); }} className="mt-4 text-xs font-semibold text-cyan-700">Upload first document</button>
          </div>
        )}
      </section>

      {/* Floating upload action */}
      <button
        type="button"
        onClick={() => { setError(""); setSuccess(""); setModalOpen(true); }}
        className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-cyan-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-900/20 transition hover:bg-cyan-800 active:scale-95 sm:bottom-6 sm:right-6"
      >
        <Plus size={18} /> <span>Upload document</span>
      </button>

      {/* Upload modal / mobile bottom sheet */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setModalOpen(false); }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="upload-document-title" className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
              <div>
                <h3 id="upload-document-title" className="text-sm font-bold text-slate-900">Upload document</h3>
                <p className="mt-0.5 text-[10px] text-slate-500">PDF or image · Maximum 10 MB</p>
              </div>
              <button type="button" disabled={busy} onClick={() => setModalOpen(false)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100">Close</button>
            </div>

            <form onSubmit={upload} className="space-y-4 p-4">
              <ErrorText error={error} />
              <label className="block text-xs font-semibold text-slate-700">
                Document category
                <select value={form.document_type} onChange={(e) => change("document_type", e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100">
                  {documentTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Document title <span className="font-normal text-slate-400">(optional)</span>
                <input type="text" value={form.title} onChange={(e) => change("title", e.target.value)} placeholder="e.g. Aadhaar Card Front" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100" />
              </label>

              <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-cyan-400 hover:bg-cyan-50/40">
                <Upload size={24} className="mx-auto text-cyan-700" />
                <p className="mt-2 text-xs font-bold text-slate-800">{file ? "Change selected file" : "Choose a document"}</p>
                <p className="mt-1 text-[10px] text-slate-500">PDF, JPG, JPEG, PNG or WEBP · Maximum 10 MB</p>
                <input type="file" required={!file} accept={ACCEPT} onChange={(e) => { setFile(e.target.files?.[0] || null); setError(""); }} className="sr-only" />
              </label>

              {file && (
                <div className="flex items-center gap-3 rounded-xl border border-cyan-100 bg-cyan-50 p-3">
                  <div className="rounded-lg bg-white p-2 text-cyan-700"><FileIcon mimeType={file.type} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">{file.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{formatSize(file.size)}</p>
                  </div>
                  <button type="button" disabled={busy} onClick={() => setFile(null)} aria-label="Remove selected file" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button>
                </div>
              )}

              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <button type="button" disabled={busy} onClick={resetForm} className="flex-1 rounded-xl border border-slate-300 px-3 py-3 text-xs font-semibold text-slate-700 disabled:opacity-50"><RotateCcw size={14} className="mr-1 inline" /> Reset</button>
                <div className="flex-1"><LoadingButton busy={busy}><Upload size={15} /> Upload document</LoadingButton></div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

import ResponsiveOnly from "../../../components/common/ResponsiveOnly";
import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  FileSpreadsheet,
  FileJson,
  Download,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Users,
  Info,
  X,
  ShieldCheck,
  RefreshCw,
  UserRound,
  Phone,
  MapPin,
  FileCheck2,
  Sparkles,
  Search,
  CheckSquare,
  Square,
  Table2,
  SlidersHorizontal,
} from "lucide-react";
import { useCustomers } from "../hooks/useCustomers";

const CSV_SCHEMA_COLUMNS = [
  {
    key: "name",
    label: "name",
    required: true,
    sample: "Ravi Kumar",
    desc: "Customer full name",
  },
  {
    key: "phone",
    label: "phone",
    required: false,
    sample: "9876543210",
    desc: "10-digit mobile no.",
  },
  {
    key: "area",
    label: "area",
    required: false,
    sample: "Boring Road",
    desc: "Delivery area / zone",
  },
  {
    key: "payment_reminder",
    label: "payment_reminder",
    required: false,
    sample: "Monthly",
    desc: "Daily / Weekly / Monthly",
  },
  {
    key: "customer_group",
    label: "customer_group",
    required: false,
    sample: "General",
    desc: "Group name (default General)",
  },
  {
    key: "opening_balance",
    label: "opening_balance",
    required: false,
    sample: "0",
    desc: "Previous due (₹)",
  },
  {
    key: "security_deposit",
    label: "security_deposit",
    required: false,
    sample: "200",
    desc: "Jar deposit (₹)",
  },
  {
    key: "notes",
    label: "notes",
    required: false,
    sample: "2 jars daily",
    desc: "Optional remarks",
  },
];

function downloadTemplate() {
  const headers = CSV_SCHEMA_COLUMNS.map((col) => col.label);

  const sampleRows = [
    [
      "Ravi Kumar",
      "9876543210",
      "Boring Road",
      "Monthly",
      "General",
      "0",
      "200",
      "2 jars daily",
    ],
    [
      "Priya Sharma",
      "9123456780",
      "Kankarbagh",
      "Weekly",
      "General",
      "150",
      "200",
      "Morning delivery",
    ],
  ];

  const csv = [headers, ...sampleRows]
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
    )
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = "amrit-jal-customer-import-template.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}


function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function StepPill({ stepNumber, title, subtitle, active, completed, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`flex min-w-0 items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-all ${
        active
          ? "border-indigo-400/60 bg-white/15 text-white shadow-xs"
          : completed
            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15"
            : "border-white/10 bg-white/[0.04] text-slate-400"
      } ${onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      <div
        className={`flex size-7.5 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold transition-all sm:size-8 ${
          completed
            ? "bg-emerald-500 text-white"
            : active
              ? "bg-indigo-500 text-white ring-2 ring-indigo-300/50"
              : "bg-white/10 text-slate-300"
        }`}
      >
        {completed ? <CheckCircle2 size={15} /> : stepNumber}
      </div>

      <div className="min-w-0">
        <p className="truncate text-[11px] font-extrabold leading-tight sm:text-xs">
          {title}
        </p>
        <p className="mt-0.5 hidden truncate text-[10px] opacity-75 sm:block">
          {subtitle}
        </p>
      </div>
    </button>
  );
}

function SelectableCustomerCard({ row, selected, onToggle }) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  return (
    <div
      onClick={onToggle}
      role="checkbox"
      aria-checked={selected}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onToggle();
        }
      }}
      className={`cursor-pointer rounded-2xl border p-3.5 transition-all ${
        selected
          ? "border-indigo-300 bg-white shadow-2xs ring-1 ring-indigo-500/15"
          : "border-[#E6E4DD] bg-[#FAF9F5]/60 opacity-65"
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex size-6 shrink-0 items-center justify-center rounded-lg transition ${
              selected
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-transparent"
            }`}
          >
            <CheckCircle2 size={14} />
          </span>

          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
            <UserRound size={16} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-extrabold text-[#20223A]">
              {row.name || "Unnamed customer"}
            </h3>
            <p className="mt-0.5 text-[10px] font-semibold text-slate-400 tabular-nums">
              Row #{row._rowNumber}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
            selected
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
              : "bg-slate-200/80 text-slate-600"
          }`}
        >
          {selected ? amritStaticT("Selected") : "Deselected"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <Phone size={10} />
            <span>{amritStaticT("Mobile")}</span>
          </div>
          <p className="mt-0.5 truncate text-xs font-bold text-[#20223A] tabular-nums">
            {row.phone || "—"}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <MapPin size={10} />
            <span>{amritStaticT("Area")}</span>
          </div>
          <p className="mt-0.5 truncate text-xs font-bold text-[#20223A]">
            {row.area || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2">
          <p className="text-[10px] font-semibold text-slate-400">{amritStaticT("Jar Rate")}</p>
          <p className="mt-0.5 text-xs font-extrabold text-[#20223A] tabular-nums">
            {formatMoney(row.jarRate)}
          </p>
        </div>

        <div className="rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2">
          <p className="text-[10px] font-semibold text-slate-400">
            Opening Due / Dep.
          </p>
          <p className="mt-0.5 truncate text-xs font-extrabold text-indigo-800 tabular-nums">
            {formatMoney(row.openingBalance)} / {formatMoney(row.securityDeposit)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function BulkCustomerImportPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const { importCustomers, refresh } = useCustomers({
    includeArchived: true,
  });

  // Step 1: upload | Step 2: review & deselect | Step 3: result
  const [step, setStep] = useState(1);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [selectedRowNumbers, setSelectedRowNumbers] = useState(() => new Set());
  const [reviewSearch, setReviewSearch] = useState("");
  const [selectionFilter, setSelectionFilter] = useState("all"); // all | selected | deselected

  const [parseError, setParseError] = useState("");
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState(null);
  const [refreshWarning, setRefreshWarning] = useState("");

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Bulk Customer Import | JalVyapar";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedRowNumbers.has(row._rowNumber)),
    [rows, selectedRowNumbers]
  );

  const filteredReviewRows = useMemo(() => {
    const q = reviewSearch.trim().toLowerCase();

    return rows.filter((row) => {
      const isSelected = selectedRowNumbers.has(row._rowNumber);
      if (selectionFilter === "selected" && !isSelected) return false;
      if (selectionFilter === "deselected" && isSelected) return false;

      if (!q) return true;

      return [row.name, row.phone, row.area, row.customerGroup, row.shift]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [rows, selectedRowNumbers, reviewSearch, selectionFilter]);

  function toggleRowSelection(rowNumber) {
    setSelectedRowNumbers((prev) => {
      const next = new Set(prev);
      if (next.has(rowNumber)) {
        next.delete(rowNumber);
      } else {
        next.add(rowNumber);
      }
      return next;
    });
  }

  function selectAllFiltered() {
    setSelectedRowNumbers((prev) => {
      const next = new Set(prev);
      filteredReviewRows.forEach((row) => next.add(row._rowNumber));
      return next;
    });
  }

  function deselectAllFiltered() {
    setSelectedRowNumbers((prev) => {
      const next = new Set(prev);
      filteredReviewRows.forEach((row) => next.delete(row._rowNumber));
      return next;
    });
  }

  async function handleFile(file) {
    if (!file) return;

    setParseError("");
    setRefreshWarning("");
    setResult(null);
    setRows([]);
    setFileName(file.name);

    try {
      if (file.size === 0) {
        throw new Error("Selected file is empty.");
      }

      if (file.size > 10 * 1024 * 1024) {
        throw new Error("File size must be 10 MB or less.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase();

      if (!["csv", "json"].includes(extension)) {
        throw new Error("Only CSV and JSON files are supported.");
      }

      const content = await file.text();
      const parsedRows =
        extension === "csv" ? parseCSV(content) : parseJSON(content);

      if (!parsedRows.length) {
        throw new Error("No customer records found.");
      }

      setRows(parsedRows);
      setSelectedRowNumbers(new Set(parsedRows.map((r) => r._rowNumber)));
      setReviewSearch("");
      setSelectionFilter("all");
      // Move automatically to Step 2 (Review & Deselect Page)
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Customer file selection error:", error);
      setParseError(error?.message || "Unable to read file.");
    }
  }

  function clearFile() {
    if (busy) return;

    setFileName("");
    setRows([]);
    setSelectedRowNumbers(new Set());
    setReviewSearch("");
    setSelectionFilter("all");
    setParseError("");
    setResult(null);
    setRefreshWarning("");
    setStep(1);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  async function handleImport() {
    if (!selectedRows.length || busy) return;

    setBusy(true);
    setParseError("");
    setRefreshWarning("");

    try {
      const summary = await importCustomers(selectedRows);

      setResult({
        inserted: Number(summary?.inserted ?? 0),
        skipped: Number(summary?.skipped ?? 0),
        invalid: Number(summary?.invalid ?? 0),
        deselectedCount: rows.length - selectedRows.length,
        blocked: Boolean(summary?.blocked),
        blockReason: summary?.blockReason || "",
        skippedRows: Array.isArray(summary?.skippedRows)
          ? summary.skippedRows
          : [],
        invalidRows: Array.isArray(summary?.invalidRows)
          ? summary.invalidRows
          : [],
      });

      setStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });

      try {
        await refresh();
      } catch {
        setRefreshWarning(
          "Import completed, but the customer list could not refresh. Reload the page to see the latest records."
        );
      }
    } catch (error) {
      setParseError(error?.message || "Customer import failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleFileDrop(event) {
    event.preventDefault();
    setIsDragging(false);

    if (busy) return;

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      void handleFile(file);
    }
  }

  return (
    <main
      className={`min-h-screen bg-[#FAF9F5] px-2.5 py-3 font-sans text-[#20223A] antialiased sm:px-5 sm:py-5 lg:px-8 ${
        step === 2 ? "pb-28 sm:pb-10" : "pb-8"
      }`}
    >
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-5">
        {/* TOP NAVIGATION */}
        <nav
          aria-label={amritStaticT("Breadcrumb")}
          className="flex items-center justify-between gap-3"
        >
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              disabled={busy}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95 sm:text-sm"
            >
              <ArrowLeft
                size={15}
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>Change File (Step 1)</span>
            </button>
          ) : (
            <Link
              to="/customers"
              className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95 sm:text-sm"
            >
              <ArrowLeft
                size={15}
                className="transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>Back to Customers</span>
            </Link>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1 text-[11px] font-semibold text-slate-500">
            <ShieldCheck size={14} className="text-indigo-600" />{amritStaticT("Step") + " "}{step} of 3
          </span>
        </nav>

        {/* EXECUTIVE WIZARD HEADER */}
        <header className="relative overflow-hidden rounded-[22px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:rounded-[26px] sm:p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-emerald-500/10 blur-2xl" />

          <div className="relative">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200 sm:size-12">
                <Users size={22} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                    <Sparkles size={10} />
                    Customer Import Wizard
                  </span>
                  {fileName && (
                    <span className="max-w-[200px] truncate rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {fileName}
                    </span>
                  )}
                </div>

                <h1 className="mt-1.5 text-lg font-extrabold tracking-tight text-white sm:text-2xl">
                  {step === 1
                    ? amritStaticT("Upload Customer Sheet")
                    : step === 2
                      ? amritStaticT("Review & Select Customers")
                      : amritStaticT("Import Summary Report")}
                </h1>

                <p className="mt-1 max-w-2xl text-[11px] leading-4 text-slate-300 sm:text-xs">
                  {step === 1
                    ? "Download our clean CSV format or upload your existing customer CSV/JSON file."
                    : step === 2
                      ? "Deselect any customers you don't want to import before confirming."
                      : "Review imported, skipped, and deselected customer records."}
                </p>
              </div>
            </div>

            {/* 3-STEP INTERACTIVE STEPPER */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
              <StepPill
                stepNumber="1"
                title="CSV Format & Upload"
                subtitle="Choose CSV or JSON"
                active={step === 1}
                completed={step > 1}
                onClick={step === 2 && !busy ? () => setStep(1) : undefined}
              />

              <StepPill
                stepNumber="2"
                title="Review & Deselect"
                subtitle={
                  rows.length
                    ? `${selectedRows.length}/${rows.length} selected`
                    : "Filter records"
                }
                active={step === 2}
                completed={step > 2}
                onClick={
                  rows.length > 0 && step === 1 && !busy
                    ? () => setStep(2)
                    : undefined
                }
              />

              <StepPill
                stepNumber="3"
                title="Import Result"
                subtitle="Final summary"
                active={step === 3}
                completed={Boolean(result && !result.blocked)}
              />
            </div>
          </div>
        </header>

        {/* =======================================================
            STEP 1: REDESIGNED CSV FORMAT STUDIO & FILE UPLOADER
        ======================================================= */}
        {step === 1 && (
          <div className="space-y-4 sm:space-y-5">
            {/* UPLOAD CARD */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                    <Upload size={17} />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold tracking-tight text-[#20223A] sm:text-base">{amritStaticT("Upload Customer File")}</h2>
                    <p className="text-[11px] text-slate-500">
                      Next step lets you preview and deselect rows before importing
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[10.5px] font-bold text-emerald-800 ring-1 ring-emerald-200/70">
                    <FileSpreadsheet size={12} /> .CSV
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[10.5px] font-bold text-amber-800 ring-1 ring-amber-200/70">
                    <FileJson size={12} /> .JSON
                  </span>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.json"
                  className="hidden"
                  onChange={async (event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) {
                      await handleFile(file);
                    }
                    event.currentTarget.value = "";
                  }}
                />

                {/* DRAG & DROP BOX */}
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!busy) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  className={`rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-all duration-200 sm:px-8 sm:py-10 ${
                    isDragging
                      ? "scale-[0.995] border-indigo-500 bg-indigo-50/80"
                      : "border-indigo-200/80 bg-[#FAF9F5]/80 hover:border-indigo-400 hover:bg-[#EEF0FF]/35"
                  }`}
                >
                  <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-700 shadow-xs">
                    <Upload size={25} />
                  </div>

                  <h3 className="mt-3.5 text-sm font-extrabold text-[#20223A] sm:text-base">
                    {isDragging
                      ? amritStaticT("Drop your file here")
                      : amritStaticT("Drag & drop your CSV or JSON file")}
                  </h3>

                  <p className="mx-auto mt-1 max-w-md text-[11px] leading-5 text-slate-500 sm:text-xs">
                    After selecting a file, you will move to{" "}
                    <strong className="text-[#20223A]">Step 2</strong> where you
                    can review every row and uncheck customers you want to skip.
                  </p>

                  <div className="mt-4 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={busy}
                      className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 sm:w-auto sm:text-sm"
                    >
                      <Upload size={16} />
                      <span>Select File to Review</span>
                    </button>

                    {rows.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-bold text-emerald-800 transition hover:bg-emerald-600 hover:text-white sm:w-auto"
                      >
                        <span>Continue with {rows.length} rows</span>
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {parseError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs font-medium text-rose-900 sm:text-sm"
                  >
                    <AlertCircle
                      size={18}
                      className="mt-0.5 shrink-0 text-rose-600"
                    />
                    <p className="min-w-0 leading-5">{parseError}</p>
                  </div>
                )}
              </div>
            </section>

            {/* REDESIGNED CSV FORMAT STUDIO */}
            <section className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1EFEA] bg-gradient-to-r from-[#20223A] via-[#272B49] to-[#1D2038] px-4 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/15">
                    <Table2 size={18} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-extrabold tracking-tight text-white sm:text-base">{amritStaticT("Recommended CSV Format")}</h2>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9.5px] font-bold text-emerald-300">
                        v2 Template
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      Only <strong className="text-white">name</strong> is mandatory — all other columns are optional
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="inline-flex h-9.5 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-extrabold text-[#121524] shadow-sm transition hover:bg-emerald-400 active:scale-95 sm:w-auto"
                >
                  <Download size={15} />
                  <span>Download Sample CSV</span>
                </button>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                {/* Column Guide Chips */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {CSV_SCHEMA_COLUMNS.map((col) => (
                    <div
                      key={col.key}
                      className={`rounded-xl border p-2.5 ${
                        col.required
                          ? "border-indigo-200 bg-indigo-50/60"
                          : "border-[#ECEAE2] bg-[#FAF9F5]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <code className="truncate font-mono text-[11px] font-extrabold text-[#20223A]">
                          {col.label}
                        </code>
                        <span
                          className={`rounded px-1.5 py-0.2 text-[8.5px] font-extrabold uppercase ${
                            col.required
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-200/80 text-slate-600"
                          }`}
                        >
                          {col.required ? "Req" : "Opt"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[10px] text-slate-500">
                        {col.desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live Spreadsheet Preview */}
                <div className="overflow-hidden rounded-2xl border border-[#E6E4DD]">
                  <div className="flex items-center justify-between border-b border-[#ECEAE2] bg-[#FAF9F5] px-3.5 py-2 text-[10.5px] font-bold text-slate-500">
                    <span>LIVE SPREADSHEET EXAMPLE</span>
                    <span className="font-mono text-indigo-700">UTF-8 CSV</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="border-b border-[#ECEAE2] bg-white font-mono text-[11px] font-extrabold text-indigo-900">
                        <tr>
                          {CSV_SCHEMA_COLUMNS.map((col) => (
                            <th key={col.key} className="whitespace-nowrap px-3.5 py-2.5">
                              {col.label}
                              {col.required && (
                                <span className="ml-0.5 text-rose-500">*</span>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-[#FAF9F5]/50 font-mono text-[11px] text-slate-700">
                        <tr>
                          {CSV_SCHEMA_COLUMNS.map((col) => (
                            <td key={col.key} className="whitespace-nowrap px-3.5 py-2">
                              {col.sample}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* =======================================================
            STEP 2: DEDICATED REVIEW & DESELECT PAGE BEFORE IMPORT
        ======================================================= */}
        {step === 2 && (
          <section
            aria-label={amritStaticT("Select and deselect customers before import")}
            className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
          >
            {/* Header & Selection Toolbar */}
            <div className="space-y-3.5 border-b border-[#F1EFEA] bg-gradient-to-r from-[#FAF9F5] via-white to-indigo-50/30 p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                    <SlidersHorizontal size={18} />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold tracking-tight text-[#20223A] sm:text-base">{amritStaticT("Review & Deselect Customers")}</h2>
                    <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
                      Uncheck any rows you want to exclude. Only{" "}
                      <strong className="text-indigo-700">
                        {selectedRows.length}{" " + amritStaticT("selected")}</strong>{" "}
                      customers will be imported.
                    </p>
                  </div>
                </div>

                {/* Live Selection Counter Badges */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800 ring-1 ring-emerald-200/80 tabular-nums">
                    {selectedRows.length}{" " + amritStaticT("Selected")}</span>
                  {rows.length - selectedRows.length > 0 && (
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-extrabold text-amber-800 ring-1 ring-amber-200/80 tabular-nums">
                      {rows.length - selectedRows.length} Deselected
                    </span>
                  )}
                </div>
              </div>

              {/* Search + Filter + Bulk Toggle Controls */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={reviewSearch}
                      onChange={(e) => setReviewSearch(e.target.value)}
                      placeholder={amritStaticT("Filter by name, phone, area...")}
                      className="h-9.5 w-full rounded-xl border border-[#E6E4DD] bg-white pl-8 pr-3 text-xs text-[#20223A] outline-none focus:border-indigo-500"
                    />
                  </div>

                  <select
                    value={selectionFilter}
                    onChange={(e) => setSelectionFilter(e.target.value)}
                    aria-label={amritStaticT("Filter by selection status")}
                    className="h-9.5 shrink-0 rounded-xl border border-[#E6E4DD] bg-white px-2.5 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                  >
                    <option value="all">All ({rows.length})</option>
                    <option value="selected">
                      Selected ({selectedRows.length})
                    </option>
                    <option value="deselected">
                      Deselected ({rows.length - selectedRows.length})
                    </option>
                  </select>
                </div>

                {/* Select All / Deselect All Buttons */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllFiltered}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                  >
                    <CheckSquare size={13} />
                    <span>Select All</span>
                  </button>

                  <button
                    type="button"
                    onClick={deselectAllFiltered}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Square size={13} />
                    <span>{amritStaticT("Deselect All")}</span>
                  </button>
                </div>
              </div>

              {parseError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-600" />
                  <p>{parseError}</p>
                </div>
              )}
            </div>

            {/* MOBILE SELECTABLE CARDS */}
            <ResponsiveOnly at="sm" wide={false}>{()=>(<div data-jv-motion-list="true" className="space-y-2.5 bg-[#FAF9F5] p-3 sm:hidden">
              {filteredReviewRows.length > 0 ? (
                filteredReviewRows.map((row) => (
                  <SelectableCustomerCard
                    key={row._rowNumber}
                    row={row}
                    selected={selectedRowNumbers.has(row._rowNumber)}
                    onToggle={() => toggleRowSelection(row._rowNumber)}
                  />
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-[#E6E4DD] bg-white p-8 text-center text-xs text-slate-500">
                  No customers match your current filter.
                </div>
              )}
            </div>)}</ResponsiveOnly>

            {/* DESKTOP SELECTABLE TABLE */}
            <ResponsiveOnly at="sm" wide={true}>{()=>(<div data-jv-motion-list="true" className="hidden max-h-[540px] overflow-auto sm:block">
              <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500 shadow-2xs">
                  <tr>
                    <th className="w-12 px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label={amritStaticT("Toggle all visible rows")}
                        checked={
                          filteredReviewRows.length > 0 &&
                          filteredReviewRows.every((r) =>
                            selectedRowNumbers.has(r._rowNumber)
                          )
                        }
                        onChange={(e) =>
                          e.target.checked
                            ? selectAllFiltered()
                            : deselectAllFiltered()
                        }
                        className="size-4 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </th>
                    <th className="px-3 py-3.5">{amritStaticT("Row")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Customer Name")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Mobile")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Area")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Jar Rate")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Opening Due")}</th>
                    <th className="px-4 py-3.5">{amritStaticT("Deposit")}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {filteredReviewRows.length > 0 ? (
                    filteredReviewRows.map((row) => {
                      const isSelected = selectedRowNumbers.has(row._rowNumber);
                      return (
                        <tr
                          key={row._rowNumber}
                          onClick={() => toggleRowSelection(row._rowNumber)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-white hover:bg-indigo-50/35"
                              : "bg-slate-50/80 text-slate-400 opacity-60 hover:opacity-85"
                          }`}
                        >
                          <td
                            className="px-4 py-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleRowSelection(row._rowNumber)}
                              aria-label={`Select ${row.name || `row ${row._rowNumber}`}`}
                              className="size-4 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                          </td>

                          <td className="px-3 py-3 text-xs font-semibold tabular-nums">
                            #{row._rowNumber}
                          </td>

                          <td className="max-w-52 px-4 py-3 font-bold text-[#20223A]">
                            <span className="block truncate">
                              {row.name || "—"}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-xs font-medium tabular-nums">
                            {row.phone || "—"}
                          </td>

                          <td className="px-4 py-3 text-xs">
                            {row.area || "—"}
                          </td>

                          <td className="px-4 py-3 text-xs font-bold tabular-nums">
                            {formatMoney(row.jarRate)}
                          </td>

                          <td className="px-4 py-3 text-xs font-bold tabular-nums">
                            {formatMoney(row.openingBalance)}
                          </td>

                          <td className="px-4 py-3 text-xs font-bold text-indigo-800 tabular-nums">
                            {formatMoney(row.securityDeposit)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-xs text-slate-500"
                      >
                        No customers match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>)}</ResponsiveOnly>

            {/* DESKTOP BOTTOM ACTION BAR */}
            <div className="hidden items-center justify-between gap-4 border-t border-[#F1EFEA] bg-[#FAF9F5]/80 px-6 py-4 sm:flex">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={busy}
                className="inline-flex h-10.5 items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-4 text-xs font-bold text-[#20223A] transition hover:bg-slate-50"
              >
                <ArrowLeft size={15} />
                <span>Back to Upload</span>
              </button>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-500">{amritStaticT("Importing")}{" "}
                  <strong className="font-extrabold text-[#20223A]">
                    {selectedRows.length}
                  </strong>{" "}{amritStaticT("of") + " "}{rows.length} rows
                </span>

                <button
                  type="button"
                  onClick={handleImport}
                  disabled={busy || selectedRows.length === 0}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      <span>{amritStaticT("Importing...")}</span>
                    </>
                  ) : (
                    <>
                      <Upload size={17} />
                      <span>{amritStaticT("Import") + " "}{selectedRows.length} Selected Customers
                      </span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* MOBILE STICKY IMPORT BAR FOR STEP 2 */}
        {step === 2 && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E4DD] bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-8px_25px_rgba(32,34,58,0.08)] backdrop-blur-xs sm:hidden">
            <div className="mx-auto flex max-w-5xl items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Selected for import
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
                  {selectedRows.length}{" " + amritStaticT("of") + " "}{rows.length}{" " + amritStaticT("Customers")}</p>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={busy || selectedRows.length === 0}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    <span>{amritStaticT("Importing")}</span>
                  </>
                ) : (
                  <>
                    <Upload size={15} />
                    <span>Import ({selectedRows.length})</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* =======================================================
            STEP 3: IMPORT RESULT SUMMARY
        ======================================================= */}
        {step === 3 && result && (
          <section
            aria-label={amritStaticT("Customer import summary")}
            className="overflow-hidden rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
          >
            <div
              className={`border-b p-4 sm:p-6 ${
                result.blocked
                  ? "border-rose-200/70 bg-gradient-to-r from-rose-50 to-white"
                  : "border-emerald-200/70 bg-gradient-to-r from-emerald-50 to-white"
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-2xs ring-1 ${
                    result.blocked
                      ? "text-rose-600 ring-rose-100"
                      : "text-emerald-600 ring-emerald-100"
                  }`}
                >
                  {result.blocked ? (
                    <AlertCircle size={22} />
                  ) : (
                    <CheckCircle2 size={22} />
                  )}
                </div>

                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      result.blocked
                        ? "bg-rose-100 text-rose-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    Step 3 · Final Report
                  </span>

                  <h2 className="mt-1 text-base font-extrabold tracking-tight text-[#20223A] sm:text-xl">
                    {result.blocked ? amritStaticT("Import stopped") : amritStaticT("Import completed")}
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                    {result.blocked
                      ? "Import paused due to your active subscription limit."
                      : "Selected customer records have been processed."}
                  </p>
                </div>
              </div>
            </div>

            {result.blocked && (
              <div
                role="alert"
                className="mx-3 mt-3 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 sm:mx-5"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-rose-600"
                />
                <div className="min-w-0">
                  <h3 className="text-xs font-extrabold text-rose-900 sm:text-sm">{amritStaticT("Subscription limit reached")}</h3>
                  <p className="mt-0.5 text-xs leading-5 text-rose-800">
                    {result.blockReason ||
                      "Your subscription does not allow adding more active customers."}
                  </p>
                </div>
              </div>
            )}

            {refreshWarning && (
              <div className="mx-3 mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 sm:mx-5">
                {refreshWarning}
              </div>
            )}

            {/* 4 Result Metric Boxes (Added, Skipped, Deselected, Invalid) */}
            <div className="grid grid-cols-2 gap-2.5 p-3.5 sm:grid-cols-4 sm:gap-3 sm:p-5">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">{amritStaticT("Added")}</p>
                <p className="mt-1.5 text-xl font-extrabold text-emerald-950 tabular-nums sm:text-2xl">
                  {result.inserted}
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Duplicates Skipped
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-amber-950 tabular-nums sm:text-2xl">
                  {result.skipped}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Deselected
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-slate-900 tabular-nums sm:text-2xl">
                  {result.deselectedCount}
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-3 sm:p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-800">
                  Invalid
                </p>
                <p className="mt-1.5 text-xl font-extrabold text-rose-950 tabular-nums sm:text-2xl">
                  {result.invalid}
                </p>
              </div>
            </div>

            {(result.skippedRows?.length > 0 ||
              result.invalidRows?.length > 0) && (
              <div className="border-t border-[#F1EFEA] p-3.5 sm:p-5">
                <h3 className="text-xs font-extrabold text-[#20223A] sm:text-sm">{amritStaticT("Rows not imported")}</h3>

                <div className="mt-2.5 space-y-2">
                  {[
                    ...(result.skippedRows || []).map((row) => ({
                      ...row,
                      type: "Skipped",
                    })),
                    ...(result.invalidRows || []).map((row) => ({
                      ...row,
                      type: "Invalid",
                    })),
                  ].map((row, index) => (
                    <div
                      key={`${row.type}-${row.rowNumber}-${index}`}
                      className="flex flex-col gap-1.5 rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#20223A]">{amritStaticT("Row") + " "}{row.rowNumber}: {row.name || "Unnamed customer"}
                        </p>
                        <p className="mt-0.5 break-words text-[11px] leading-5 text-slate-500">
                          {row.reason}
                        </p>
                      </div>

                      <span
                        className={`self-start rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          row.type === "Skipped"
                            ? "border border-amber-200 bg-amber-50 text-amber-800"
                            : "border border-rose-200 bg-rose-50 text-rose-800"
                        }`}
                      >
                        {row.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 border-t border-[#F1EFEA] bg-[#FAF9F5]/60 p-3.5 sm:flex-row sm:justify-between sm:p-5">
              <button
                type="button"
                onClick={() => navigate("/customers")}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 sm:w-auto sm:text-sm"
              >
                <Users size={16} />
                <span>Back to Customers</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={clearFile}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-5 text-xs font-bold text-[#20223A] transition hover:bg-slate-50 active:scale-95 sm:w-auto sm:text-sm"
              >
                <RefreshCw size={15} />
                <span>{amritStaticT("Import Another File")}</span>
              </button>
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="flex flex-wrap items-center justify-center gap-1.5 pb-3 pt-1 text-center text-[11px] font-semibold text-slate-400">
          <ShieldCheck size={14} className="text-indigo-600" />
          <span className="text-slate-600">JalVyapar</span>
          <span>·</span>
          <span>Customer Records Management</span>
        </footer>
      </div>
    </main>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  FileSpreadsheet,
  FileJson,
  FileText,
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
} from "lucide-react";
import { useCustomers } from "../hooks/useCustomers";

const HEADER_ALIASES = {
  name: ["name", "customer name", "customer_name", "customer"],
  phone: [
    "phone",
    "mobile",
    "mobile number",
    "phone number",
    "contact",
    "contact number",
  ],
  billingPhone: [
    "billing phone",
    "billing_phone",
    "billing mobile",
    "billing mobile number",
  ],
  customerGroup: [
    "customer group",
    "customer_group",
    "group",
    "group name",
    "group_name",
  ],
  email: ["email", "email address"],
  address: ["address", "full address", "customer address"],
  area: ["area", "locality", "zone"],
  shift: ["shift", "delivery shift", "delivery_shift"],
  paymentReminder: ["payment reminder", "payment_reminder", "reminder"],
  jarRate: ["jar rate", "jar_rate", "rate", "price", "unit price"],
  openingBalance: [
    "opening balance",
    "opening_balance",
    "balance",
    "opening due",
  ],
  securityDeposit: [
    "security deposit",
    "security_deposit",
    "deposit",
    "deposit amount",
    "security amount",
  ],
  notes: ["notes", "remark", "remarks"],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .replace(/^\uFEFF/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function mapRow(source, rowNumber) {
  const normalized = {};

  for (const [key, value] of Object.entries(source || {})) {
    normalized[normalizeHeader(key)] = value;
  }

  const result = { _rowNumber: rowNumber };

  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const alias = aliases
      .map(normalizeHeader)
      .find((key) => Object.prototype.hasOwnProperty.call(normalized, key));

    if (alias) {
      result[field] = normalized[alias];
    }
  }

  return result;
}

// CSV reader supports quoted commas, escaped quotes, CRLF
// and newlines inside quoted fields.
function parseCSV(text) {
  const input = String(text ?? "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"' && cell.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;

      row.push(cell);

      if (row.some((value) => String(value).trim() !== "")) {
        rows.push(row);
      }

      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (quoted) {
    throw new Error("CSV contains an unclosed quoted field.");
  }

  row.push(cell);

  if (row.some((value) => String(value).trim() !== "")) {
    rows.push(row);
  }

  if (rows.length < 2) {
    throw new Error(
      "CSV must contain a header row and at least one customer row."
    );
  }

  const headers = rows[0].map(normalizeHeader);
  const nameAliases = HEADER_ALIASES.name.map(normalizeHeader);

  if (!headers.some((header) => nameAliases.includes(header))) {
    throw new Error("CSV must include a Name or Customer Name column.");
  }

  const duplicateHeaders = headers.filter(
    (header, index) => header && headers.indexOf(header) !== index
  );

  if (duplicateHeaders.length > 0) {
    throw new Error(
      `CSV contains duplicate column headings: ${[
        ...new Set(duplicateHeaders),
      ].join(", ")}.`
    );
  }

  return rows.slice(1).map((values, index) => {
    const source = {};

    headers.forEach((header, column) => {
      if (header) {
        source[header] = values[column] ?? "";
      }
    });

    return mapRow(source, index + 2);
  });
}

function parseJSON(text) {
  let parsed;

  try {
    parsed = JSON.parse(String(text ?? "").replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Invalid JSON file. Please check the file format.");
  }

  const list = Array.isArray(parsed) ? parsed : parsed?.customers;

  if (!Array.isArray(list)) {
    throw new Error(
      'JSON must be an array of customers or an object with a "customers" array.'
    );
  }

  if (list.length === 0) {
    throw new Error("The JSON file does not contain any customer records.");
  }

  return list.map((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new Error(`JSON customer at row ${index + 1} must be an object.`);
    }

    return mapRow(row, index + 1);
  });
}

function downloadTemplate() {
  const headers = [
    "name",
    "phone",
    "billing_phone",
    "customer_group",
    "email",
    "address",
    "area",
    "shift",
    "payment_reminder",
    "jar_rate",
    "opening_balance",
    "security_deposit",
    "notes",
  ];

  const sample = [
    "Ravi Kumar",
    "9876543210",
    "9876543210",
    "",
    "ravi@example.com",
    "House 12, Main Road",
    "Kanke",
    "Morning",
    "Monthly",
    "30",
    "0",
    "0",
    "Regular customer",
  ];

  const csv = [headers, sample]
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

function formatAmount(value) {
  if (value === "" || value == null) return "0";
  return String(value);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function StepIndicator({ number, title, active, completed }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div
        className={`flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-full text-[11px] sm:text-xs font-extrabold transition-all ${
          completed
            ? "bg-emerald-500 text-white shadow-xs"
            : active
              ? "bg-indigo-500 text-white ring-2 ring-indigo-300/60"
              : "bg-white/10 text-slate-300"
        }`}
      >
        {completed ? <CheckCircle2 size={15} aria-hidden="true" /> : number}
      </div>

      <span
        className={`truncate text-[11px] sm:text-xs font-bold ${
          active || completed ? "text-white" : "text-slate-400"
        }`}
      >
        {title}
      </span>
    </div>
  );
}

function CustomerPreviewCard({ row }) {
  return (
    <article className="rounded-2xl border border-[#E6E4DD] bg-white p-3.5 shadow-2xs">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
            <UserRound size={18} aria-hidden="true" />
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

        <span className="shrink-0 rounded-md border border-[#ECEAE2] bg-[#FAF9F5] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
          Preview
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <Phone size={11} aria-hidden="true" />
            <span>Mobile</span>
          </div>
          <p className="mt-0.5 truncate text-xs font-bold text-[#20223A] tabular-nums">
            {row.phone || "—"}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <MapPin size={11} aria-hidden="true" />
            <span>Area</span>
          </div>
          <p className="mt-0.5 truncate text-xs font-bold text-[#20223A]">
            {row.area || "—"}
          </p>
        </div>

        <div className="rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2.5">
          <p className="text-[10px] font-semibold text-slate-400">Jar Rate</p>
          <p className="mt-0.5 text-xs font-extrabold text-[#20223A] tabular-nums">
            {formatMoney(row.jarRate)}
          </p>
        </div>

        <div className="rounded-xl border border-[#F1EFEA] bg-[#FAF9F5] p-2.5">
          <p className="text-[10px] font-semibold text-slate-400">
            Opening Balance
          </p>
          <p className="mt-0.5 text-xs font-extrabold text-[#20223A] tabular-nums">
            {formatMoney(row.openingBalance)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-[#F1EFEA] pt-2">
        <span className="text-[11px] font-medium text-slate-500">
          Security Deposit
        </span>
        <span className="text-xs font-extrabold text-indigo-800 tabular-nums">
          {formatMoney(row.securityDeposit)}
        </span>
      </div>
    </article>
  );
}

export default function BulkCustomerImportPage() {
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const { importCustomers, refresh } = useCustomers({
    includeArchived: true,
  });

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [parseError, setParseError] = useState("");
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState(null);
  const [refreshWarning, setRefreshWarning] = useState("");

  // SEO metadata
  useEffect(() => {
    const previousTitle = document.title;

    const descriptionSelector = 'meta[name="description"]';
    const robotsSelector = 'meta[name="robots"]';

    const previousDescription =
      document.head.querySelector(descriptionSelector);
    const previousRobots = document.head.querySelector(robotsSelector);

    const oldDescription = previousDescription?.getAttribute("content");
    const oldRobots = previousRobots?.getAttribute("content");

    const description =
      previousDescription || document.createElement("meta");
    const robots = previousRobots || document.createElement("meta");

    document.title = "Bulk Customer Import | Amrit Jal";

    description.name = "description";
    description.content =
      "Import customer records into Amrit Jal using CSV or JSON files. Review customer data, validate records and track imported, skipped and invalid rows.";

    robots.name = "robots";
    robots.content = "noindex, nofollow";

    if (!previousDescription) document.head.appendChild(description);
    if (!previousRobots) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;

      if (previousDescription) {
        if (oldDescription == null) {
          previousDescription.removeAttribute("content");
        } else {
          previousDescription.setAttribute("content", oldDescription);
        }
      } else {
        description.remove();
      }

      if (previousRobots) {
        if (oldRobots == null) {
          previousRobots.removeAttribute("content");
        } else {
          previousRobots.setAttribute("content", oldRobots);
        }
      } else {
        robots.remove();
      }
    };
  }, []);

  const previewRows = useMemo(() => rows.slice(0, 8), [rows]);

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
    } catch (error) {
      console.error("Customer file selection error:", error);
      setParseError(error?.message || "Unable to read file.");
    }
  }

  function clearFile() {
    if (busy) return;

    setFileName("");
    setRows([]);
    setParseError("");
    setResult(null);
    setRefreshWarning("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  async function handleImport() {
    if (!rows.length || busy) return;

    setBusy(true);
    setParseError("");
    setRefreshWarning("");

    try {
      const summary = await importCustomers(rows);

      setResult({
        inserted: Number(summary?.inserted ?? 0),
        skipped: Number(summary?.skipped ?? 0),
        invalid: Number(summary?.invalid ?? 0),
        blocked: Boolean(summary?.blocked),
        blockReason: summary?.blockReason || "",
        skippedRows: Array.isArray(summary?.skippedRows)
          ? summary.skippedRows
          : [],
        invalidRows: Array.isArray(summary?.invalidRows)
          ? summary.invalidRows
          : [],
      });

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

  const hasPreview = rows.length > 0 && !result;

  return (
    <main
      className={`min-h-screen bg-[#FAF9F5] px-2.5 py-3 font-sans text-[#20223A] antialiased sm:px-5 sm:py-5 lg:px-8 ${
        hasPreview ? "pb-28 sm:pb-8" : "pb-6"
      }`}
    >
      <div className="mx-auto max-w-5xl space-y-3 sm:space-y-5">
        {/* TOP NAVIGATION */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center justify-between gap-3"
        >
          <Link
            to="/customers"
            className="group inline-flex items-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs sm:text-sm font-bold text-[#20223A] shadow-2xs transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700 active:scale-95"
          >
            <ArrowLeft
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            <span>Back to Customers</span>
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full border border-[#E6E4DD] bg-white px-3 py-1 text-[11px] font-semibold text-slate-500 sm:inline-flex">
            <ShieldCheck
              size={14}
              className="text-indigo-600"
              aria-hidden="true"
            />
            Customer Management
          </span>
        </nav>

        {/* EXECUTIVE HERO HEADER */}
        <header className="relative overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#2E3154] bg-gradient-to-br from-[#20223A] via-[#282B4A] to-[#1A1C30] p-4 text-white shadow-[0_12px_32px_rgba(32,34,58,0.12)] sm:p-6 lg:p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-indigo-500/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 size-44 rounded-full bg-violet-500/10 blur-2xl" />

          <div className="relative">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-indigo-200 shadow-inner sm:size-12">
                <Users size={22} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-indigo-200 ring-1 ring-indigo-400/30">
                    <Sparkles size={10} aria-hidden="true" />
                    Customer Operations
                  </span>

                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-slate-200">
                    CSV & JSON · Max 10 MB
                  </span>
                </div>

                <h1 className="mt-1.5 text-lg font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">
                  Bulk Customer Import
                </h1>

                <p className="mt-1 max-w-2xl text-[11px] leading-4 text-slate-300 sm:text-xs sm:leading-5">
                  Upload a CSV or JSON file, preview mapped customer records,
                  and import new accounts safely without overwriting existing ones.
                </p>
              </div>
            </div>

            {/* 3-STEP PROGRESS BAR */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/20 p-2.5 sm:mt-5 sm:p-3.5">
              <StepIndicator
                number="1"
                title="Select File"
                active={!fileName}
                completed={Boolean(rows.length || result)}
              />

              <StepIndicator
                number="2"
                title="Review Data"
                active={rows.length > 0 && !result}
                completed={Boolean(result)}
              />

              <StepIndicator
                number="3"
                title="Import"
                active={Boolean(result)}
                completed={Boolean(result && !result.blocked)}
              />
            </div>
          </div>
        </header>

        {/* STEP 1: FILE UPLOAD */}
        <section
          aria-label="Prepare and upload customer file"
          className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
        >
          <div className="flex items-start gap-3 border-b border-[#F1EFEA] px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
              <FileSpreadsheet size={18} aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-[#20223A]">
                  01. Prepare your file
                </h2>
                <span className="rounded-full border border-indigo-200/70 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                  Required
                </span>
              </div>

              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500">
                Download our sample CSV template or upload an existing CSV/JSON file.
              </p>
            </div>
          </div>

          <div className="space-y-3.5 p-3.5 sm:space-y-4 sm:p-6">
            {/* FORMAT BADGES */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/70 to-white p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-800">
                  <FileSpreadsheet size={18} aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
                    CSV File
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500">
                    Excel / Sheets export
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/70 to-white p-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100/80 text-amber-800">
                  <FileJson size={18} aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
                    JSON File
                  </p>
                  <p className="text-[10px] sm:text-xs text-slate-500">
                    Structured array
                  </p>
                </div>
              </div>
            </div>

            {/* TEMPLATE DOWNLOAD BANNER */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#E6E4DD] bg-white text-indigo-700 shadow-2xs">
                  <Download size={17} aria-hidden="true" />
                </div>

                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#20223A]">
                    Need a ready-to-fill format?
                  </p>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                    Download the sample CSV with all supported column headings.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={downloadTemplate}
                disabled={busy}
                className="inline-flex h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 text-xs sm:text-sm font-bold text-indigo-800 shadow-2xs transition hover:bg-indigo-600 hover:text-white active:scale-95 disabled:opacity-50 sm:w-auto"
              >
                <Download size={15} aria-hidden="true" />
                <span>Download Template</span>
              </button>
            </div>

            {/* HIDDEN FILE INPUT */}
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

            {/* DRAG & DROP UPLOAD ZONE */}
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all duration-200 sm:px-8 sm:py-9 ${
                isDragging
                  ? "border-indigo-500 bg-indigo-50/80 scale-[0.995]"
                  : "border-indigo-200/80 bg-[#FAF9F5]/80 hover:border-indigo-400 hover:bg-[#EEF0FF]/40"
              }`}
            >
              <div className="mx-auto flex size-13 items-center justify-center rounded-2xl border border-indigo-100 bg-white text-indigo-700 shadow-xs sm:size-15">
                <Upload size={25} aria-hidden="true" />
              </div>

              <h3 className="mt-3.5 text-sm sm:text-base font-extrabold text-[#20223A]">
                {isDragging ? "Drop file here" : "Choose your customer file"}
              </h3>

              <p className="mx-auto mt-1 max-w-sm text-[11px] leading-5 text-slate-500 sm:text-xs">
                Select a CSV or JSON file from your device, or drag and drop it here.
              </p>

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="mt-4 inline-flex h-10 sm:h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                <Upload size={16} aria-hidden="true" />
                <span>Select File</span>
              </button>

              <p className="mt-2.5 text-[10px] font-semibold text-slate-400">
                Supported: .CSV, .JSON · Max 10 MB
              </p>
            </div>

            {/* SELECTED FILE CHIP */}
            {fileName && (
              <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-indigo-200/80 bg-[#EEF0FF]/60 p-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
                  <FileCheck2 size={19} aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs sm:text-sm font-bold text-[#20223A]">
                    {fileName}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-indigo-700">
                    {rows.length > 0
                      ? `${rows.length} customer records parsed`
                      : "File selected"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={clearFile}
                  disabled={busy}
                  aria-label="Remove selected file"
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-slate-400 transition hover:border-rose-200 hover:bg-white hover:text-rose-600 disabled:opacity-50"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>
            )}

            {/* PARSE ERROR */}
            {parseError && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs sm:text-sm font-medium text-rose-900"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <p className="min-w-0 leading-5">{parseError}</p>
              </div>
            )}
          </div>
        </section>

        {/* STEP 2: PREVIEW */}
        {hasPreview && (
          <section
            aria-label="Review parsed customer records"
            className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
          >
            <div className="border-b border-[#F1EFEA] p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
                    <FileText size={18} aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-[#20223A]">
                      02. Review customer data
                    </h2>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500">
                      Verify mapped fields before importing into your directory.
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-full border border-indigo-200/70 bg-indigo-50 px-2.5 py-1 text-[10px] sm:text-xs font-extrabold text-indigo-800 tabular-nums">
                  {rows.length} Records
                </span>
              </div>

              {/* PREVIEW SUMMARY */}
              <div className="mt-3.5 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 sm:p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Detected
                  </p>
                  <p className="mt-1 text-lg sm:text-xl font-extrabold text-[#20223A] tabular-nums">
                    {rows.length}
                  </p>
                </div>

                <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-2.5 sm:p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Previewing
                  </p>
                  <p className="mt-1 text-lg sm:text-xl font-extrabold text-[#20223A] tabular-nums">
                    {previewRows.length}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 sm:p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                    Duplicates
                  </p>
                  <p className="mt-1 text-xs sm:text-sm font-extrabold text-amber-950">
                    Auto-skip
                  </p>
                </div>
              </div>
            </div>

            {/* MOBILE CARD PREVIEW */}
            <div className="space-y-2.5 bg-[#FAF9F5] p-3 sm:hidden">
              {previewRows.map((row) => (
                <CustomerPreviewCard key={row._rowNumber} row={row} />
              ))}

              {rows.length > previewRows.length && (
                <p className="rounded-xl border border-[#ECEAE2] bg-white px-3 py-2.5 text-center text-xs font-semibold text-slate-500">
                  + {rows.length - previewRows.length} more records will be processed during import.
                </p>
              )}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#ECEAE2] bg-[#FAF9F5] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {[
                      "Row",
                      "Customer Name",
                      "Mobile",
                      "Area",
                      "Jar Rate",
                      "Opening Balance",
                      "Security Deposit",
                    ].map((heading) => (
                      <th key={heading} className="whitespace-nowrap px-4 py-3.5">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F1EFEA]">
                  {previewRows.map((row) => (
                    <tr
                      key={row._rowNumber}
                      className="transition-colors hover:bg-[#FAF9F5]"
                    >
                      <td className="px-4 py-3 text-xs font-semibold text-slate-400 tabular-nums">
                        {row._rowNumber}
                      </td>

                      <td className="max-w-52 px-4 py-3 font-bold text-[#20223A]">
                        <span className="block truncate">
                          {row.name || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-xs font-medium text-slate-600 tabular-nums">
                        {row.phone || "—"}
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-600">
                        {row.area || "—"}
                      </td>

                      <td className="px-4 py-3 text-xs font-bold text-[#20223A] tabular-nums">
                        {formatAmount(row.jarRate)}
                      </td>

                      <td className="px-4 py-3 text-xs font-bold text-[#20223A] tabular-nums">
                        {formatAmount(row.openingBalance)}
                      </td>

                      <td className="px-4 py-3 text-xs font-bold text-indigo-800 tabular-nums">
                        {formatAmount(row.securityDeposit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {rows.length > previewRows.length && (
                <p className="border-t border-[#F1EFEA] bg-[#FAF9F5] px-4 py-3 text-xs font-medium text-slate-500">
                  Showing {previewRows.length} of {rows.length} records. All records will be processed during import.
                </p>
              )}
            </div>

            {/* IMPORT INFO + DESKTOP CTA */}
            <div className="border-t border-[#F1EFEA] p-3.5 sm:p-5">
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                <Info
                  size={17}
                  className="mt-0.5 shrink-0 text-amber-700"
                  aria-hidden="true"
                />

                <p className="text-[11px] leading-5 text-amber-950/90 sm:text-xs">
                  Existing mobile numbers are skipped automatically—existing customer records are never overwritten. Security deposits are recorded separately from opening balances.
                </p>
              </div>

              <div className="mt-4 hidden justify-end sm:flex">
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={busy || !rows.length}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                      <span>Importing...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={17} aria-hidden="true" />
                      <span>Import {rows.length} Customers</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* MOBILE STICKY IMPORT BAR */}
        {hasPreview && (
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E4DD] bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[0_-8px_25px_rgba(32,34,58,0.08)] backdrop-blur-xs sm:hidden">
            <div className="mx-auto flex max-w-5xl items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Ready to import
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-[#20223A] tabular-nums">
                  {rows.length} Customers
                </p>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={busy || !rows.length}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>Importing</span>
                  </>
                ) : (
                  <>
                    <Upload size={15} aria-hidden="true" />
                    <span>Import Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: IMPORT RESULT */}
        {result && (
          <section
            aria-label="Customer import summary"
            className="overflow-hidden rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white shadow-[0_8px_28px_rgba(32,34,58,0.04)]"
          >
            {/* Result Banner */}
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
                    <AlertCircle size={22} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={22} aria-hidden="true" />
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
                    Import Summary
                  </span>

                  <h2 className="mt-1 text-base sm:text-xl font-extrabold tracking-tight text-[#20223A]">
                    {result.blocked ? "Import stopped" : "Import completed"}
                  </h2>

                  <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
                    {result.blocked
                      ? "Import paused due to your active subscription limit."
                      : "Your customer import operation has finished."}
                  </p>
                </div>
              </div>
            </div>

            {/* Subscription Restriction Notice */}
            {result.blocked && (
              <div
                role="alert"
                className="mx-3 mt-3 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 sm:mx-5"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0 text-rose-600"
                  aria-hidden="true"
                />

                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-rose-900">
                    Subscription limit reached
                  </h3>

                  <p className="mt-0.5 text-xs leading-5 text-rose-800">
                    {result.blockReason ||
                      "Your subscription does not allow adding more active customers."}
                  </p>

                  <p className="mt-1.5 text-[11px] font-medium text-rose-700">
                    {result.inserted} customer
                    {result.inserted === 1 ? "" : "s"} imported before the limit. Remaining rows were skipped.
                  </p>
                </div>
              </div>
            )}

            {/* Refresh Warning */}
            {refreshWarning && (
              <div className="mx-3 mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 sm:mx-5">
                {refreshWarning}
              </div>
            )}

            {/* Result Stats */}
            <div className="grid grid-cols-3 gap-2 p-3.5 sm:gap-3 sm:p-5">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-3 sm:p-4">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Added
                </p>
                <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-emerald-950 tabular-nums">
                  {result.inserted}
                </p>
                <p className="mt-0.5 hidden text-[11px] text-emerald-700 sm:block">
                  Successfully imported
                </p>
              </div>

              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3 sm:p-4">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-800">
                  Skipped
                </p>
                <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-amber-950 tabular-nums">
                  {result.skipped}
                </p>
                <p className="mt-0.5 hidden text-[11px] text-amber-700 sm:block">
                  Duplicate records
                </p>
              </div>

              <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-3 sm:p-4">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-rose-800">
                  Invalid
                </p>
                <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-rose-950 tabular-nums">
                  {result.invalid}
                </p>
                <p className="mt-0.5 hidden text-[11px] text-rose-700 sm:block">
                  Rows not imported
                </p>
              </div>
            </div>

            {/* Rows Not Imported */}
            {(result.skippedRows?.length > 0 ||
              result.invalidRows?.length > 0) && (
              <div className="border-t border-[#F1EFEA] p-3.5 sm:p-5">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#20223A]">
                  Rows not imported
                </h3>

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
                        <p className="text-xs font-bold text-[#20223A]">
                          Row {row.rowNumber}: {row.name || "Unnamed customer"}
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

            {/* Result Actions */}
            <div className="flex flex-col gap-2 border-t border-[#F1EFEA] bg-[#FAF9F5]/60 p-3.5 sm:flex-row sm:justify-between sm:p-5">
              <button
                type="button"
                onClick={() => navigate("/customers")}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700 active:scale-95 sm:w-auto"
              >
                <Users size={16} aria-hidden="true" />
                <span>Back to Customers</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={clearFile}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E4DD] bg-white px-5 text-xs sm:text-sm font-bold text-[#20223A] transition hover:bg-slate-50 active:scale-95 sm:w-auto"
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Import Another File</span>
              </button>
            </div>
          </section>
        )}

        {/* COMPACT FOOTER */}
        <footer className="flex flex-wrap items-center justify-center gap-1.5 pb-3 pt-1 text-center text-[11px] font-semibold text-slate-400">
          <ShieldCheck
            size={14}
            className="text-indigo-600"
            aria-hidden="true"
          />
          <span className="text-slate-600">Amrit Jal</span>
          <span>·</span>
          <span>Customer Records Management</span>
        </footer>
      </div>
    </main>
  );
}

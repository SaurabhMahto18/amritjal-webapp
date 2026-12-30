import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  RefreshCw,
  AlertCircle,
  X,
} from "lucide-react";

import { getMonthlyReportData } from "../services/reportService";
import ReportOverview from "../components/ReportOverview";
import ReportTable from "../components/ReportTable";
import {
  REPORT_GROUPS,
  getCurrentMonth,
  getMonthLabel,
  getSummaryMetrics,
  buildReports,
  getColumns,
  exportReportExcel,
  exportReportPdf,
} from "../utils/reportHelpers";

export default function ReportsPage() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [month, setMonth] = useState(getCurrentMonth);
  const [selectedReport, setSelectedReport] = useState("monthlySales");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const exportBusy = useRef(false);
  const [showMobileExport, setShowMobileExport] = useState(false);

  // SEO Meta Tags
  useEffect(() => {
    const previousTitle = document.title;
    const description =
      "Monthly business, sales, delivery, payment, expense and employee reports for Amrit Jal.";

    let meta = document.querySelector('meta[name="description"]');
    let robots = document.querySelector('meta[name="robots"]');

    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }

    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }

    const previousDescription = meta.content;
    const previousRobots = robots.content;

    document.title = "Monthly Reports | Amrit Jal";
    meta.content = description;
    robots.content = "noindex,nofollow";

    return () => {
      document.title = previousTitle;
      meta.content = previousDescription;
      robots.content = previousRobots;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getMonthlyReportData(month);
      setData(result);
    } catch (err) {
      setError(err?.message || "Could not load monthly reports.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  const reports = useMemo(() => (data ? buildReports(data) : {}), [data]);

  const summaryMetrics = useMemo(
    () => (data ? getSummaryMetrics(data) : []),
    [data]
  );

  const selectedRows = reports[selectedReport] || [];
  const columns = getColumns(selectedReport);

  const activeGroup =
    REPORT_GROUPS.find((group) =>
      group.items.some((item) => item.id === selectedReport)
    ) || REPORT_GROUPS[0];

  const selectedLabel =
    activeGroup.items.find((item) => item.id === selectedReport)?.label ||
    "Report";

  const runExport = async (download, options) => {
    if (exportBusy.current) return;
    if (!selectedRows.length) {
      setError(amritStaticT("No records available to export."));
      return;
    }
    exportBusy.current = true;
    setExporting(true);
    setError("");
    try {
      await download(options);
    } catch {
      setError(amritStaticT("Unable to export report. Please try again."));
    } finally {
      exportBusy.current = false;
      setExporting(false);
    }
  };

  const handleExportExcel = () => runExport(exportReportExcel, {
    rows: selectedRows, columns, reportId: selectedReport, month,
  });
  const handleExportPdf = () => runExport(exportReportPdf, {
    rows: selectedRows, columns, reportId: selectedReport, reportLabel: selectedLabel, month,
  });

  return (
    <main className="min-h-screen bg-[#faf8f5] text-slate-900">
      <div className="mx-auto w-full max-w-6xl space-y-3.5 px-3 pb-24 pt-3.5 sm:space-y-4 sm:px-6 sm:pb-16 sm:pt-5">
        {/* Compact Header & Month Control Bar */}
        <header data-aj-mobile-toolbar className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs sm:flex-row sm:items-center sm:p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <BarChart3 size={18} />
            </span>

            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                Monthly Reports
              </h1>
              <p className="text-[11px] text-slate-500">
                Sales, finance, and staff analytics · {getMonthLabel(month)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              max={getCurrentMonth()}
              aria-label="Reporting month"
              onChange={(event) => setMonth(event.target.value)}
              className="h-9 min-w-0 flex-1 rounded-xl border border-slate-200/90 bg-[#faf8f5]/70 px-3 text-xs font-semibold text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 sm:w-44 sm:flex-initial"
            />

            <button
              type="button"
              onClick={() => setMonth(getCurrentMonth())}
              className="h-9 shrink-0 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >{amritStaticT("This Month")}</button>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              aria-label="Refresh reports"
              title={amritStaticT("Refresh")}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={loading ? "animate-spin text-indigo-600" : ""}
              />
            </button>
          </div>
        </header>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-800"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle size={15} className="shrink-0 text-rose-600" />
              <span className="truncate">{error}</span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={load}
                className="font-bold text-rose-700 underline"
              >{amritStaticT("Retry")}</button>
              <button
                type="button"
                onClick={() => setError("")}
                aria-label={amritStaticT("Dismiss error")}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && !data ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white py-14 text-center shadow-2xs">
            <RefreshCw size={20} className="animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-600">
              Loading monthly reports...
            </p>
          </div>
        ) : data ? (
          <>
            {/* 8 Summary Metrics (Includes Dark Slate Highlight Card) */}
            <ReportOverview metrics={summaryMetrics} />

            {/* Disclaimer */}
            <p className="px-1 text-[11px] leading-relaxed text-slate-500">
              Collections minus expenses indicates cash movement, not statutory
              profit. Staff payouts reflect recorded financial transactions.
            </p>

            {/* Category & Report Pill Navigator */}
            <section className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:p-3.5">
              {/* Tier 1: Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {REPORT_GROUPS.map((group) => {
                  const Icon = group.icon;
                  const isActiveGroup = group.category === activeGroup.category;
                  const firstAvailable = group.items.find(
                    (item) => !item.disabled
                  );

                  return (
                    <button
                      key={group.category}
                      type="button"
                      disabled={!firstAvailable}
                      onClick={() => {
                        if (firstAvailable) {
                          setSelectedReport(firstAvailable.id);
                          setError("");
                        }
                      }}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                        isActiveGroup
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "border border-slate-200/90 bg-white text-slate-600 hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <Icon size={13} />
                      <span>{group.category}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tier 2: Sub-Report Pills for Active Category */}
              <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {activeGroup.items.map((item) => {
                  const Icon = item.icon;
                  const active = selectedReport === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={() => {
                        setSelectedReport(item.id);
                        setError("");
                      }}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition ${
                        active
                          ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-700"
                          : "border-slate-200/80 bg-[#faf8f5]/70 text-slate-600 hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <Icon size={13} />
                      <span>{item.label}</span>
                      {item.disabled && (
                        <span className="rounded bg-slate-200/70 px-1 text-[9px] font-bold uppercase text-slate-500">
                          Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active Report Header + Export Actions */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-2xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                      {selectedLabel}
                    </h2>
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-600">
                      {selectedRows.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {getMonthLabel(month)}
                  </p>
                </div>

                {/* Desktop Export Buttons */}
                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    disabled={exporting || !selectedRows.length} aria-busy={exporting}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                  >
                    <FileSpreadsheet size={14} className="text-emerald-600" />
                    <span>Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={exporting || !selectedRows.length} aria-busy={exporting}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-40"
                  >
                    <Download size={14} />
                    <span>PDF</span>
                  </button>
                </div>
              </div>

              {/* Report Table / Mobile Cards */}
              <ReportTable rows={selectedRows} columns={columns} />
            </section>

            {/* Events Notice */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-[11px] text-amber-900 sm:text-xs">
              <AlertCircle size={15} className="shrink-0 text-amber-600" />
              <p>
                Event Report and Event Payment Report will be enabled once
                event payment linkage is finalized.
              </p>
            </div>
          </>
        ) : null}
      </div>

      {/* Mobile Floating Export Menu */}
      {data && (
        <div className="sm:hidden">
          {showMobileExport && (
            <>
              <button
                type="button"
                aria-label="Close export menu"
                onClick={() => setShowMobileExport(false)}
                className="fixed inset-0 z-30 bg-[#161822]/20 backdrop-blur-[1px]"
              />

              <div className="fixed bottom-20 right-4 z-40 w-48 space-y-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    handleExportExcel();
                    setShowMobileExport(false);
                  }}
                  disabled={exporting || !selectedRows.length} aria-busy={exporting}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-[#faf8f5] disabled:opacity-40"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <FileSpreadsheet size={15} />
                  </span>
                  <span>Export Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleExportPdf();
                    setShowMobileExport(false);
                  }}
                  disabled={exporting || !selectedRows.length} aria-busy={exporting}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-[#faf8f5] disabled:opacity-40"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Download size={15} />
                  </span>
                  <span>Export PDF</span>
                </button>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowMobileExport((prev) => !prev)}
            aria-expanded={showMobileExport}
            aria-label={showMobileExport ? "Close export menu" : "Export report"}
            className="fixed bottom-5 right-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95"
          >
            {showMobileExport ? <X size={18} /> : <Download size={17} />}
            <span>{showMobileExport ? amritStaticT("Close") : "Export"}</span>
          </button>
        </div>
      )}
    </main>
  );
}

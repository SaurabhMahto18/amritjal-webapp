import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useParams } from "react-router-dom";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Printer,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { resolvePrivateSignature, SIGNATURE_UNAVAILABLE } from "../../../lib/supabase/signatureStorage.js";
import {
  formatCurrency,
  formatDate,
  formatInvoiceNumber,
  toNumber,
} from "../utils/invoiceUtils";
import { getInvoiceReportData } from "../services/invoiceReportService";

// =====================================================
// CONSTANTS & HELPERS
// =====================================================

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const A4_VERTICAL_PADDING_PX = 40;

const datePart = (value) => (value ? String(value).slice(0, 10) : "");

const getMonthInfo = (value) => {
  const part = datePart(value);
  if (!part) {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex: now.getMonth() };
  }
  const [year, month] = part.split("-").map(Number);
  return { year, monthIndex: month - 1 };
};

const monthLabel = (value) => {
  const { year, monthIndex } = getMonthInfo(value);
  return new Date(year, monthIndex, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
};

const statusLabel = (invoice) => {
  const raw = String(invoice?.status || "").toLowerCase();
  const total = toNumber(invoice?.total_amount);
  const paid = toNumber(invoice?.amount_paid);

  if (raw === "void") return "VOID";
  if (raw === "draft") return "DRAFT";
  if (raw === "paid" || (total > 0 && paid >= total)) return "PAID";
  if (paid > 0) return "PARTIALLY PAID";
  return "UNPAID";
};

const safeText = (value) =>
  value === null || value === undefined || value === "" ? "—" : value;

const safeMoney = (value) =>
  value === null || value === undefined || value === ""
    ? "—"
    : formatCurrency(value);

const getTodayLabel = () =>
  new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ReportStyleInvoicePrint() {
  const { invoiceId } = useParams();

  const paperRef = useRef(null);
  const measureRef = useRef(null);
  const pdfFrameRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signatureImageFailed, setSignatureImageFailed] = useState(false);

  const [fitScale, setFitScale] = useState(1);
  const [scaleReady, setScaleReady] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const [generatedAt] = useState(getTodayLabel);

  // Private invoice SEO
  useEffect(() => {
    const oldTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const robots = document.querySelector('meta[name="robots"]');
    const oldDescription = description?.getAttribute("content");
    const oldRobots = robots?.getAttribute("content");

    const descriptionMeta = description || document.createElement("meta");
    const robotsMeta = robots || document.createElement("meta");

    document.title = "Detailed Invoice Report | Amrit Jal";
    descriptionMeta.name = "description";
    descriptionMeta.content =
      "Detailed monthly customer invoice and 31-day delivery report.";
    robotsMeta.name = "robots";
    robotsMeta.content = "noindex, nofollow, noarchive";

    if (!description) document.head.appendChild(descriptionMeta);
    if (!robots) document.head.appendChild(robotsMeta);

    return () => {
      document.title = oldTitle;
      if (description) description.setAttribute("content", oldDescription || "");
      else descriptionMeta.remove();
      if (robots) robots.setAttribute("content", oldRobots || "");
      else robotsMeta.remove();
    };
  }, []);

  // Load report data
  useEffect(() => {
    let active = true;

    async function loadReport() {
      if (!invoiceId) {
        setError("Invoice ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setScaleReady(false);
      setSignatureImageFailed(false);

      try {
        const result = await getInvoiceReportData(invoiceId);
        const businessId =
          result?.business?.id || result?.invoice?.business_id;

        let invoiceSettings = result?.settings || {};

        if (businessId) {
          const [settingsRes, sourceLinesRes] = await Promise.all([
            supabase
              .from("business_invoice_settings")
              .select("*")
              .eq("business_id", businessId)
              .maybeSingle(),

            supabase
              .from("invoice_lines")
              .select("id, source_delivery_item_id")
              .eq("invoice_id", result?.invoice?.id || invoiceId)
              .eq("business_id", businessId),
          ]);

          if (settingsRes.error) throw settingsRes.error;
          if (sourceLinesRes.error) throw sourceLinesRes.error;

          invoiceSettings = {
            ...invoiceSettings,
            ...(settingsRes.data || {}),
          };

          const invoiceLineSources = sourceLinesRes.data || [];
          const sourceIds = [
            ...new Set(
              invoiceLineSources
                .map((line) => line.source_delivery_item_id)
                .filter(Boolean)
            ),
          ];

          if (sourceIds.length) {
            const { data: deliveryRows, error: deliveryItemsError } =
              await supabase
                .from("delivery_items")
                .select("id, quantity_delivered, quantity_returned")
                .eq("business_id", businessId)
                .in("id", sourceIds);

            if (deliveryItemsError) throw deliveryItemsError;

            const deliveryItemMap = new Map(
              (deliveryRows || []).map((row) => [row.id, row])
            );

            const sourceMap = new Map(
              invoiceLineSources.map((line) => [
                line.id,
                line.source_delivery_item_id
                  ? deliveryItemMap.get(line.source_delivery_item_id)
                  : null,
              ])
            );

            result.items = (result.items || []).map((line) => {
              const source = sourceMap.get(line.id);

              return {
                ...line,
                delivered_quantity: source
                  ? toNumber(source.quantity_delivered)
                  : toNumber(
                      line.delivered_quantity ??
                        line.quantity_delivered ??
                        line.quantity
                    ),
                returned_quantity: source
                  ? toNumber(source.quantity_returned)
                  : toNumber(
                      line.returned_quantity ??
                        line.quantity_returned ??
                        line.return_quantity
                    ),
              };
            });
          } else {
            result.items = (result.items || []).map((line) => ({
              ...line,
              delivered_quantity: toNumber(
                line.delivered_quantity ??
                  line.quantity_delivered ??
                  (line.is_delivery_line ? line.quantity : 0)
              ),
              returned_quantity: toNumber(
                line.returned_quantity ??
                  line.quantity_returned ??
                  line.return_quantity
              ),
            }));
          }
        }

        const signature = await resolvePrivateSignature(invoiceSettings.signature_image_url, {
          ownerId: result?.business?.owner_id, businessId,
          supabaseUrl: import.meta.env.VITE_SUPABASE_URL, storage: supabase.storage,
        });
        if (active) {
          setData({
            ...result,
            settings: invoiceSettings,
            signature,
          });
        }
      } catch (err) {
        console.error("Invoice report loading failed:", err);
        if (active) {
          setError(err?.message || "Unable to load invoice report.");
          setData(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReport();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  // Measure unscaled height & compute exact scale for guaranteed 1-page A4 fit
  useLayoutEffect(() => {
    if (!data || !measureRef.current) return;

    const calculateScale = () => {
      const el = measureRef.current;
      if (!el) return;

      const availableHeight = A4_HEIGHT_PX - A4_VERTICAL_PADDING_PX;
      const naturalHeight = el.scrollHeight;
      if (!naturalHeight) return;

      const computed =
        naturalHeight > availableHeight
          ? Number((availableHeight / naturalHeight).toFixed(4))
          : 1;

      setFitScale(Math.max(0.4, Math.min(1, computed)));
      setScaleReady(true);
    };

    calculateScale();
    const timer = setTimeout(calculateScale, 150);
    return () => clearTimeout(timer);
  }, [data]);

  // Generate 1-page A4 PDF
  useEffect(() => {
    if (!data || !scaleReady || !paperRef.current) return undefined;

    let cancelled = false;
    let nextObjectUrl = "";

    setPdfGenerating(true);
    setPdfError("");
    setPdfUrl("");

    const generatePdf = async () => {
      try {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        );

        if (document.fonts?.ready) {
          await document.fonts.ready;
        }

        const images = Array.from(
          paperRef.current?.querySelectorAll("img") || []
        );

        await Promise.all(
          images.map((image) => {
            if (image.complete) return Promise.resolve();
            return new Promise((resolve) => {
              image.onload = resolve;
              image.onerror = resolve;
            });
          })
        );

        if (cancelled || !paperRef.current) return;

        const canvas = await html2canvas(paperRef.current, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          backgroundColor: "#ffffff",
          logging: false,
          width: A4_WIDTH_PX,
          height: A4_HEIGHT_PX,
          windowWidth: A4_WIDTH_PX,
          scrollX: 0,
          scrollY: 0,
        });

        if (cancelled) return;

        const pdf = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: "a4",
          compress: true,
        });

        const imageData = canvas.toDataURL("image/jpeg", 0.97);
        pdf.addImage(
          imageData,
          "JPEG",
          0,
          0,
          A4_WIDTH_MM,
          A4_HEIGHT_MM,
          undefined,
          "FAST"
        );

        const blob = pdf.output("blob");
        if (cancelled) return;

        nextObjectUrl = URL.createObjectURL(blob);
        setPdfUrl(nextObjectUrl);
      } catch (generationError) {
        console.error("Invoice PDF generation failed:", generationError);
        if (!cancelled) {
          setPdfError(
            generationError?.message || "Unable to generate invoice PDF."
          );
        }
      } finally {
        if (!cancelled) setPdfGenerating(false);
      }
    };

    void generatePdf();

    return () => {
      cancelled = true;
      if (nextObjectUrl) URL.revokeObjectURL(nextObjectUrl);
    };
  }, [data, fitScale, scaleReady]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  // ===================================================
  // DATA & DAILY CALENDAR MATRIX
  // ===================================================

  const invoice = data?.invoice;
  const business = data?.business;
  const customer = data?.customer;
  const settings = data?.settings;
  const items = data?.items || [];

  const billingDate = invoice?.period_start || invoice?.invoice_date;

  const dailyReport = useMemo(() => {
    if (!data || !invoice) {
      return {
        months: [],
        totalDelivered: 0,
        totalReturned: 0,
      };
    }

    const start = datePart(invoice.period_start);
    const end = datePart(invoice.period_end);
    const monthMap = new Map();

    items
      .filter((line) => line.is_delivery_line && line.delivery_date)
      .forEach((line) => {
        const deliveryDate = datePart(line.delivery_date);

        if (
          !deliveryDate ||
          (start && deliveryDate < start) ||
          (end && deliveryDate > end)
        ) {
          return;
        }

        const [year, month, day] = deliveryDate.split("-").map(Number);
        if (!year || !month || !day) return;

        const monthKey = `${year}-${String(month).padStart(2, "0")}`;

        const monthEntry = monthMap.get(monthKey) || {
          key: monthKey,
          year,
          monthIndex: month - 1,
          label: new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          }),
          products: new Map(),
          totalDelivered: 0,
          totalReturned: 0,
        };

        const productKey =
          line.product_id || line.product_name || line.description || "product";

        const product = monthEntry.products.get(productKey) || {
          key: productKey,
          name: line.product_name || line.description || "Product",
          days: {},
          totalDelivered: 0,
          totalReturned: 0,
        };

        const delivered = toNumber(line.delivered_quantity ?? line.quantity);
        const returned = toNumber(line.returned_quantity);

        const dayEntry = product.days[day] || { delivered: 0, returned: 0 };
        dayEntry.delivered += delivered;
        dayEntry.returned += returned;

        product.days[day] = dayEntry;
        product.totalDelivered += delivered;
        product.totalReturned += returned;

        monthEntry.totalDelivered += delivered;
        monthEntry.totalReturned += returned;

        monthEntry.products.set(productKey, product);
        monthMap.set(monthKey, monthEntry);
      });

    const months = [...monthMap.values()]
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((month) => {
        const daysInMonth = new Date(
          month.year,
          month.monthIndex + 1,
          0
        ).getDate();

        const firstHalf = Array.from({ length: 16 }, (_, idx) => idx + 1);
        const secondHalf = Array.from(
          { length: Math.max(0, daysInMonth - 16) },
          (_, idx) => idx + 17
        );

        return {
          ...month,
          firstHalf,
          secondHalf,
          products: [...month.products.values()].sort((a, b) =>
            a.name.localeCompare(b.name)
          ),
        };
      });

    return {
      months,
      totalDelivered: months.reduce((sum, m) => sum + m.totalDelivered, 0),
      totalReturned: months.reduce((sum, m) => sum + m.totalReturned, 0),
    };
  }, [data, invoice, items]);

  const groupedItems = useMemo(() => {
    const regularGroups = new Map();
    const lostGroups = new Map();

    const isLostLine = (line) => {
      const description = String(
        line?.product_name || line?.description || line?.name || ""
      ).trim();

      const type = String(
        line?.charge_type || line?.item_type || line?.line_type || ""
      ).toLowerCase();

      return Boolean(
        line?.is_lost_jar ||
          line?.is_lost_item ||
          type.includes("lost") ||
          /^lost\b/i.test(description)
      );
    };

    items
      .filter((line) => !line.is_previous_outstanding)
      .forEach((line) => {
        const isLost = isLostLine(line);
        const description = String(
          line.product_name ||
            line.description ||
            line.name ||
            (isLost ? "Lost Jar" : "Additional charge")
        ).trim();

        const rate = toNumber(line.unit_price ?? line.rate);
        const key = `${description.toLowerCase()}__${rate}`;
        const target = isLost ? lostGroups : regularGroups;

        const current = target.get(key) || {
          description,
          returnedQuantity: 0,
          deliveredQuantity: 0,
          lostQuantity: 0,
          rate,
          amount: 0,
        };

        if (isLost) {
          current.lostQuantity += toNumber(
            line.quantity ?? line.lost_quantity ?? line.delivered_quantity
          );
        } else if (line.is_delivery_line) {
          current.returnedQuantity += toNumber(
            line.returned_quantity ??
              line.quantity_returned ??
              line.return_quantity
          );
          current.deliveredQuantity += toNumber(
            line.delivered_quantity ??
              line.quantity_delivered ??
              line.quantity
          );
        }

        current.amount += toNumber(line.line_total ?? line.amount);
        target.set(key, current);
      });

    const sortByName = (a, b) =>
      a.description.localeCompare(b.description, undefined, {
        sensitivity: "base",
      });

    return {
      regularItems: [...regularGroups.values()].sort(sortByName),
      lostItems: [...lostGroups.values()].sort(sortByName),
    };
  }, [items]);

  const subtotal = toNumber(invoice?.subtotal);
  const discount = toNumber(invoice?.discount_amount);
  const tax = toNumber(invoice?.tax_amount);
  const totalAmount = toNumber(invoice?.total_amount);
  const amountPaid = toNumber(invoice?.amount_paid);
  const balanceDue = Math.max(0, totalAmount - amountPaid);
  const previousOutstanding = toNumber(data?.previousOutstanding);
  const status = statusLabel(invoice || {});
  const invoiceNumLabel = formatInvoiceNumber(invoice?.invoice_number);

  // Render 16-day calendar half-table in clean monochrome
  const renderDailyTable = (month, days, title) => {
    if (!days.length) return null;

    const start = datePart(invoice.period_start);
    const end = datePart(invoice.period_end);

    const getDayValue = (product, day) => {
      const iso = `${month.year}-${String(month.monthIndex + 1).padStart(
        2,
        "0"
      )}-${String(day).padStart(2, "0")}`;

      if ((start && iso < start) || (end && iso > end)) return null;
      return product.days[day] || { delivered: 0, returned: 0 };
    };

    return (
      <div className="mt-1" key={`${month.key}-${title}`}>
        <div className="mb-0.5 text-[7px] font-bold uppercase tracking-wider text-slate-400">
          Days {title}
        </div>

        <table className="w-full table-fixed border-collapse border border-slate-200 text-center text-[6.5px] leading-tight">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-50 text-slate-700">
              <th className="w-[26mm] border-r border-slate-200 px-1 py-[3px] text-left font-extrabold">
                Product
              </th>

              {days.map((day) => (
                <th
                  key={day}
                  className="border-r border-slate-200/70 px-0 py-[3px] font-bold"
                >
                  {String(day).padStart(2, "0")}
                </th>
              ))}

              <th className="w-[11mm] bg-slate-100 px-0.5 py-[3px] font-extrabold text-[#20223A]">
                Total
              </th>
            </tr>
          </thead>

          <tbody>
            {month.products.map((product) => (
              <tr
                key={`${month.key}-${title}-${product.key}`}
                className="border-b border-slate-100"
              >
                <th className="border-r border-slate-200 px-1 py-[2.5px] text-left font-bold text-slate-800 [overflow-wrap:anywhere]">
                  {product.name}
                </th>

                {days.map((day) => {
                  const value = getDayValue(product, day);

                  return (
                    <td
                      key={day}
                      className="border-r border-slate-100 px-0 py-[2.5px] tabular-nums text-slate-700"
                    >
                      {value === null
                        ? "—"
                        : value.delivered > 0 || value.returned > 0
                        ? (
                          <span>
                            <strong className="text-slate-900">
                              {value.delivered}
                            </strong>
                            {value.returned > 0 ? (
                              <span className="block text-[5.5px] text-slate-500">
                                R:{value.returned}
                              </span>
                            ) : null}
                          </span>
                        )
                        : "·"}
                    </td>
                  );
                })}

                <td className="bg-slate-50/70 px-0.5 py-[2.5px] font-extrabold tabular-nums text-[#20223A]">
                  {days.reduce(
                    (sum, day) =>
                      sum + (getDayValue(product, day)?.delivered || 0),
                    0
                  )}
                </td>
              </tr>
            ))}

            <tr className="border-t border-slate-300 bg-slate-50 font-extrabold text-[#20223A]">
              <th className="border-r border-slate-200 px-1 py-[3px] text-left">
                Daily Total
              </th>

              {days.map((day) => {
                const total = month.products.reduce(
                  (sum, product) =>
                    sum + (getDayValue(product, day)?.delivered || 0),
                  0
                );

                return (
                  <td
                    key={day}
                    className="border-r border-slate-200/70 px-0 py-[3px] tabular-nums"
                  >
                    {total || "—"}
                  </td>
                );
              })}

              <td className="bg-slate-100 px-0.5 py-[3px] tabular-nums">
                {days.reduce(
                  (sum, day) =>
                    sum +
                    month.products.reduce(
                      (inner, product) =>
                        inner + (getDayValue(product, day)?.delivered || 0),
                      0
                    ),
                  0
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center gap-2.5 bg-[#FAF9F5] text-sm font-semibold text-[#20223A]">
        <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
        <span>Preparing detailed invoice report...</span>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
          <div className="flex items-start gap-2.5 text-rose-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-extrabold text-[#20223A]">
                Invoice report unavailable
              </h2>
              <p className="mt-1 text-xs text-rose-700 sm:text-sm">
                {error || "Invoice could not be found."}
              </p>
            </div>
          </div>

          <Link
            to={`/invoices/${invoiceId}`}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 py-2 text-xs font-bold text-[#20223A] hover:bg-indigo-50 hover:text-[#4F46E5]"
          >
            <ArrowLeft size={14} />
            <span>Back to Invoice</span>
          </Link>
        </div>
      </main>
    );
  }

  const handlePrint = () => {
    if (!pdfUrl) return;
    const frameWindow = pdfFrameRef.current?.contentWindow;

    if (!frameWindow) {
      setPdfError(
        "The PDF viewer is not ready. Please wait for the preview to load, or download the PDF."
      );
      return;
    }

    try {
      frameWindow.focus();
      frameWindow.print();
      setPdfError("");
    } catch (printError) {
      console.error("Invoice print failed:", printError);
      handleDownload();
      setPdfError(
        "Direct printing is not supported by this browser. The PDF download has been started."
      );
    }
  };

  const handleDownload = () => {
    if (!pdfUrl) return;
    const link = document.createElement("a");
    link.href = pdfUrl;
    link.download = `${invoiceNumLabel || "invoice"}-report.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const bankDetailsList = [
    ["Account Name", settings?.bank_account_name],
    ["Bank Name", settings?.bank_name],
    ["Account No.", settings?.bank_account_number],
    ["IFSC Code", settings?.bank_ifsc],
    ["UPI Phone", settings?.upi_phone],
  ].filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "");

  return (
    <main className="min-h-screen w-full bg-[#FAF9F5] font-sans text-[#20223A]">
      {/* RESPONSIVE APP TOOLBAR */}
      <header className="sticky top-0 z-30 border-b border-[#E6E3DC] bg-white/95 px-2.5 py-2.5 shadow-2xs backdrop-blur print:hidden sm:px-4">
        <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-2">
          <Link
            to={`/invoices/${invoiceId}`}
            className="inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] sm:text-sm"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:justify-start sm:pl-2">
            <div className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5] sm:flex">
              <FileSpreadsheet size={15} />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                Detailed Report · {invoiceNumLabel}
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                31-day delivery matrix & billing statement · 1-page A4
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!pdfUrl || pdfGenerating}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Printer size={15} />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!pdfUrl || pdfGenerating}
              title="Download the generated A4 PDF"
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
          </div>
        </div>
      </header>

      {pdfGenerating && (
        <div className="mx-auto mt-3 flex max-w-[1100px] items-center gap-2 px-3 text-xs font-semibold text-slate-600">
          <LoaderCircle size={16} className="animate-spin text-[#4F46E5]" />
          <span>Fitting 31-day statement cleanly onto 1 A4 page...</span>
        </div>
      )}

      {(data?.signature?.warning || signatureImageFailed) && (
        <div role="alert" className="mx-3 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 sm:mx-auto sm:max-w-[1100px]">
          {SIGNATURE_UNAVAILABLE} This invoice preview omits the signature image.
        </div>
      )}

      {pdfError && (
        <div
          role="alert"
          className="mx-3 mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:mx-auto sm:max-w-[1100px]"
        >
          {pdfError}
        </div>
      )}

      {/* RESPONSIVE PDF VIEWER */}
      {pdfUrl ? (
        <section className="mx-auto h-[calc(100dvh-58px)] min-h-[420px] w-full max-w-[1100px] overflow-hidden sm:h-[calc(100dvh-64px)] sm:p-3">
          <div className="h-full overflow-hidden bg-slate-200/80 shadow-2xs sm:rounded-2xl sm:border sm:border-[#E6E3DC]">
            <iframe
              ref={pdfFrameRef}
              title="A4 invoice report PDF preview"
              src={`${pdfUrl}#toolbar=1&navpanes=0&view=FitH`}
              className="block h-full min-h-0 w-full border-0"
            />
          </div>
        </section>
      ) : !pdfGenerating && !pdfError ? (
        <div className="mx-auto flex min-h-[300px] max-w-[1100px] items-center justify-center text-sm text-slate-500">
          Preparing PDF preview...
        </div>
      ) : null}

      {/* ================================================================
          CLEAN MONOCHROME & DEEP INK 1-PAGE A4 REPORT SHEET
      ================================================================ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-100000px] top-0 z-[-1]"
      >
        <article
          ref={paperRef}
          className="box-border overflow-hidden bg-white px-[30px] py-[20px] text-slate-900"
          style={{ width: `${A4_WIDTH_PX}px`, height: `${A4_HEIGHT_PX}px` }}
        >
          <div
            ref={measureRef}
            className="origin-top-left"
            style={{
              width: `${(A4_WIDTH_PX - 60) / fitScale}px`,
              transform: `scale(${fitScale})`,
            }}
          >
            {/* 1. STATEMENT HEADER */}
            <header>
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#20223A] pb-2">
                <div className="min-w-0">
                  <div className="text-[8px] font-bold uppercase tracking-[2px] text-slate-400">
                    Detailed Monthly Billing Statement
                  </div>
                  <div className="mt-0.5 text-[18px] font-black leading-tight tracking-tight text-[#20223A]">
                    {invoiceNumLabel}
                  </div>
                </div>

                <div className="text-right text-[8.5px] leading-snug text-slate-500">
                  <strong className="block text-[10px] font-extrabold text-[#20223A]">
                    {monthLabel(billingDate)}
                  </strong>
                  <div>
                    Invoice Date:{" "}
                    <strong className="text-slate-800">
                      {formatDate(invoice.invoice_date)}
                    </strong>
                  </div>
                  <div className="text-[7.5px] text-slate-400">
                    Generated: {generatedAt}
                  </div>
                </div>
              </div>

              {/* AGENCY + CUSTOMER DETAILS */}
              <div className="mt-2.5 grid grid-cols-2 gap-4 border-b border-slate-200 pb-2.5">
                {/* AGENCY */}
                <div className="min-w-0">
                  <div className="mb-1 text-[8px] font-bold uppercase tracking-[1.4px] text-slate-400">
                    Agency Details
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5">
                    {settings?.business_logo_url && (
                      <img
                        src={settings.business_logo_url}
                        alt={`${business.name || "Amrit Jal"} logo`}
                        crossOrigin="anonymous"
                        onLoad={() => {
                          if (measureRef.current) {
                            const avail = A4_HEIGHT_PX - A4_VERTICAL_PADDING_PX;
                            const nat = measureRef.current.scrollHeight;
                            if (nat > avail) {
                              setFitScale(
                                Math.max(0.4, Number((avail / nat).toFixed(4)))
                              );
                            }
                          }
                        }}
                        className="h-[54px] w-[54px] shrink-0 rounded-lg border border-slate-200 object-contain p-1"
                      />
                    )}

                    <div className="min-w-0">
                      <div className="text-[15px] font-black leading-tight text-[#20223A]">
                        {business.name || "AMRIT JAL"}
                      </div>

                      {settings?.business_address && (
                        <div className="mt-0.5 whitespace-pre-wrap text-[9px] leading-snug text-slate-500 [overflow-wrap:anywhere]">
                          {settings.business_address}
                        </div>
                      )}

                      {settings?.business_phone && (
                        <div className="mt-0.5 text-[9px] font-semibold text-slate-700">
                          Phone: {settings.business_phone}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* CUSTOMER */}
                <div className="min-w-0 border-l border-slate-200 pl-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[8px] font-bold uppercase tracking-[1.4px] text-slate-400">
                      Customer Details
                    </span>
                    <span className="rounded border border-slate-300 px-1.5 py-0.5 text-[7.5px] font-extrabold tracking-wider text-slate-800">
                      {status}
                    </span>
                  </div>

                  <div className="mt-0.5 break-words text-[13.5px] font-extrabold leading-tight text-[#20223A]">
                    {customer?.name || "Customer"}
                  </div>

                  <div className="mt-0.5 space-y-0.5 text-[8.5px] leading-snug text-slate-600">
                    <div>
                      Mobile: <strong className="text-slate-800">{safeText(customer?.phone)}</strong>
                      {customer?.code && (
                        <span className="ml-2">
                          · ID: <strong className="text-slate-800">{customer.code}</strong>
                        </span>
                      )}
                    </div>

                    <div className="[overflow-wrap:anywhere]">
                      Address: {safeText(customer?.address || customer?.area)}
                    </div>

                    <div>
                      Billing Period:{" "}
                      <strong className="text-slate-900">
                        {formatDate(invoice.period_start)} –{" "}
                        {formatDate(invoice.period_end)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* EXTRA ACCOUNT INFO */}
              {(customer?.security_deposit != null ||
                customer?.balance_product != null ||
                invoice?.balance_product != null ||
                invoice?.closing_jar_balance != null) && (
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-1 text-[8px] text-slate-600">
                  <div>
                    <strong className="text-slate-800">Security Deposit:</strong>{" "}
                    {safeMoney(customer?.security_deposit)}
                  </div>
                  <div>
                    <strong className="text-slate-800">Balance Product Qty:</strong>{" "}
                    {safeText(
                      invoice?.balance_product ??
                        invoice?.closing_jar_balance ??
                        customer?.balance_product
                    )}
                  </div>
                </div>
              )}
            </header>

            {/* 2. MONTHLY 31-DAY PRODUCT DELIVERY MATRIX */}
            <section className="mt-2.5">
              <div className="mb-1 flex items-baseline justify-between gap-3 border-b border-slate-300 pb-0.5">
                <h2 className="text-[9px] font-extrabold uppercase tracking-[1px] text-[#20223A]">
                  Monthly Daily Delivery Matrix
                </h2>
                <span className="text-[8px] font-bold text-slate-700">
                  Delivered: {dailyReport.totalDelivered} · Returned:{" "}
                  {dailyReport.totalReturned}
                </span>
              </div>

              {dailyReport.months.length ? (
                dailyReport.months.map((month) => (
                  <div key={month.key} className="mt-1">
                    <div className="text-[7.5px] font-extrabold uppercase tracking-wide text-slate-600">
                      {month.label}
                    </div>
                    {renderDailyTable(month, month.firstHalf, "01 – 16")}
                    {renderDailyTable(
                      month,
                      month.secondHalf,
                      `17 – ${month.secondHalf.at(-1) || 31}`
                    )}
                  </div>
                ))
              ) : (
                <p className="py-2 text-center text-[8px] text-slate-400">
                  No delivery-linked product records found for this billing period.
                </p>
              )}
            </section>

            {/* 3. PRODUCT & CHARGES SUMMARY */}
            <section className="mt-2.5">
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <h2 className="text-[9px] font-extrabold uppercase tracking-[1px] text-[#20223A]">
                  Product & Charges Breakdown
                </h2>
                <span className="text-[7.5px] text-slate-400">
                  {groupedItems.regularItems.length} item type(s)
                </span>
              </div>

              <table className="w-full table-fixed border-collapse border border-slate-200">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50 text-[7.5px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="w-[44%] px-2.5 py-1 text-left">
                      Product / Charge Description
                    </th>
                    <th className="w-[18%] px-2 py-1 text-right">
                      Delivered / Ret
                    </th>
                    <th className="w-[18%] px-2 py-1 text-right">Rate / Unit</th>
                    <th className="w-[20%] px-2.5 py-1 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {groupedItems.regularItems.length ? (
                    groupedItems.regularItems.map((item, index) => (
                      <tr
                        key={`regular-${item.description}-${item.rate}-${index}`}
                        className="text-[8.5px] text-slate-800"
                      >
                        <td className="px-2.5 py-1 font-semibold">
                          {item.description}
                        </td>
                        <td className="px-2 py-1 text-right tabular-nums">
                          <strong>{item.deliveredQuantity || 1}</strong>
                          {item.returnedQuantity > 0 && (
                            <span className="ml-1 text-[7.5px] text-slate-500">
                              / {item.returnedQuantity} ret
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1 text-right tabular-nums text-slate-600">
                          {formatCurrency(item.rate)}
                        </td>
                        <td className="px-2.5 py-1 text-right font-extrabold tabular-nums text-[#20223A]">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-2.5 py-2 text-center text-[8px] text-slate-400"
                      >
                        No product or charge line items available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            {/* 3A. LOST JAR DETAILS */}
            {groupedItems.lostItems.length > 0 && (
              <section className="mt-2">
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <h2 className="text-[8.5px] font-extrabold uppercase tracking-[1px] text-[#20223A]">
                    Lost Jar Charges
                  </h2>
                  <span className="text-[7.5px] text-slate-500">
                    {groupedItems.lostItems.length} item type(s)
                  </span>
                </div>

                <table className="w-full table-fixed border-collapse border border-slate-200">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-[7.5px] font-bold uppercase tracking-wider text-slate-600">
                      <th className="w-[44%] px-2.5 py-1 text-left">
                        Jar Type
                      </th>
                      <th className="w-[18%] px-2 py-1 text-right">Lost Qty</th>
                      <th className="w-[18%] px-2 py-1 text-right">Rate</th>
                      <th className="w-[20%] px-2.5 py-1 text-right">Amount</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200">
                    {groupedItems.lostItems.map((item, index) => (
                      <tr
                        key={`lost-${item.description}-${item.rate}-${index}`}
                        className="text-[8.5px] text-slate-800"
                      >
                        <td className="px-2.5 py-1 font-semibold">
                          {item.description}
                        </td>
                        <td className="px-2 py-1 text-right font-bold tabular-nums">
                          {item.lostQuantity > 0 ? item.lostQuantity : "—"}
                        </td>
                        <td className="px-2 py-1 text-right tabular-nums text-slate-600">
                          {formatCurrency(item.rate)}
                        </td>
                        <td className="px-2.5 py-1 text-right font-extrabold tabular-nums text-[#20223A]">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* 4. PAYMENT OPTIONS (LARGE QR SCANNER + BANK) & AMOUNT SUMMARY */}
            <section className="mt-2.5 grid grid-cols-[1.22fr_0.78fr] items-stretch gap-3">
              {/* Large QR Scanner + Compact Bank Details */}
              <div className="min-w-0 rounded-lg border border-slate-200 p-2">
                <h2 className="text-[8px] font-extrabold uppercase tracking-[1px] text-[#20223A]">
                  Payment Information
                </h2>

                <div className="mt-1.5 grid grid-cols-[138px_minmax(0,1fr)] items-center gap-2.5">
                  <div className="flex flex-col items-center rounded border border-slate-200 bg-slate-50/50 p-1.5">
                    <span className="mb-1 text-[7px] font-extrabold uppercase tracking-wider text-[#20223A]">
                      Scan & Pay (UPI)
                    </span>

                    {settings?.payment_qr_url ? (
                      <img
                        src={settings.payment_qr_url}
                        alt="Amrit Jal payment QR code"
                        crossOrigin="anonymous"
                        className="h-[118px] w-[118px] rounded bg-white p-0.5 object-contain"
                      />
                    ) : (
                      <div className="flex h-[118px] w-[118px] items-center justify-center rounded border border-dashed border-slate-300 bg-white text-center text-[7.5px] text-slate-400">
                        QR Not Added
                      </div>
                    )}

                    {settings?.upi_id && (
                      <p className="mt-1 w-full break-all text-center text-[7px] font-bold text-slate-800">
                        {settings.upi_id}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1 border-l border-slate-200 pl-2.5">
                    <div className="text-[7px] font-extrabold uppercase tracking-wider text-slate-500">
                      Bank Transfer Details
                    </div>

                    {bankDetailsList.length > 0 ? (
                      bankDetailsList.map(([label, value]) => (
                        <div key={label} className="text-[7.5px] leading-tight">
                          <span className="block text-[6.5px] uppercase text-slate-400">
                            {label}
                          </span>
                          <strong className="break-all text-slate-800">
                            {value}
                          </strong>
                        </div>
                      ))
                    ) : (
                      <p className="text-[7.5px] text-slate-400">
                        Bank details not configured.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Totals Box */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 p-2.5">
                <div className="space-y-1 text-[8.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <strong className="tabular-nums text-slate-800">
                      {formatCurrency(subtotal)}
                    </strong>
                  </div>

                  {previousOutstanding > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Prev. Outstanding</span>
                      <strong className="tabular-nums text-slate-800">
                        {formatCurrency(previousOutstanding)}
                      </strong>
                    </div>
                  )}

                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Discount</span>
                      <strong className="tabular-nums text-slate-800">
                        − {formatCurrency(discount)}
                      </strong>
                    </div>
                  )}

                  {tax > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tax</span>
                      <strong className="tabular-nums text-slate-800">
                        + {formatCurrency(tax)}
                      </strong>
                    </div>
                  )}

                  <div className="mt-1 flex items-center justify-between rounded bg-[#20223A] px-2 py-1.5 text-white">
                    <span className="text-[8px] font-bold uppercase tracking-wider">
                      Total Invoice
                    </span>
                    <strong className="text-[11px] font-black tabular-nums">
                      {formatCurrency(totalAmount)}
                    </strong>
                  </div>

                  <div className="flex justify-between pt-0.5">
                    <span className="text-slate-500">Amount Paid</span>
                    <strong className="tabular-nums text-slate-800">
                      {formatCurrency(amountPaid)}
                    </strong>
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-slate-600">
                    Amount To Pay
                  </span>
                  <strong className="text-[13px] font-black tabular-nums text-[#20223A]">
                    {formatCurrency(balanceDue)}
                  </strong>
                </div>
              </div>
            </section>

            {/* 5. REMARK & SIGNATURE */}
            <section className="mt-2 grid grid-cols-[1fr_145px] items-end gap-3 border-t border-slate-200 pt-2">
              <div className="min-w-0">
                <p className="text-[7px] font-bold uppercase tracking-wider text-slate-400">
                  Invoice Remark
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-snug text-slate-600">
                  {settings?.invoice_remark?.trim() ||
                    invoice?.notes?.trim() ||
                    "Thank you for your timely payment."}
                </p>
              </div>

              <div className="flex flex-col items-center text-center">
                {data?.signature?.url && !signatureImageFailed ? (
                  <img
                    src={data.signature.url}
                    alt="Authorized signature"
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    onError={() => setSignatureImageFailed(true)}
                    className="h-[30px] max-w-[110px] object-contain"
                  />
                ) : (
                  <div className="mt-5 w-full max-w-[110px] border-b border-slate-300" />
                )}
                <div className="mt-0.5 text-[7.5px] font-bold text-[#20223A]">
                  {settings?.signature_name || "Authorized Signatory"}
                </div>
              </div>
            </section>

            {/* 6. FOOTER */}
            <footer className="mt-2 flex items-center justify-between border-t border-slate-200 pt-1.5 text-[7.5px] text-slate-400">
              <span>Computer-generated monthly billing statement.</span>
              <span className="font-bold text-slate-700">
                Thank you for choosing Amrit Jal!
              </span>
            </footer>
          </div>
        </article>
      </div>
    </main>
  );
}

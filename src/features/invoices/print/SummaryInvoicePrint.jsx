import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileText,
  LoaderCircle,
  Printer,
} from "lucide-react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

import { supabase } from "../../../lib/supabase";
import { getInvoiceById } from "../services/invoiceService";
import {
  formatCurrency,
  formatDate,
  formatInvoiceNumber,
  toNumber,
} from "../utils/invoiceUtils";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const A4_VERTICAL_PADDING_PX = 48; // 24px top + 24px bottom

const money = (value) => formatCurrency(toNumber(value));
const textOrDash = (value) =>
  value === null || value === undefined || String(value).trim() === ""
    ? "—"
    : value;

export default function SummaryInvoicePrint() {
  const { invoiceId } = useParams();

  const paperRef = useRef(null);
  const measureRef = useRef(null);
  const pdfFrameRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fitScale, setFitScale] = useState(1);
  const [scaleReady, setScaleReady] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfError, setPdfError] = useState("");

  // Private invoice page: prevent search indexing.
  useEffect(() => {
    const oldTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const oldDescription = descriptionMeta?.content;
    const oldRobots = robotsMeta?.content;

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = "Invoice Summary | Amrit Jal";
    description.name = "description";
    description.content = "Customer invoice summary.";
    robots.name = "robots";
    robots.content = "noindex, nofollow, noarchive";

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = oldTitle;
      if (descriptionMeta) description.content = oldDescription || "";
      else description.remove();
      if (robotsMeta) robots.content = oldRobots || "";
      else robots.remove();
    };
  }, []);

  // Load invoice, customer, settings, and source delivery quantities.
  useEffect(() => {
    let active = true;

    async function load() {
      if (!invoiceId) {
        setError("Invoice ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");
      setScaleReady(false);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please log in first.");

        const { data: business, error: businessError } = await supabase
          .from("businesses")
          .select("id, name")
          .eq("owner_id", user.id)
          .single();

        if (businessError) throw businessError;

        const invoice = await getInvoiceById(invoiceId, business.id);
        if (!invoice) throw new Error("Invoice not found.");

        const [customerResult, settingsResult, invoiceLinesResult] =
          await Promise.all([
            supabase
              .from("customers")
              .select("name, code, phone, address, area")
              .eq("id", invoice.customer_id)
              .eq("business_id", business.id)
              .maybeSingle(),

            supabase
              .from("business_invoice_settings")
              .select("*")
              .eq("business_id", business.id)
              .maybeSingle(),

            supabase
              .from("invoice_lines")
              .select(
                "id, source_delivery_item_id, product_id, description, quantity, unit_price, line_total"
              )
              .eq("invoice_id", invoice.id)
              .eq("business_id", business.id)
              .order("created_at", { ascending: true }),
          ]);

        if (customerResult.error) throw customerResult.error;
        if (settingsResult.error) throw settingsResult.error;
        if (invoiceLinesResult.error) throw invoiceLinesResult.error;

        const invoiceLines = invoiceLinesResult.data || [];
        const sourceIds = [
          ...new Set(
            invoiceLines
              .map((line) => line.source_delivery_item_id)
              .filter(Boolean)
          ),
        ];

        let deliveryItemById = new Map();

        if (sourceIds.length) {
          const { data: sourceRows, error: sourceError } = await supabase
            .from("delivery_items")
            .select(
              "id, delivery_id, product_id, quantity_delivered, quantity_returned"
            )
            .eq("business_id", business.id)
            .in("id", sourceIds);

          if (sourceError) throw sourceError;

          deliveryItemById = new Map(
            (sourceRows || []).map((row) => [row.id, row])
          );
        }

        const lineById = new Map(
          invoiceLines.map((line) => {
            const source = line.source_delivery_item_id
              ? deliveryItemById.get(line.source_delivery_item_id)
              : null;

            return [
              line.id,
              {
                ...line,
                delivered_quantity: source
                  ? toNumber(source.quantity_delivered)
                  : 0,
                returned_quantity: source
                  ? toNumber(source.quantity_returned)
                  : 0,
              },
            ];
          })
        );

        const invoiceItems = (invoice.items || []).map((item, index) => {
          const linkedLine =
            lineById.get(item.id) ||
            (invoiceLines[index] && lineById.get(invoiceLines[index].id));

          return {
            ...item,
            delivered_quantity: linkedLine
              ? linkedLine.delivered_quantity
              : toNumber(
                  item.delivered_quantity ??
                    item.quantity_delivered ??
                    item.quantity
                ),
            returned_quantity: linkedLine
              ? linkedLine.returned_quantity
              : toNumber(
                  item.returned_quantity ??
                    item.quantity_returned ??
                    item.return_quantity
                ),
            description:
              item.description ||
              linkedLine?.description ||
              item.product_name ||
              item.name ||
              "Delivery",
          };
        });

        if (active) {
          setData({
            invoice: { ...invoice, items: invoiceItems },
            invoiceLines,
            customer: customerResult.data,
            settings: settingsResult.data || {},
            business,
          });
        }
      } catch (loadError) {
        console.error("Summary invoice loading failed:", loadError);
        if (active) {
          setError(loadError.message || "Could not load summary.");
          setData(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  const invoice = data?.invoice;
  const customer = data?.customer;
  const settings = data?.settings || {};
  const business = data?.business;
  const items = invoice?.items || [];

  // Separate delivery items from extra/lost-jar lines
  const { deliveryRows, extraChargeRows } = useMemo(() => {
    const regular = [];
    const extras = [];

    items.forEach((item) => {
      const desc = String(item.description || "").trim();
      const lower = desc.toLowerCase();
      const isLostOrExtra =
        !item.source_delivery_item_id &&
        (lower.startsWith("lost ") || lower === "additional charges");

      if (isLostOrExtra) {
        extras.push({
          description: desc,
          quantity: toNumber(item.quantity),
          rate: toNumber(item.unit_price ?? item.rate),
          amount: toNumber(item.line_total ?? item.amount),
        });
      } else {
        regular.push(item);
      }
    });

    return { deliveryRows: regular, extraChargeRows: extras };
  }, [items]);

  const totals = useMemo(() => {
    const delivered = deliveryRows.reduce(
      (sum, item) =>
        sum +
        toNumber(
          item.delivered_quantity ?? item.quantity_delivered ?? item.quantity
        ),
      0
    );

    const returned = deliveryRows.reduce(
      (sum, item) =>
        sum +
        toNumber(
          item.returned_quantity ??
            item.quantity_returned ??
            item.return_quantity
        ),
      0
    );

    const deliverySubtotal = deliveryRows.reduce(
      (sum, item) => sum + toNumber(item.line_total ?? item.amount),
      0
    );

    const extraTotal = extraChargeRows.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    const subtotal = toNumber(invoice?.subtotal) || deliverySubtotal + extraTotal;
    const discount = toNumber(invoice?.discount_amount);
    const total = toNumber(invoice?.total_amount);
    const paid = toNumber(invoice?.paid_amount ?? invoice?.amount_paid);

    return {
      delivered,
      returned,
      deliverySubtotal,
      extraTotal,
      subtotal,
      discount,
      total,
      paid,
      balance: Math.max(0, total - paid),
    };
  }, [invoice, deliveryRows, extraChargeRows]);

  const customerAddress = [customer?.address, customer?.area]
    .filter(Boolean)
    .join(", ");

  // Product-wise grouped summary
  const summaryItems = useMemo(() => {
    const groups = new Map();

    deliveryRows.forEach((item) => {
      const description =
        item.description || item.product_name || item.name || "Delivery";

      const delivered = toNumber(
        item.delivered_quantity ?? item.quantity_delivered ?? item.quantity
      );

      const returned = toNumber(
        item.returned_quantity ?? item.quantity_returned ?? item.return_quantity
      );

      const rate = toNumber(item.unit_price ?? item.rate);
      const amount = toNumber(
        item.line_total ?? item.amount ?? delivered * rate
      );

      const key = `${String(description).trim().toLowerCase()}__${rate}`;
      const current = groups.get(key) || {
        key,
        description,
        delivered: 0,
        returned: 0,
        rate,
        amount: 0,
      };

      current.delivered += delivered;
      current.returned += returned;
      current.amount += amount;
      groups.set(key, current);
    });

    return [...groups.values()].sort((a, b) =>
      a.description.localeCompare(b.description)
    );
  }, [deliveryRows]);

  const invoiceRemark =
    settings.invoice_remark ||
    invoice?.invoice_remark ||
    invoice?.notes ||
    settings.invoice_terms ||
    "";

  // Measure unscaled natural height & compute exact scale to guarantee 1 A4 page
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

      setFitScale(Math.max(0.45, Math.min(1, computed)));
      setScaleReady(true);
    };

    calculateScale();
    const timer = setTimeout(calculateScale, 150);
    return () => clearTimeout(timer);
  }, [data]);

  // Render A4 sheet into single-page PDF once scale is finalized
  useEffect(() => {
    if (!data || !scaleReady || !paperRef.current) return undefined;

    let cancelled = false;
    let generatedUrl = "";

    async function generatePdf() {
      setPdfGenerating(true);
      setPdfError("");
      setPdfUrl("");

      try {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve))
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

        generatedUrl = URL.createObjectURL(pdf.output("blob"));
        if (!cancelled) setPdfUrl(generatedUrl);
      } catch (generationError) {
        console.error("Summary PDF generation failed:", generationError);
        if (!cancelled) {
          setPdfError(
            generationError?.message || "Unable to generate the PDF."
          );
        }
      } finally {
        if (!cancelled) setPdfGenerating(false);
      }
    }

    void generatePdf();

    return () => {
      cancelled = true;
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [data, fitScale, scaleReady]);

  useEffect(
    () => () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    },
    [pdfUrl]
  );

  const handleDownload = () => {
    if (!pdfUrl) return;

    const anchor = document.createElement("a");
    anchor.href = pdfUrl;
    anchor.download = `${formatInvoiceNumber(
      invoice?.invoice_number || "invoice-summary"
    )}-summary.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handlePrint = () => {
    if (!pdfUrl) return;

    const frameWindow = pdfFrameRef.current?.contentWindow;
    if (!frameWindow) {
      setPdfError("PDF preview is not ready. Please wait or download it.");
      return;
    }

    try {
      frameWindow.focus();
      frameWindow.print();
      setPdfError("");
    } catch (printError) {
      console.error("Summary PDF print failed:", printError);
      handleDownload();
      setPdfError(
        "Direct printing is not supported here. The PDF download has started; print it from your device's PDF viewer."
      );
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center gap-2.5 bg-[#FAF9F5] text-sm font-semibold text-[#20223A]">
        <LoaderCircle size={20} className="animate-spin text-[#4F46E5]" />
        <span>Preparing summary invoice...</span>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
          <div className="flex items-start gap-2.5 text-rose-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="text-sm font-bold">{error || "Invoice not found."}</p>
          </div>
          <Link
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 py-2 text-xs font-bold text-[#20223A] hover:bg-indigo-50 hover:text-[#4F46E5]"
            to={`/invoices/${invoiceId}`}
          >
            <ArrowLeft size={14} />
            <span>Back to Invoice</span>
          </Link>
        </div>
      </main>
    );
  }

  const invoiceNumLabel = formatInvoiceNumber(invoice.invoice_number);

  return (
    <main className="min-h-screen w-full bg-[#FAF9F5] font-sans text-[#20223A]">
      {/* App Toolbar */}
      <div className="no-print sticky top-0 z-30 border-b border-[#E6E3DC] bg-white/95 px-2.5 py-2.5 shadow-2xs backdrop-blur sm:px-4">
        <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-2">
          <Link
            to={`/invoices/${invoiceId}`}
            className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] sm:text-sm"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:justify-start sm:pl-2">
            <div className="hidden size-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[#4F46E5] sm:flex">
              <FileText size={15} />
            </div>
            <div className="min-w-0 text-center sm:text-left">
              <p className="truncate text-xs font-extrabold text-[#20223A] sm:text-sm">
                Summary Invoice · {invoiceNumLabel}
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Guaranteed 1-page A4 print format
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!pdfUrl || pdfGenerating}
              className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] disabled:opacity-50 sm:text-sm"
            >
              <Printer size={15} />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!pdfUrl || pdfGenerating}
              aria-label="Download PDF"
              className="inline-flex h-9.5 items-center justify-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-white px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50 sm:text-sm"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Download PDF</span>
            </button>
          </div>
        </div>
      </div>

      {pdfGenerating && (
        <div className="no-print mx-auto mt-3 flex max-w-[1100px] items-center gap-2 px-3 text-xs font-semibold text-slate-600">
          <LoaderCircle size={16} className="animate-spin text-[#4F46E5]" />
          <span>Fitting invoice cleanly onto 1 A4 page...</span>
        </div>
      )}

      {pdfError && (
        <div
          role="alert"
          className="no-print mx-3 mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 sm:mx-auto sm:max-w-[1100px]"
        >
          {pdfError}
        </div>
      )}

      {pdfUrl ? (
        <section className="no-print mx-auto h-[calc(100dvh-58px)] min-h-[380px] w-full max-w-[1100px] overflow-hidden sm:h-[calc(100dvh-64px)] sm:p-3">
          <div className="h-full overflow-hidden bg-slate-200/80 shadow-2xs sm:rounded-2xl sm:border sm:border-[#E6E3DC]">
            <iframe
              ref={pdfFrameRef}
              title="Invoice summary PDF preview"
              src={`${pdfUrl}#toolbar=1&navpanes=0&view=FitH`}
              className="block h-full w-full border-0"
            />
          </div>
        </section>
      ) : null}

      {/* ================================================================
          GUARANTEED 1-PAGE A4 PRINT SHEET (AUTO-FITTED & HIGH-DENSITY)
      ================================================================ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-100000px] top-0 z-[-1]"
      >
        <article
          ref={paperRef}
          className="box-border overflow-hidden bg-white px-[34px] py-[24px] text-slate-900"
          style={{ width: `${A4_WIDTH_PX}px`, height: `${A4_HEIGHT_PX}px` }}
        >
          <div
            ref={measureRef}
            className="origin-top-left"
            style={{
              width: `${(A4_WIDTH_PX - 68) / fitScale}px`,
              transform: `scale(${fitScale})`,
            }}
          >
            {/* 1. Header */}
            <header className="flex items-start justify-between gap-6 border-b-2 border-[#20223A] pb-3">
              <div className="flex min-w-0 items-center gap-3">
                {settings.business_logo_url && (
                  <img
                    src={settings.business_logo_url}
                    alt="Business logo"
                    crossOrigin="anonymous"
                    onLoad={() => {
                      if (measureRef.current) {
                        const avail = A4_HEIGHT_PX - A4_VERTICAL_PADDING_PX;
                        const nat = measureRef.current.scrollHeight;
                        if (nat > avail) {
                          setFitScale(
                            Math.max(0.45, Number((avail / nat).toFixed(4)))
                          );
                        }
                      }
                    }}
                    className="h-[50px] w-[50px] shrink-0 rounded-lg border border-slate-200 object-contain p-1"
                  />
                )}
                <div className="min-w-0">
                  <h1 className="text-[20px] font-black tracking-tight text-[#20223A]">
                    {business.name || "AMRIT JAL"}
                  </h1>
                  {settings.business_address && (
                    <p className="mt-0.5 max-w-[420px] text-[9.5px] leading-snug text-slate-500">
                      {settings.business_address}
                    </p>
                  )}
                  {settings.business_phone && (
                    <p className="mt-0.5 text-[9.5px] font-medium text-slate-600">
                      Phone: {settings.business_phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-[9px] font-bold uppercase tracking-[2px] text-slate-400">
                  Summary Invoice
                </p>
                <p className="mt-0.5 text-[17px] font-black tabular-nums text-[#20223A]">
                  {invoiceNumLabel}
                </p>
                <p className="mt-0.5 text-[9.5px] text-slate-500">
                  Date:{" "}
                  <strong className="text-slate-800">
                    {formatDate(invoice.invoice_date)}
                  </strong>
                </p>
                <p className="mt-1 inline-block rounded border border-slate-300 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-700">
                  {String(invoice.status || "Issued").replace("_", " ")}
                </p>
              </div>
            </header>

            {/* 2. Bill To & Billing Period */}
            <section className="mt-3 grid grid-cols-2 gap-5 border-b border-slate-200 pb-3">
              <div>
                <p className="text-[8px] font-bold uppercase tracking-[1.5px] text-slate-400">
                  Billed To
                </p>
                <p className="mt-0.5 text-[14px] font-extrabold text-[#20223A]">
                  {customer?.name || "Customer"}
                </p>
                <div className="mt-0.5 space-y-0.5 text-[9.5px] text-slate-600">
                  {customer?.code && (
                    <p>
                      Customer ID:{" "}
                      <strong className="text-slate-800">{customer.code}</strong>
                    </p>
                  )}
                  {customer?.phone && <p>Phone: {customer.phone}</p>}
                  {customerAddress && (
                    <p className="max-w-[330px] leading-snug text-slate-500">
                      {customerAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-l border-slate-200 pl-5">
                <p className="text-[8px] font-bold uppercase tracking-[1.5px] text-slate-400">
                  Billing Period & Details
                </p>
                <div className="mt-1 space-y-1 text-[9.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Period From</span>
                    <strong className="text-slate-800">
                      {formatDate(invoice.period_start)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Period To</span>
                    <strong className="text-slate-800">
                      {formatDate(invoice.period_end)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Delivery Entries</span>
                    <strong className="text-slate-800">
                      {deliveryRows.length} records
                    </strong>
                  </div>
                  {invoice.due_date && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Due Date</span>
                      <strong className="text-slate-800">
                        {formatDate(invoice.due_date)}
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* 3. Product-Wise Summary Table */}
            <section className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <h2 className="text-[9.5px] font-extrabold uppercase tracking-[1.2px] text-[#20223A]">
                  Product-Wise Delivery Summary
                </h2>
                <span className="text-[8.5px] text-slate-400">
                  {summaryItems.length} item{summaryItems.length === 1 ? "" : "s"}
                </span>
              </div>

              <table className="w-full table-fixed border-collapse border border-slate-200">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50 text-[8.5px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="w-[38%] px-3 py-1.5 text-left">
                      Product / Item
                    </th>
                    <th className="w-[15%] px-2 py-1.5 text-right">Delivered</th>
                    <th className="w-[15%] px-2 py-1.5 text-right">Returned</th>
                    <th className="w-[15%] px-2 py-1.5 text-right">Rate</th>
                    <th className="w-[17%] px-3 py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {summaryItems.length ? (
                    summaryItems.map((item) => (
                      <tr key={item.key} className="text-[9.5px]">
                        <td className="px-3 py-1.5 font-semibold text-slate-800">
                          {item.description}
                        </td>
                        <td className="px-2 py-1.5 text-right font-bold tabular-nums text-slate-900">
                          {item.delivered}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">
                          {item.returned > 0 ? item.returned : "—"}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums text-slate-600">
                          {money(item.rate)}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold tabular-nums text-slate-900">
                          {money(item.amount)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-3 py-4 text-center text-[9.5px] text-slate-400"
                      >
                        No delivery entries found.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 bg-slate-50 text-[9.5px] font-extrabold text-[#20223A]">
                    <td className="px-3 py-1.5 text-left">Delivery Total</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {totals.delivered}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums">
                      {totals.returned}
                    </td>
                    <td />
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {money(totals.deliverySubtotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </section>

            {/* 4. Lost Jar & Additional Charges Table (Only if present) */}
            {extraChargeRows.length > 0 && (
              <section className="mt-2.5">
                <div className="mb-1 flex items-center justify-between">
                  <h2 className="text-[9px] font-extrabold uppercase tracking-[1.2px] text-[#20223A]">
                    Lost Jars & Additional Charges
                  </h2>
                </div>

                <table className="w-full table-fixed border-collapse border border-slate-200">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[8px] font-bold uppercase tracking-wider text-slate-600">
                      <th className="w-[53%] px-3 py-1 text-left">
                        Charge Description
                      </th>
                      <th className="w-[15%] px-2 py-1 text-right">Qty</th>
                      <th className="w-[15%] px-2 py-1 text-right">Rate</th>
                      <th className="w-[17%] px-3 py-1 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {extraChargeRows.map((row, idx) => (
                      <tr key={idx} className="text-[9px]">
                        <td className="px-3 py-1 font-semibold text-slate-800">
                          {row.description}
                        </td>
                        <td className="px-2 py-1 text-right tabular-nums text-slate-700">
                          {row.quantity}
                        </td>
                        <td className="px-2 py-1 text-right tabular-nums text-slate-600">
                          {money(row.rate)}
                        </td>
                        <td className="px-3 py-1 text-right font-bold tabular-nums text-slate-900">
                          {money(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {/* 5. Payment Info (Large QR Scanner + Compact Bank Details) & Invoice Totals */}
            <section className="mt-3 grid grid-cols-[1.22fr_0.78fr] items-stretch gap-3.5">
              {/* Payment Information */}
              <div className="min-w-0 rounded-lg border border-slate-200 p-2.5">
                <h2 className="text-[8.5px] font-extrabold uppercase tracking-[1.2px] text-[#20223A]">
                  Payment Information
                </h2>

                <div className="mt-2 grid grid-cols-[144px_minmax(0,1fr)] items-center gap-3">
                  {/* Large Prominent QR Scanner */}
                  <div className="flex flex-col items-center rounded-lg border border-slate-200 bg-slate-50/50 p-1.5">
                    <p className="mb-1 text-[7.5px] font-extrabold uppercase tracking-wider text-[#20223A]">
                      Scan & Pay (UPI)
                    </p>

                    {settings.payment_qr_url ? (
                      <img
                        src={settings.payment_qr_url}
                        alt="Payment QR code"
                        crossOrigin="anonymous"
                        className="h-[124px] w-[124px] rounded bg-white p-1 object-contain"
                      />
                    ) : (
                      <div className="flex h-[124px] w-[124px] items-center justify-center rounded border border-dashed border-slate-300 bg-white text-center text-[8px] text-slate-400">
                        QR Not Added
                      </div>
                    )}

                    {settings.upi_id && (
                      <p className="mt-1 w-full break-all text-center text-[7.5px] font-bold text-slate-800">
                        {settings.upi_id}
                      </p>
                    )}
                  </div>

                  {/* Compact Bank Details */}
                  <div className="min-w-0 space-y-1.5 border-l border-slate-200 pl-3">
                    <p className="text-[7.5px] font-extrabold uppercase tracking-wider text-slate-500">
                      Bank Transfer Details
                    </p>

                    {[
                      ["Account Name", settings.bank_account_name],
                      ["Bank Name", settings.bank_name],
                      ["Account No.", settings.bank_account_number],
                      ["IFSC Code", settings.bank_ifsc],
                      ["UPI Phone", settings.upi_phone],
                    ]
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div key={label} className="text-[8px] leading-tight">
                          <span className="block text-[6.5px] uppercase tracking-wide text-slate-400">
                            {label}
                          </span>
                          <strong className="break-all text-slate-800">
                            {textOrDash(value)}
                          </strong>
                        </div>
                      ))}

                    {!settings.bank_account_name &&
                      !settings.bank_name &&
                      !settings.bank_account_number &&
                      !settings.bank_ifsc && (
                        <p className="text-[8px] text-slate-400">
                          Bank details not configured.
                        </p>
                      )}
                  </div>
                </div>
              </div>

              {/* Totals Box */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 p-2.5">
                <div className="space-y-1.5 text-[9px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Delivery Subtotal</span>
                    <strong className="tabular-nums text-slate-800">
                      {money(totals.deliverySubtotal)}
                    </strong>
                  </div>

                  {totals.extraTotal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Lost Jars & Extras
                      </span>
                      <strong className="tabular-nums text-slate-800">
                        + {money(totals.extraTotal)}
                      </strong>
                    </div>
                  )}

                  {totals.discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Discount</span>
                      <strong className="tabular-nums text-slate-800">
                        − {money(totals.discount)}
                      </strong>
                    </div>
                  )}

                  <div className="mt-1 flex items-center justify-between rounded bg-[#20223A] px-2.5 py-1.5 text-white">
                    <span className="text-[8.5px] font-bold uppercase tracking-wider">
                      Total Invoice
                    </span>
                    <strong className="text-[11.5px] font-black tabular-nums">
                      {money(totals.total)}
                    </strong>
                  </div>

                  <div className="flex justify-between pt-0.5">
                    <span className="text-slate-500">Amount Paid</span>
                    <strong className="tabular-nums text-slate-800">
                      {money(totals.paid)}
                    </strong>
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-600">
                    Balance Due
                  </span>
                  <strong className="text-[13.5px] font-black tabular-nums text-[#20223A]">
                    {money(totals.balance)}
                  </strong>
                </div>
              </div>
            </section>

            {/* 6. Notes / Remark */}
            {invoiceRemark && (
              <section className="mt-2.5 rounded-lg border border-slate-200 px-3 py-1.5">
                <p className="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">
                  Notes & Terms
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-snug text-slate-600">
                  {invoiceRemark}
                </p>
              </section>
            )}

            {/* 7. Footer */}
            <footer className="mt-2.5 flex items-center justify-between border-t border-slate-200 pt-2 text-[8px] text-slate-400">
              <span>Computer-generated invoice summary.</span>
              <span className="font-bold text-slate-700">
                Thank you for your business!
              </span>
            </footer>
          </div>
        </article>
      </div>
    </main>
  );
}

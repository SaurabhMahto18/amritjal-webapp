import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileText,
  LoaderCircle,
  Printer,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { resolvePrivateSignature, SIGNATURE_UNAVAILABLE } from "../../../lib/supabase/signatureStorage.js";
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
const A4_VERTICAL_PADDING_PX = 44;

const money = (value) => formatCurrency(toNumber(value));
const textOrDash = (value) =>
  value === null || value === undefined || String(value).trim() === ""
    ? "—"
    : value;

export default function StandardInvoicePrint() {
  const { invoiceId } = useParams();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [signatureImageFailed, setSignatureImageFailed] = useState(false);

  const invoicePaperRef = useRef(null);
  const measureRef = useRef(null);
  const pdfFrameRef = useRef(null);

  const [fitScale, setFitScale] = useState(1);
  const [scaleReady, setScaleReady] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfError, setPdfError] = useState("");

  // PRIVATE INVOICE SEO
  useEffect(() => {
    const previousTitle = document.title;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const robotsMeta = document.querySelector('meta[name="robots"]');
    const previousDescription = descriptionMeta?.getAttribute("content");
    const previousRobots = robotsMeta?.getAttribute("content");

    const description = descriptionMeta || document.createElement("meta");
    const robots = robotsMeta || document.createElement("meta");

    document.title = "Standard Invoice Print | JalVyapar";
    description.name = "description";
    description.content =
      "Preview and print customer invoices in the JalVyapar business console.";
    robots.name = "robots";
    robots.content = "noindex, nofollow, noarchive";

    if (!descriptionMeta) document.head.appendChild(description);
    if (!robotsMeta) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (descriptionMeta) {
        description.setAttribute("content", previousDescription || "");
      } else {
        description.remove();
      }
      if (robotsMeta) {
        robots.setAttribute("content", previousRobots || "");
      } else {
        robots.remove();
      }
    };
  }, []);

  // FETCH INVOICE DATA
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
      setSignatureImageFailed(false);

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
          .maybeSingle();

        if (businessError) throw businessError;
        if (!business) throw new Error("Business profile not found.");

        const invoice = await getInvoiceById(invoiceId, business.id);
        if (!invoice) throw new Error("Invoice not found.");

        const [customerResult, settingsResult, sourceLinesResult] =
          await Promise.all([
            supabase
              .from("customers")
              .select("name, code, phone, address, area")
              .eq("id", invoice.customer_id)
              .maybeSingle(),

            supabase
              .from("business_invoice_settings")
              .select("*")
              .eq("business_id", business.id)
              .maybeSingle(),

            supabase
              .from("invoice_lines")
              .select("id, source_delivery_item_id")
              .eq("invoice_id", invoice.id)
              .eq("business_id", business.id),
          ]);

        if (customerResult.error) throw customerResult.error;
        if (settingsResult.error) throw settingsResult.error;
        if (sourceLinesResult.error) throw sourceLinesResult.error;

        const invoiceLineSources = sourceLinesResult.data || [];
        const sourceDeliveryItemIds = [
          ...new Set(
            invoiceLineSources
              .map((line) => line.source_delivery_item_id)
              .filter(Boolean)
          ),
        ];

        let deliveryItemById = new Map();

        if (sourceDeliveryItemIds.length > 0) {
          const { data: sourceDeliveryItems, error: deliveryItemsError } =
            await supabase
              .from("delivery_items")
              .select("id, quantity_delivered, quantity_returned")
              .eq("business_id", business.id)
              .in("id", sourceDeliveryItemIds);

          if (deliveryItemsError) throw deliveryItemsError;

          deliveryItemById = new Map(
            (sourceDeliveryItems || []).map((row) => [row.id, row])
          );
        }

        const sourceByInvoiceLineId = new Map(
          invoiceLineSources.map((line) => [
            line.id,
            line.source_delivery_item_id
              ? deliveryItemById.get(line.source_delivery_item_id) || null
              : null,
          ])
        );

        invoice.items = (invoice.items || []).map((item) => {
          const source = sourceByInvoiceLineId.get(item.id);

          return {
            ...item,
            delivered_quantity: source
              ? toNumber(source.quantity_delivered)
              : toNumber(
                  item.delivered_quantity ??
                    item.quantity_delivered ??
                    item.quantity
                ),
            returned_quantity: source
              ? toNumber(source.quantity_returned)
              : toNumber(
                  item.returned_quantity ??
                    item.quantity_returned ??
                    item.return_quantity
                ),
          };
        });

        const signature = await resolvePrivateSignature(settingsResult.data?.signature_image_url, {
          ownerId: user.id, businessId: business.id,
          supabaseUrl: import.meta.env.VITE_SUPABASE_URL, storage: supabase.storage,
        });
        if (active) {
          setData({
            invoice,
            customer: customerResult.data,
            settings: settingsResult.data || {},
            signature,
            business,
          });
        }
      } catch (loadError) {
        console.error("Standard invoice loading failed:", loadError);
        if (active) {
          setError(loadError?.message || "Could not load invoice.");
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

  const items = data?.invoice?.items || [];

  // Calculate delivered & returned totals excluding lost-jar lines
  const { totalQuantity, totalReturnedQuantity, deliveryCount } = useMemo(() => {
    return items.reduce(
      (totals, item) => {
        const description = String(item.description || "")
          .toLowerCase()
          .trim();

        const isExtra =
          !item.source_delivery_item_id &&
          (/\blost\b/.test(description) || description === "additional charges");

        if (isExtra) return totals;

        totals.deliveryCount += 1;
        totals.totalQuantity += toNumber(
          item.delivered_quantity ?? item.quantity
        );
        totals.totalReturnedQuantity += toNumber(
          item.returned_quantity ??
            item.quantity_returned ??
            item.return_quantity
        );

        return totals;
      },
      { totalQuantity: 0, totalReturnedQuantity: 0, deliveryCount: 0 }
    );
  }, [items]);

  // Measure unscaled natural height & compute exact scale so 31+ rows fit on 1 A4 page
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

      setFitScale(Math.max(0.42, Math.min(1, computed)));
      setScaleReady(true);
    };

    calculateScale();
    const timer = setTimeout(calculateScale, 150);
    return () => clearTimeout(timer);
  }, [data]);

  // GENERATE SINGLE-PAGE A4 PDF
  useEffect(() => {
    if (!data || !scaleReady || !invoicePaperRef.current) return undefined;

    let cancelled = false;
    let generatedUrl = "";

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
          invoicePaperRef.current?.querySelectorAll("img") || []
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

        if (cancelled || !invoicePaperRef.current) return;

        const canvas = await html2canvas(invoicePaperRef.current, {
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

        generatedUrl = URL.createObjectURL(blob);
        setPdfUrl(generatedUrl);
      } catch (generationError) {
        console.error(
          "Standard invoice PDF generation failed:",
          generationError
        );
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
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [data, fitScale, scaleReady]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center gap-2.5 bg-[#FAF9F5] text-sm font-semibold text-[#20223A]">
        <LoaderCircle className="animate-spin text-[#4F46E5]" size={20} />
        <span>Preparing standard invoice...</span>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF9F5] p-4">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
          <div className="flex items-start gap-2.5 text-rose-700">
            <AlertCircle className="mt-0.5 shrink-0" size={19} />
            <div>
              <h2 className="text-sm font-extrabold text-[#20223A]">
                Invoice unavailable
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

  const { invoice, customer, settings, business } = data;

  const subtotal = toNumber(invoice.subtotal);
  const discount = toNumber(invoice.discount_amount);
  const charges = toNumber(invoice.additional_charges);
  const total = toNumber(invoice.total_amount);
  const paid = toNumber(invoice.paid_amount ?? invoice.amount_paid);
  const balance = Math.max(0, total - paid);

  const notes = String(settings.invoice_remark || invoice.notes || "").trim();
  const terms = String(settings.invoice_terms || "").trim();
  const status = String(invoice.status || "Unpaid").replaceAll("_", " ");
  const invoiceNumLabel = formatInvoiceNumber(invoice.invoice_number);

  const paymentDetails = [
    ["Account Name", settings.bank_account_name],
    ["Bank Name", settings.bank_name],
    ["Account No.", settings.bank_account_number],
    ["IFSC Code", settings.bank_ifsc],
    ["UPI Phone", settings.upi_phone],
  ].filter(([, value]) => value);

  const customerAddress = [customer?.address, customer?.area]
    .filter(Boolean)
    .join(", ");

  const handlePrint = () => {
    if (!pdfUrl) return;
    const frameWindow = pdfFrameRef.current?.contentWindow;

    if (!frameWindow) {
      setPdfError(
        "PDF preview is not ready. Please download the invoice and print it from your device's PDF viewer."
      );
      return;
    }

    try {
      frameWindow.focus();
      frameWindow.print();
      setPdfError("");
    } catch (printError) {
      console.error("Standard invoice print failed:", printError);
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
    link.download = `${invoiceNumLabel || "invoice"}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <main className="min-h-[100dvh] w-full bg-[#FAF9F5] font-sans text-[#20223A]">
      {/* APP TOOLBAR */}
      <header className="sticky top-0 z-30 border-b border-[#E6E3DC] bg-white/95 px-2.5 py-2.5 shadow-2xs backdrop-blur print:hidden sm:px-4">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-2">
          <Link
            to={`/invoices/${invoiceId}`}
            className="inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5] sm:text-sm"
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
                Standard Invoice · {invoiceNumLabel}
              </p>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Single-page A4 print format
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
              aria-label="Download invoice PDF"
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
          <span>Fitting invoice cleanly onto 1 A4 page...</span>
        </div>
      )}

      {(data.signature?.warning || signatureImageFailed) && (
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
              title="Standard invoice PDF preview"
              src={`${pdfUrl}#toolbar=1&navpanes=0&view=FitH`}
              className="block h-full min-h-0 w-full border-0"
            />
          </div>
        </section>
      ) : !pdfGenerating && !pdfError ? (
        <div className="flex min-h-[55vh] items-center justify-center text-sm text-slate-500">
          Preparing PDF preview...
        </div>
      ) : null}

      {/* ================================================================
          CLEAN, MINIMAL 1-PAGE A4 PRINT SHEET (AUTO-FITTED + LARGE QR)
      ================================================================ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[-100000px] top-0 z-[-1]"
      >
        <article
          ref={invoicePaperRef}
          className="box-border overflow-hidden bg-white px-[34px] py-[22px] text-slate-900"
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
            {/* 1. CLEAN HEADER */}
            <header className="flex items-start justify-between gap-6 border-b-2 border-[#20223A] pb-3">
              <div className="flex min-w-0 items-center gap-3">
                {settings.business_logo_url && (
                  <img
                    src={settings.business_logo_url}
                    alt={`${business.name || "Business"} logo`}
                    crossOrigin="anonymous"
                    onLoad={() => {
                      if (measureRef.current) {
                        const avail = A4_HEIGHT_PX - A4_VERTICAL_PADDING_PX;
                        const nat = measureRef.current.scrollHeight;
                        if (nat > avail) {
                          setFitScale(
                            Math.max(0.42, Number((avail / nat).toFixed(4)))
                          );
                        }
                      }
                    }}
                    className="h-[50px] w-[50px] shrink-0 rounded-lg border border-slate-200 object-contain p-1"
                  />
                )}

                <div className="min-w-0">
                  <p className="text-[8.5px] font-bold uppercase tracking-[2px] text-slate-400">
                    Tax / Delivery Invoice
                  </p>
                  <h1 className="mt-0.5 text-[20px] font-black leading-tight tracking-tight text-[#20223A]">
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
                  Invoice
                </p>
                <h2 className="mt-0.5 text-[18px] font-black tabular-nums tracking-tight text-[#20223A]">
                  {invoiceNumLabel}
                </h2>
                <p className="mt-0.5 text-[9.5px] text-slate-500">
                  Date:{" "}
                  <strong className="text-slate-800">
                    {formatDate(invoice.invoice_date)}
                  </strong>
                </p>
                <span className="mt-1 inline-block rounded border border-slate-300 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-700">
                  {status}
                </span>
              </div>
            </header>

            {/* 2. BILL TO & BILLING PERIOD */}
            <section className="mt-3 grid grid-cols-2 gap-5 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <p className="text-[8px] font-bold uppercase tracking-[1.5px] text-slate-400">
                  Billed To
                </p>
                <h3 className="mt-0.5 text-[14px] font-extrabold text-[#20223A]">
                  {customer?.name || "Customer"}
                </h3>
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

              <div className="min-w-0 border-l border-slate-200 pl-5">
                <p className="text-[8px] font-bold uppercase tracking-[1.5px] text-slate-400">
                  Billing Period & Jar Summary
                </p>
                <div className="mt-1 space-y-1 text-[9.5px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Billing Period</span>
                    <strong className="text-slate-800">
                      {formatDate(invoice.period_start)} –{" "}
                      {formatDate(invoice.period_end)}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">Due Date</span>
                    <strong className="text-slate-800">
                      {formatDate(invoice.due_date || invoice.invoice_date)}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      Deliveries ({deliveryCount} entries)
                    </span>
                    <strong className="text-slate-900">
                      {totalQuantity} Delivered · {totalReturnedQuantity}{" "}
                      Returned
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. LINE ITEMS TABLE (HIGH-DENSITY SO 31+ DAYS FIT EASILY) */}
            <section className="mt-3">
              <div className="mb-1 flex items-center justify-between">
                <h3 className="text-[9.5px] font-extrabold uppercase tracking-[1.2px] text-[#20223A]">
                  Invoice Line Items
                </h3>
                <span className="text-[8.5px] text-slate-400">
                  {items.length} item{items.length === 1 ? "" : "s"}
                </span>
              </div>

              <table className="w-full table-fixed border-collapse border border-slate-200">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-50 text-[8.5px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="w-[15%] px-2.5 py-1.5 text-left">Date</th>
                    <th className="w-[41%] px-2.5 py-1.5 text-left">
                      Description
                    </th>
                    <th className="w-[14%] px-2 py-1.5 text-right">
                      Delivered / Ret
                    </th>
                    <th className="w-[14%] px-2 py-1.5 text-right">Rate</th>
                    <th className="w-[16%] px-2.5 py-1.5 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {items.length ? (
                    items.map((item, index) => {
                      const delQty = toNumber(
                        item.delivered_quantity ?? item.quantity
                      );
                      const retQty = toNumber(
                        item.returned_quantity ??
                          item.quantity_returned ??
                          item.return_quantity
                      );

                      return (
                        <tr
                          key={
                            item.id || `${item.delivery_date || "line"}-${index}`
                          }
                          className="text-[9px] leading-tight"
                        >
                          <td className="whitespace-nowrap px-2.5 py-1 text-slate-500">
                            {formatDate(item.delivery_date)}
                          </td>

                          <td className="truncate px-2.5 py-1 font-semibold text-slate-800">
                            {item.description || "Water jar delivery"}
                          </td>

                          <td className="whitespace-nowrap px-2 py-1 text-right font-bold tabular-nums text-slate-900">
                            {delQty || "—"}
                            {retQty > 0 && (
                              <span className="ml-1 font-normal text-slate-500">
                                / {retQty} ret
                              </span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-2 py-1 text-right tabular-nums text-slate-600">
                            {money(item.rate)}
                          </td>

                          <td className="whitespace-nowrap px-2.5 py-1 text-right font-bold tabular-nums text-slate-900">
                            {money(item.amount)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-4 text-center text-[9.5px] text-slate-400"
                      >
                        No invoice line items available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            {/* 4. PAYMENT INFO (LARGE QR SCANNER + COMPACT BANK) & INVOICE TOTALS */}
            <section className="mt-3 grid grid-cols-[1.22fr_0.78fr] items-stretch gap-3.5">
              {/* Large QR Scanner + Bank Details */}
              <div className="min-w-0 rounded-lg border border-slate-200 p-2.5">
                <h3 className="text-[8.5px] font-extrabold uppercase tracking-[1.2px] text-[#20223A]">
                  Payment Information
                </h3>

                <div className="mt-2 grid grid-cols-[148px_minmax(0,1fr)] items-center gap-3">
                  {/* Prominent QR Scanner */}
                  <div className="flex flex-col items-center rounded-lg border border-slate-200 bg-slate-50/50 p-1.5">
                    <p className="mb-1 text-[7.5px] font-extrabold uppercase tracking-wider text-[#20223A]">
                      Scan & Pay (UPI)
                    </p>

                    {settings.payment_qr_url ? (
                      <img
                        src={settings.payment_qr_url}
                        alt="Payment QR code"
                        crossOrigin="anonymous"
                        className="h-[130px] w-[130px] rounded bg-white p-1 object-contain"
                      />
                    ) : (
                      <div className="flex h-[130px] w-[130px] items-center justify-center rounded border border-dashed border-slate-300 bg-white text-center text-[8px] text-slate-400">
                        QR Not Added
                      </div>
                    )}

                    {settings.upi_id && (
                      <p className="mt-1 w-full break-all text-center text-[7.5px] font-bold text-slate-800">
                        {settings.upi_id}
                      </p>
                    )}
                  </div>

                  {/* Compact Bank Transfer Details */}
                  <div className="min-w-0 space-y-1.5 border-l border-slate-200 pl-3">
                    <p className="text-[7.5px] font-extrabold uppercase tracking-wider text-slate-500">
                      Bank Transfer Details
                    </p>

                    {paymentDetails.length > 0 ? (
                      paymentDetails.map(([label, value]) => (
                        <div key={label} className="text-[8px] leading-tight">
                          <span className="block text-[6.5px] uppercase tracking-wide text-slate-400">
                            {label}
                          </span>
                          <strong className="break-all text-slate-800">
                            {textOrDash(value)}
                          </strong>
                        </div>
                      ))
                    ) : (
                      <p className="text-[8px] text-slate-400">
                        Bank details not configured.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Invoice Totals Box */}
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 p-2.5">
                <div className="space-y-1.5 text-[9px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <strong className="tabular-nums text-slate-800">
                      {money(subtotal)}
                    </strong>
                  </div>

                  {charges !== 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Additional / Jar Charges
                      </span>
                      <strong className="tabular-nums text-slate-800">
                        + {money(charges)}
                      </strong>
                    </div>
                  )}

                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Discount</span>
                      <strong className="tabular-nums text-slate-800">
                        − {money(discount)}
                      </strong>
                    </div>
                  )}

                  <div className="mt-1 flex items-center justify-between rounded bg-[#20223A] px-2.5 py-1.5 text-white">
                    <span className="text-[8.5px] font-bold uppercase tracking-wider">
                      Total Invoice
                    </span>
                    <strong className="text-[11.5px] font-black tabular-nums">
                      {money(total)}
                    </strong>
                  </div>

                  <div className="flex justify-between pt-0.5">
                    <span className="text-slate-500">Amount Paid</span>
                    <strong className="tabular-nums text-slate-800">
                      {money(paid)}
                    </strong>
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between border-t border-slate-200 pt-1.5">
                  <span className="text-[8.5px] font-bold uppercase tracking-wider text-slate-600">
                    Balance Due
                  </span>
                  <strong className="text-[13.5px] font-black tabular-nums text-[#20223A]">
                    {money(balance)}
                  </strong>
                </div>
              </div>
            </section>

            {/* 5. REMARKS & TERMS */}
            {(notes || terms) && (
              <section className="mt-2.5 rounded-lg border border-slate-200 px-3 py-1.5">
                {notes && (
                  <div>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">
                      Invoice Remark
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-snug text-slate-700">
                      {notes}
                    </p>
                  </div>
                )}

                {terms && (
                  <div className={notes ? "mt-1.5 border-t border-slate-100 pt-1.5" : ""}>
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">
                      Terms & Conditions
                    </p>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-[8px] leading-snug text-slate-600">
                      {terms}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* 6. SIGNATURE & FOOTER */}
            <div className="mt-2.5">
              {((data.signature?.url && !signatureImageFailed) || settings.signature_name) && (
                <div className="mb-2 flex justify-end">
                  <div className="w-[150px] text-center">
                    {data.signature?.url && !signatureImageFailed && (
                      <img
                        src={data.signature.url}
                        alt="Authorized signature"
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        onError={() => setSignatureImageFailed(true)}
                        className="mx-auto h-7 max-w-[110px] object-contain"
                      />
                    )}
                    <div className="mt-1 border-t border-slate-300 pt-1 text-[8.5px] font-bold text-[#20223A]">
                      {settings.signature_name || "Authorized Signature"}
                    </div>
                    <p className="text-[7.5px] text-slate-400">
                      Authorized Signatory
                    </p>
                  </div>
                </div>
              )}

              <footer className="flex items-center justify-between border-t border-slate-200 pt-2 text-[8px] text-slate-400">
                <span>Computer-generated invoice.</span>
                <span className="font-bold text-slate-700">
                  Thank you for choosing Amrit Jal!
                </span>
              </footer>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

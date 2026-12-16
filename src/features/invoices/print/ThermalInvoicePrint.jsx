import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Bluetooth,
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
  Monitor,
  Printer,
  RefreshCw,
  Search,
  Unplug,
  X,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import { getInvoiceById } from "../services/invoiceService";
import {
  formatCurrency,
  formatDate,
  formatInvoiceNumber,
  toNumber,
} from "../utils/invoiceUtils";
import {
  getPrinterSettings,
  savePrinterSettings,
  subscribePrinterSettings,
} from "../services/printer/printerSettingsStore.js";
import {
  connectPrinter,
  disconnectPrinter,
  getAvailableBlePrinters,
  getAvailablePrinters,
  getPrinterStatus,
  printReceipt,
  scanAvailablePrinters,
  selectAvailableBlePrinter,
} from "../services/printer/printerService.js";
import { createEscPosBuilder } from "../services/printer/escPosService.js";

// ==================================================
// CONSTANTS & HELPERS
// ==================================================

const DEFAULT_PAPER_WIDTH = "80";

const isAndroidNative = () => {
  try {
    return (
      window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.getPlatform?.() === "android"
    );
  } catch {
    return false;
  }
};

const getPrinterKey = (printer) =>
  String(
    printer?.id ||
      printer?.address ||
      printer?.deviceId ||
      printer?.name ||
      ""
  );

const normalizePrinter = (printer, connectionType) => {
  if (!printer) return null;
  const id = getPrinterKey(printer);

  return {
    ...printer,
    id,
    connectionType: printer.connectionType || connectionType || "classic",
    name:
      printer.name ||
      printer.deviceName ||
      printer.id ||
      "Bluetooth Printer",
  };
};

const parseDateOnly = (value) => {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;

const formatReceiptDate = (value) => (value ? formatDate(value) : "");

const getInitialPrinterSettings = () => {
  try {
    return getPrinterSettings();
  } catch (error) {
    console.error("Printer settings load failed:", error);
    return {
      connectionType: "classic",
      protocol: "escpos",
      paperWidth: DEFAULT_PAPER_WIDTH,
      ble: {
        deviceId: "",
        name: "",
        serviceUUID: "",
        characteristicUUID: "",
        chunkSize: 20,
        delayMs: 20,
        writeWithoutResponse: false,
      },
      wifi: { host: "", port: 9100 },
      classic: { address: "", name: "" },
    };
  }
};

// ==================================================
// ESC/POS RECEIPT BUILDER (WITH WEEKLY ROWS)
// ==================================================

function buildInvoiceEscPos({
  invoice,
  customer,
  business,
  settings,
  productRows,
  extraRows,
  paperWidth,
  totalDeliveredQty,
  totalReturnedQty,
  summaryWeeks,
  summaryProducts,
  dailyProductQty,
}) {
  const builder = createEscPosBuilder(paperWidth);

  const separator = () => builder.separator();

  const center = (value) => {
    if (!value) return;
    builder.align("center");
    builder.text(String(value));
    builder.align("left");
  };

  const line = (label, value) => {
    builder.columns(String(label || ""), String(value ?? ""));
  };

  const subtotal = toNumber(invoice.subtotal);
  const charges = toNumber(invoice.additional_charges);
  const outstanding = toNumber(invoice.previous_outstanding);
  const discount = toNumber(invoice.discount_amount ?? invoice.discount);
  const total = toNumber(invoice.total_amount);
  const paid = toNumber(invoice.paid_amount ?? invoice.amount_paid);
  const balance = Math.max(0, total - paid);

  builder.init();

  // Header
  builder.bold(true);
  center(business.name || "AMRIT JAL");
  builder.bold(false);
  center(settings?.business_address);
  if (settings?.business_phone) {
    center(`Ph: ${settings.business_phone}`);
  }

  separator();

  builder.bold(true);
  center(`INVOICE: ${formatInvoiceNumber(invoice.invoice_number)}`);
  builder.bold(false);
  center(`Date: ${formatReceiptDate(invoice.invoice_date)}`);

  separator();

  // Customer & Period
  builder.wrappedText(`Customer: ${customer?.name || "Customer"}`);
  if (customer?.code) builder.text(`ID: ${customer.code}`);
  if (customer?.phone) builder.text(`Ph: ${customer.phone}`);
  builder.wrappedText(
    `Period: ${formatReceiptDate(invoice.period_start)} - ${formatReceiptDate(
      invoice.period_end
    )}`
  );

  separator();

  // Weekly Day-by-Day Rows
  if (summaryWeeks.length > 0 && summaryProducts.length > 0) {
    builder.bold(true);
    center("DAILY DELIVERY SUMMARY");
    builder.bold(false);

    summaryWeeks.forEach((weekDays) => {
      const dayHeaders = weekDays
        .map((d) => String(d.getDate()).padStart(2, "0"))
        .join(" ");
      builder.text(`Date: ${dayHeaders}`);

      summaryProducts.forEach((product) => {
        let weekTotal = 0;
        const vals = weekDays.map((day) => {
          const entry = dailyProductQty[dateKey(day)]?.[product];
          if (!entry || entry.delivered === 0) return "--";
          weekTotal += entry.delivered;
          return String(entry.delivered).padStart(2, "0");
        });

        builder.wrappedText(
          `${product}: ${vals.join(" ")} (T:${weekTotal})`
        );
      });
    });

    separator();
  }

  // Product Rate & Amount Breakdown
  if (productRows.length > 0) {
    builder.bold(true);
    center("CHARGES SUMMARY");
    builder.bold(false);

    productRows.forEach((row) => {
      builder.wrappedText(row.description);
      const qtyText =
        row.returned > 0
          ? `${row.delivered} Del / ${row.returned} Ret x ${formatCurrency(
              row.rate
            )}`
          : `${row.delivered} x ${formatCurrency(row.rate)}`;
      line(qtyText, formatCurrency(row.amount));
    });

    line(
      `Total Jars (${totalDeliveredQty} Del / ${totalReturnedQty} Ret)`,
      ""
    );
    separator();
  }

  // Extra / Lost Jar Lines
  if (extraRows.length > 0) {
    builder.bold(true);
    center("LOST JARS & EXTRAS");
    builder.bold(false);

    extraRows.forEach((row) => {
      line(`${row.description} (${row.quantity})`, formatCurrency(row.amount));
    });
    separator();
  }

  // Bill Totals
  line("Subtotal", formatCurrency(subtotal));
  if (charges !== 0) line("Extra Charges", formatCurrency(charges));
  if (outstanding !== 0) line("Prev. Due", formatCurrency(outstanding));
  if (discount !== 0) line("Discount", `-${formatCurrency(discount)}`);

  separator();

  builder.bold(true);
  line("TOTAL", formatCurrency(total));
  builder.bold(false);
  line("Paid", formatCurrency(paid));

  builder.bold(true);
  line("BALANCE DUE", formatCurrency(balance));
  builder.bold(false);

  separator();

  // Payment / Bank
  if (settings?.upi_id) {
    center(`UPI: ${settings.upi_id}`);
  }
  if (settings?.bank_name) {
    center(settings.bank_name);
    if (settings.bank_account_number) {
      center(`A/C: ${settings.bank_account_number}`);
    }
    if (settings.bank_ifsc) {
      center(`IFSC: ${settings.bank_ifsc}`);
    }
  }
  if (settings?.upi_id || settings?.bank_name) {
    separator();
  }

  if (settings?.invoice_remark?.trim()) {
    builder.wrappedText(settings.invoice_remark.trim());
    separator();
  }

  center("Thank you for choosing Amrit Jal!");
  builder.feed(3);

  return builder.build();
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function ThermalInvoicePrint() {
  const { invoiceId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [printerConfig, setPrinterConfig] = useState(getInitialPrinterSettings);
  const paperWidth = String(printerConfig?.paperWidth || DEFAULT_PAPER_WIDTH);

  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [printerStep, setPrinterStep] = useState("select");
  const [connectionMode, setConnectionMode] = useState(null);

  const [printerList, setPrinterList] = useState([]);
  const [selectedPrinterId, setSelectedPrinterId] = useState("");

  const [printerStatus, setPrinterStatus] = useState({
    connected: false,
    platform: null,
    printer: null,
  });

  const [printerBusy, setPrinterBusy] = useState(false);
  const [printerMessage, setPrinterMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const android = isAndroidNative();

  useEffect(() => {
    const unsubscribe = subscribePrinterSettings((next) => {
      if (next) setPrinterConfig(next);
    });
    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const handlePaperWidthChange = useCallback((width) => {
    const nextWidth = String(width);
    try {
      const updated = savePrinterSettings({ paperWidth: nextWidth });
      setPrinterConfig(updated);
    } catch (error) {
      console.error("Paper width save failed:", error);
      setPrinterMessage("Could not save paper width.");
      setMessageType("error");
    }
  }, []);

  // SEO
  useEffect(() => {
    const previousTitle = document.title;
    const previousDescription = document.querySelector(
      'meta[name="description"]'
    );
    const previousRobots = document.querySelector('meta[name="robots"]');
    const oldDescription = previousDescription?.getAttribute("content");
    const oldRobots = previousRobots?.getAttribute("content");

    const description = previousDescription || document.createElement("meta");
    const robots = previousRobots || document.createElement("meta");

    document.title = "Thermal Receipt Print | Amrit Jal";
    description.setAttribute("name", "description");
    description.setAttribute(
      "content",
      "Private thermal invoice printing page for Amrit Jal."
    );
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex, nofollow, noarchive");

    if (!previousDescription) document.head.appendChild(description);
    if (!previousRobots) document.head.appendChild(robots);

    return () => {
      document.title = previousTitle;
      if (previousDescription) {
        previousDescription.setAttribute("content", oldDescription ?? "");
      } else {
        description.remove();
      }
      if (previousRobots) {
        previousRobots.setAttribute("content", oldRobots ?? "");
      } else {
        robots.remove();
      }
    };
  }, []);

  // LOAD INVOICE + DELIVERY RETURNED QUANTITIES
  useEffect(() => {
    let active = true;

    async function loadInvoice() {
      try {
        setLoading(true);
        setError("");

        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!auth.user) throw new Error("Please log in first.");

        const { data: business, error: businessError } = await supabase
          .from("businesses")
          .select("id, name")
          .eq("owner_id", auth.user.id)
          .single();

        if (businessError) throw businessError;

        const invoice = await getInvoiceById(invoiceId, business.id);

        const [customerResult, settingsResult, linesResult] = await Promise.all([
          supabase
            .from("customers")
            .select("name, code, phone, address")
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

        const sourceIds = [
          ...new Set(
            (linesResult.data || [])
              .map((l) => l.source_delivery_item_id)
              .filter(Boolean)
          ),
        ];

        let deliveryItemMap = new Map();
        if (sourceIds.length > 0) {
          const { data: delRows } = await supabase
            .from("delivery_items")
            .select("id, quantity_delivered, quantity_returned")
            .eq("business_id", business.id)
            .in("id", sourceIds);

          deliveryItemMap = new Map((delRows || []).map((r) => [r.id, r]));
        }

        const lineToSource = new Map(
          (linesResult.data || []).map((l) => [
            l.id,
            l.source_delivery_item_id
              ? deliveryItemMap.get(l.source_delivery_item_id)
              : null,
          ])
        );

        invoice.items = (invoice.items || []).map((item) => {
          const src = lineToSource.get(item.id);
          return {
            ...item,
            delivered_quantity: src
              ? toNumber(src.quantity_delivered)
              : toNumber(item.delivered_quantity ?? item.quantity),
            returned_quantity: src
              ? toNumber(src.quantity_returned)
              : toNumber(item.returned_quantity ?? item.quantity_returned ?? 0),
          };
        });

        if (!active) return;

        setData({
          invoice,
          customer: customerResult.data,
          settings: settingsResult.data,
          business,
        });
      } catch (err) {
        if (active) setError(err?.message || "Could not load receipt.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInvoice();
    return () => {
      active = false;
    };
  }, [invoiceId]);

  const invoice = data?.invoice;
  const customer = data?.customer;
  const settings = data?.settings;
  const business = data?.business;
  const items = invoice?.items || [];

  // Build Weekly Matrix + Product Summary + Extra Charges
  const {
    productRows,
    extraRows,
    totalDeliveredQty,
    totalReturnedQty,
    summaryProducts,
    dailyProductQty,
    summaryWeeks,
  } = useMemo(() => {
    const prodMap = new Map();
    const extras = [];
    const dailyMap = {};
    const productNamesSet = new Set();
    let delTotal = 0;
    let retTotal = 0;

    items.forEach((item) => {
      const desc = String(item.description || "Water jar delivery").trim();
      const lower = desc.toLowerCase();
      const isLostOrExtra =
        !item.source_delivery_item_id &&
        (/\blost\b/.test(lower) || lower === "additional charges");

      const rate = toNumber(item.unit_price ?? item.rate);
      const amount = toNumber(item.line_total ?? item.amount);

      if (isLostOrExtra) {
        extras.push({
          description: desc,
          quantity: toNumber(item.quantity) || 1,
          rate,
          amount,
        });
        return;
      }

      const delQty = toNumber(item.delivered_quantity ?? item.quantity);
      const retQty = toNumber(item.returned_quantity ?? 0);
      delTotal += delQty;
      retTotal += retQty;
      productNamesSet.add(desc);

      const parsed = parseDateOnly(item.delivery_date);
      if (parsed) {
        const dKey = dateKey(parsed);
        if (!dailyMap[dKey]) dailyMap[dKey] = {};
        if (!dailyMap[dKey][desc]) {
          dailyMap[dKey][desc] = { delivered: 0, returned: 0 };
        }
        dailyMap[dKey][desc].delivered += delQty;
        dailyMap[dKey][desc].returned += retQty;
      }

      const key = `${lower}__${rate}`;
      const existing = prodMap.get(key) || {
        key,
        description: desc,
        delivered: 0,
        returned: 0,
        rate,
        amount: 0,
      };

      existing.delivered += delQty;
      existing.returned += retQty;
      existing.amount += amount;
      prodMap.set(key, existing);
    });

    // Generate all days in billing period split into 7-day weeks
    const start = parseDateOnly(invoice?.period_start);
    const end = parseDateOnly(invoice?.period_end);
    const days = [];
    if (start && end && end >= start) {
      const cursor = new Date(start);
      while (cursor <= end) {
        days.push(new Date(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    return {
      productRows: [...prodMap.values()],
      extraRows: extras,
      totalDeliveredQty: delTotal,
      totalReturnedQty: retTotal,
      summaryProducts: [...productNamesSet],
      dailyProductQty: dailyMap,
      summaryWeeks: weeks,
    };
  }, [items, invoice?.period_start, invoice?.period_end]);

  const subtotal = toNumber(invoice?.subtotal);
  const charges = toNumber(invoice?.additional_charges);
  const previousOutstanding = toNumber(invoice?.previous_outstanding);
  const discount = toNumber(invoice?.discount_amount ?? invoice?.discount);
  const total = toNumber(invoice?.total_amount);
  const paid = toNumber(invoice?.paid_amount ?? invoice?.amount_paid);
  const balance = Math.max(0, total - paid);

  // ==================================================
  // PRINTER MODAL & CONNECTION HANDLERS
  // ==================================================

  const refreshPrinterStatus = useCallback(async () => {
    try {
      const status = await getPrinterStatus();
      setPrinterStatus({
        connected: Boolean(status?.connected),
        platform: status?.platform || null,
        printer:
          status?.printer?.name || status?.printer || status?.name || null,
      });
      return status;
    } catch {
      setPrinterStatus({ connected: false, platform: null, printer: null });
      return null;
    }
  }, []);

  const openPrinterModal = async () => {
    setPrinterModalOpen(true);
    setPrinterStep("select");
    setConnectionMode(null);
    setPrinterList([]);
    setSelectedPrinterId("");
    setPrinterMessage("Choose your printer connection.");
    setMessageType("info");
    await refreshPrinterStatus();
  };

  const closePrinterModal = () => {
    if (!printerBusy) setPrinterModalOpen(false);
  };

  const chooseConnection = (mode) => {
    setConnectionMode(mode);
    setPrinterStep("discover");
    setPrinterList([]);
    setSelectedPrinterId("");
    setPrinterMessage(
      mode === "windows"
        ? "Find printers installed on Windows."
        : mode === "ble"
        ? "Select a Bluetooth LE printer."
        : "Search paired Bluetooth Classic printers."
    );
    setMessageType("info");
  };

  const loadPrinters = async (mode = "normal") => {
    try {
      setPrinterBusy(true);
      setPrinterMessage("Searching for printers...");
      setMessageType("info");

      let printers = [];
      if (mode === "ble") printers = await getAvailableBlePrinters();
      else if (mode === "scan") printers = await scanAvailablePrinters();
      else printers = await getAvailablePrinters();

      const normalized = (printers || [])
        .map((p) => normalizePrinter(p, connectionMode))
        .filter(Boolean);

      setPrinterList(normalized);

      if (normalized.length > 0) {
        setSelectedPrinterId(getPrinterKey(normalized[0]));
        setPrinterStep("connect");
        setPrinterMessage(
          `${normalized.length} printer(s) found. Select one to continue.`
        );
        setMessageType("success");
      } else {
        setPrinterMessage("No printers found. Check the printer and try again.");
        setMessageType("warning");
      }
    } catch (err) {
      setPrinterMessage(err?.message || "Could not find printers.");
      setMessageType("error");
    } finally {
      setPrinterBusy(false);
    }
  };

  const handleSelectBlePrinter = async () => {
    try {
      setPrinterBusy(true);
      setPrinterMessage("Opening Bluetooth LE device selection...");
      setMessageType("info");

      const printer = await selectAvailableBlePrinter();
      if (!printer) throw new Error("No Bluetooth printer selected.");

      const normalized = normalizePrinter(
        { ...printer, connectionType: "ble" },
        "ble"
      );

      if (!normalized?.id) {
        throw new Error("Selected BLE printer does not have a valid device ID.");
      }

      setPrinterList((current) => {
        const exists = current.some(
          (item) => getPrinterKey(item) === getPrinterKey(normalized)
        );
        return exists
          ? current.map((item) =>
              getPrinterKey(item) === getPrinterKey(normalized)
                ? normalized
                : item
            )
          : [...current, normalized];
      });

      setSelectedPrinterId(getPrinterKey(normalized));
      setPrinterStep("connect");
      setPrinterMessage(`${normalized.name} selected. Ready to connect.`);
      setMessageType("success");
    } catch (err) {
      setPrinterMessage(err?.message || "Bluetooth LE selection failed.");
      setMessageType("error");
    } finally {
      setPrinterBusy(false);
    }
  };

  const handleConnectPrinter = async () => {
    const printer = printerList.find(
      (item) => getPrinterKey(item) === selectedPrinterId
    );
    if (!printer) {
      setPrinterMessage("Please select a printer first.");
      setMessageType("warning");
      return;
    }

    try {
      setPrinterBusy(true);
      setPrinterMessage(`Connecting to ${printer.name}...`);
      setMessageType("info");

      const config = getPrinterSettings();
      if (!config) throw new Error("Printer settings could not be loaded.");

      const connectionType = connectionMode || printer.connectionType;
      let connectionConfig = {
        paperWidth: String(config.paperWidth || DEFAULT_PAPER_WIDTH),
      };

      if (connectionType === "ble") {
        const bleConfig = config.ble || {};
        if (!bleConfig.serviceUUID || !bleConfig.characteristicUUID) {
          throw new Error(
            "BLE Service UUID and Characteristic UUID are missing. Configure them in Printer Settings."
          );
        }
        connectionConfig = { ...connectionConfig, ...bleConfig };
      } else if (connectionType === "classic") {
        connectionConfig = { ...connectionConfig, ...(config.classic || {}) };
      } else if (connectionType === "windows") {
        connectionConfig = { ...connectionConfig, ...(config.windows || {}) };
      }

      await connectPrinter({ ...printer, connectionType }, connectionConfig);

      setPrinterStatus({
        connected: true,
        platform: android ? "android" : "windows",
        printer: printer.name,
      });
      setPrinterMessage(`Connected to ${printer.name}.`);
      setMessageType("success");
      setPrinterStep("print");
      await refreshPrinterStatus();
    } catch (err) {
      setPrinterMessage(err?.message || "Could not connect to printer.");
      setMessageType("error");
      await refreshPrinterStatus();
    } finally {
      setPrinterBusy(false);
    }
  };

  const handleDisconnectPrinter = async () => {
    try {
      setPrinterBusy(true);
      await disconnectPrinter();
      setPrinterStatus({ connected: false, platform: null, printer: null });
      setPrinterStep("select");
      setConnectionMode(null);
      setPrinterList([]);
      setSelectedPrinterId("");
      setPrinterMessage("Printer disconnected.");
      setMessageType("success");
    } catch (err) {
      setPrinterMessage(err?.message || "Could not disconnect printer.");
      setMessageType("error");
    } finally {
      setPrinterBusy(false);
    }
  };

  const handlePrint = async () => {
    if (!printerStatus.connected) {
      setPrinterMessage("Connect a printer before printing.");
      setMessageType("warning");
      return;
    }

    const printer = printerList.find(
      (item) => getPrinterKey(item) === selectedPrinterId
    );
    if (!printer) {
      setPrinterMessage("Selected printer not found. Please reconnect.");
      setMessageType("error");
      return;
    }

    try {
      setPrinterBusy(true);
      setPrinterMessage("Preparing thermal receipt...");
      setMessageType("info");

      const bytes = buildInvoiceEscPos({
        invoice,
        customer,
        business,
        settings,
        productRows,
        extraRows,
        paperWidth,
        totalDeliveredQty,
        totalReturnedQty,
        summaryWeeks,
        summaryProducts,
        dailyProductQty,
      });

      const result = await printReceipt({ data: bytes, printer, paperWidth });
      if (result?.success === false) {
        throw new Error(result?.message || "Printer rejected the print job.");
      }

      setPrinterMessage(
        result?.message || "Print data sent successfully. Check your printer."
      );
      setMessageType("success");
    } catch (err) {
      setPrinterMessage(err?.message || "Thermal printing failed.");
      setMessageType("error");
    } finally {
      setPrinterBusy(false);
      await refreshPrinterStatus();
    }
  };

  // ==================================================
  // CONDITIONAL STATES
  // ==================================================

  if (loading) {
    return (
      <main className="flex min-h-[70dvh] items-center justify-center gap-2.5 bg-[#FAF9F5] text-sm font-semibold text-[#20223A]">
        <LoaderCircle className="animate-spin text-[#4F46E5]" size={22} />
        <span>Loading thermal receipt...</span>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-[#FAF9F5] p-4 sm:p-6">
        <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertCircle size={20} />
            <h1 className="text-base font-extrabold text-[#20223A]">
              Unable to load receipt
            </h1>
          </div>
          <p className="mt-1.5 text-xs text-rose-700 sm:text-sm">
            {error || "Invoice not found."}
          </p>
          <Link
            to={`/invoices/${invoiceId}`}
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 text-xs font-bold text-[#20223A]"
          >
            <ArrowLeft size={15} />
            <span>Back to Invoice</span>
          </Link>
        </div>
      </main>
    );
  }

  // ==================================================
  // MAIN RENDER
  // ==================================================

  return (
    <main className="min-h-screen bg-[#FAF9F5] px-3 pt-3 pb-16 font-sans text-[#20223A] sm:p-5">
      {/* APP TOOLBAR */}
      <div className="no-print mx-auto mb-4 flex max-w-2xl items-center justify-between gap-2 rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:px-4">
        <Link
          to={`/invoices/${invoiceId}`}
          className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-3 text-xs font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#4F46E5]"
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </Link>

        {/* Paper Roll Size Switcher */}
        <div className="flex items-center rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] p-0.5">
          {["58", "80"].map((width) => (
            <button
              key={width}
              type="button"
              onClick={() => handlePaperWidthChange(width)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                paperWidth === width
                  ? "bg-[#20223A] text-white shadow-2xs"
                  : "text-slate-600 hover:text-[#20223A]"
              }`}
            >
              {width}mm
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openPrinterModal}
          className="inline-flex h-9.5 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4338CA] active:scale-[0.98]"
        >
          <Printer size={15} />
          <span>Print</span>
        </button>
      </div>

      {/* COMPACT THERMAL RECEIPT PREVIEW */}
      <article
        className="thermal-paper mx-auto rounded-lg border border-slate-300 bg-white p-3.5 shadow-sm"
        aria-label={`Invoice ${formatInvoiceNumber(invoice.invoice_number)}`}
        style={{
          width: paperWidth === "58" ? "58mm" : "80mm",
          maxWidth: "100%",
          color: "#000",
          fontSize: paperWidth === "58" ? "9.5px" : "10.5px",
          lineHeight: 1.35,
        }}
      >
        {/* BUSINESS HEADER */}
        <header className="text-center">
          {settings?.business_logo_url && (
            <img
              src={settings.business_logo_url}
              alt={`${business.name || "Business"} logo`}
              className="mx-auto mb-1.5 max-h-12 max-w-24 object-contain"
            />
          )}

          <h1 className="text-sm font-black uppercase tracking-wide">
            {business.name || "AMRIT JAL"}
          </h1>

          {settings?.business_address && (
            <p className="mt-0.5 whitespace-pre-wrap text-[9px] leading-tight">
              {settings.business_address}
            </p>
          )}

          {settings?.business_phone && (
            <p className="mt-0.5 text-[9px] font-semibold">
              Ph: {settings.business_phone}
            </p>
          )}

          <div className="my-2 border-t border-dashed border-black" />

          <p className="text-xs font-black">
            INVOICE: {formatInvoiceNumber(invoice.invoice_number)}
          </p>
          <p className="text-[9px]">
            Date: {formatDate(invoice.invoice_date)}
          </p>
        </header>

        <div className="my-2 border-t border-dashed border-black" />

        {/* CUSTOMER DETAILS */}
        <section className="space-y-0.5 text-[9.5px]">
          <p>
            <strong>Customer:</strong> {customer?.name || "Customer"}
          </p>
          {customer?.code && (
            <p>
              <strong>ID:</strong> {customer.code}
            </p>
          )}
          {customer?.phone && (
            <p>
              <strong>Phone:</strong> {customer.phone}
            </p>
          )}
          <p>
            <strong>Period:</strong> {formatDate(invoice.period_start)} –{" "}
            {formatDate(invoice.period_end)}
          </p>
        </section>

        <div className="my-2 border-t border-dashed border-black" />

        {/* WEEKLY DAY-BY-DAY DELIVERY TABLE (LIKE REPORT VIEW) */}
        {summaryWeeks.length > 0 && summaryProducts.length > 0 && (
          <section className="text-[8.5px]">
            <p className="mb-1.5 text-center text-[9px] font-extrabold uppercase tracking-wider">
              Daily Delivery Summary
            </p>

            {summaryWeeks.map((weekDays, weekIdx) => {
              const firstDay = String(weekDays[0].getDate()).padStart(2, "0");
              const lastDay = String(
                weekDays[weekDays.length - 1].getDate()
              ).padStart(2, "0");

              return (
                <div key={`week-${weekIdx}`} className="mb-2">
                  <p className="mb-0.5 text-[7.5px] font-bold uppercase text-black/70">
                    Days {firstDay} – {lastDay}
                  </p>

                  <table className="w-full table-fixed border-collapse border border-black/40 text-center text-[8px]">
                    <thead>
                      <tr className="border-b border-black/40 bg-black/5 font-bold">
                        <th className="w-[26%] border-r border-black/30 px-1 py-0.5 text-left">
                          Product
                        </th>

                        {weekDays.map((day) => (
                          <th
                            key={dateKey(day)}
                            className="border-r border-black/20 py-0.5"
                          >
                            {String(day.getDate()).padStart(2, "0")}
                          </th>
                        ))}

                        {Array.from({ length: 7 - weekDays.length }).map(
                          (_, idx) => (
                            <th
                              key={`pad-h-${idx}`}
                              className="border-r border-black/20 py-0.5"
                            />
                          )
                        )}

                        <th className="w-[12%] py-0.5 font-black">Tot</th>
                      </tr>
                    </thead>

                    <tbody>
                      {summaryProducts.map((product) => {
                        let weekTotal = 0;

                        return (
                          <tr
                            key={`${weekIdx}-${product}`}
                            className="border-b border-black/20"
                          >
                            <td className="truncate border-r border-black/30 px-1 py-0.5 text-left font-bold">
                              {product}
                            </td>

                            {weekDays.map((day) => {
                              const entry =
                                dailyProductQty[dateKey(day)]?.[product];
                              const del = entry?.delivered || 0;
                              weekTotal += del;

                              return (
                                <td
                                  key={dateKey(day)}
                                  className="border-r border-black/20 py-0.5 tabular-nums"
                                >
                                  {del > 0 ? (
                                    <strong>{del}</strong>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                              );
                            })}

                            {Array.from({ length: 7 - weekDays.length }).map(
                              (_, idx) => (
                                <td
                                  key={`pad-c-${idx}`}
                                  className="border-r border-black/20 py-0.5"
                                />
                              )
                            )}

                            <td className="py-0.5 font-black tabular-nums">
                              {weekTotal}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })}

            <div className="my-2 border-t border-dashed border-black" />
          </section>
        )}

        {/* COMPACT CHARGES SUMMARY */}
        {productRows.length > 0 && (
          <section className="space-y-1 text-[9.5px]">
            <p className="text-center text-[9px] font-extrabold uppercase tracking-wider">
              Charges Breakdown
            </p>

            {productRows.map((row) => (
              <div
                key={row.key}
                className="border-b border-dotted border-black/40 pb-1"
              >
                <p className="font-bold">{row.description}</p>
                <div className="flex justify-between">
                  <span>
                    {row.delivered} Del
                    {row.returned > 0 ? ` / ${row.returned} Ret` : ""} ×{" "}
                    {formatCurrency(row.rate)}
                  </span>
                  <strong>{formatCurrency(row.amount)}</strong>
                </div>
              </div>
            ))}

            <div className="flex justify-between text-[9px] font-bold">
              <span>Total Jars:</span>
              <span>
                {totalDeliveredQty} Del · {totalReturnedQty} Ret
              </span>
            </div>

            <div className="my-2 border-t border-dashed border-black" />
          </section>
        )}

        {/* LOST JARS & EXTRA CHARGES */}
        {extraRows.length > 0 && (
          <section className="space-y-1 text-[9.5px]">
            <p className="text-center text-[9px] font-extrabold uppercase tracking-wider">
              Lost Jars & Extras
            </p>

            {extraRows.map((row, i) => (
              <div key={i} className="flex justify-between gap-2">
                <span>
                  {row.description} ({row.quantity})
                </span>
                <strong>{formatCurrency(row.amount)}</strong>
              </div>
            ))}

            <div className="my-2 border-t border-dashed border-black" />
          </section>
        )}

        {/* BILL TOTALS */}
        <section className="space-y-1 text-[10px]">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>

          {charges !== 0 && (
            <div className="flex justify-between">
              <span>Additional Charges</span>
              <span>{formatCurrency(charges)}</span>
            </div>
          )}

          {previousOutstanding !== 0 && (
            <div className="flex justify-between">
              <span>Prev. Outstanding</span>
              <span>{formatCurrency(previousOutstanding)}</span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex justify-between">
              <span>Discount</span>
              <span>−{formatCurrency(discount)}</span>
            </div>
          )}

          <div className="my-1 flex justify-between border-y border-black py-1.5 text-xs font-black">
            <span>TOTAL</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <div className="flex justify-between">
            <span>Paid</span>
            <span>{formatCurrency(paid)}</span>
          </div>

          <div className="flex justify-between text-xs font-black">
            <span>BALANCE DUE</span>
            <span>{formatCurrency(balance)}</span>
          </div>
        </section>

        {/* LARGE SCAN TO PAY QR */}
        {settings?.payment_qr_url && (
          <section className="mt-2.5 border-t border-dashed border-black pt-2 text-center">
            <p className="mb-1 text-[9px] font-black uppercase tracking-wider">
              Scan & Pay (UPI)
            </p>

            <img
              src={settings.payment_qr_url}
              alt="Payment QR code"
              className="mx-auto h-36 w-36 object-contain"
            />

            {settings?.upi_id && (
              <p className="mt-1 break-all text-[9px] font-bold">
                {settings.upi_id}
              </p>
            )}
          </section>
        )}

        {/* COMPACT BANK DETAILS */}
        {settings?.bank_name && (
          <section className="mt-2 border-t border-dashed border-black pt-2 text-[9px]">
            <p className="font-bold uppercase">Bank Details</p>
            <p>{settings.bank_name}</p>
            {settings.bank_account_number && (
              <p className="break-all">A/C: {settings.bank_account_number}</p>
            )}
            {settings.bank_ifsc && <p>IFSC: {settings.bank_ifsc}</p>}
          </section>
        )}

        {/* REMARK */}
        {settings?.invoice_remark?.trim() && (
          <section className="mt-2 border-t border-dashed border-black pt-1.5 text-[8.5px]">
            <p className="whitespace-pre-wrap break-words leading-tight">
              {settings.invoice_remark.trim()}
            </p>
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-2.5 border-t border-dashed border-black pt-2 text-center text-[9px]">
          <p className="font-bold">Thank you for choosing Amrit Jal!</p>
          <p className="mt-0.5 text-[8px]">
            Please keep this receipt for your records.
          </p>
        </footer>
      </article>

      {/* ==================================================
          PRINTER MODAL (WARM IVORY + DEEP INK + INDIGO)
      ================================================== */}
      {printerModalOpen && (
        <div
          className="no-print fixed inset-0 z-[100] flex items-end justify-center bg-[#20223A]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePrinterModal();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="printer-modal-title"
            className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#E6E3DC] bg-white shadow-2xl sm:max-h-[85vh] sm:rounded-2xl"
          >
            {/* MODAL HEADER */}
            <div className="shrink-0 bg-[#20223A] px-5 py-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                    AMRIT JAL
                  </p>
                  <h2
                    id="printer-modal-title"
                    className="mt-0.5 text-base font-extrabold tracking-tight"
                  >
                    Thermal Receipt Printer
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    Connect and print compact receipt
                  </p>
                </div>

                <button
                  type="button"
                  disabled={printerBusy}
                  onClick={closePrinterModal}
                  aria-label="Close printer modal"
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                >
                  <X size={18} />
                </button>
              </div>

              {/* STEP BAR */}
              <div className="mt-4 flex items-center gap-2">
                {[
                  ["select", "Mode"],
                  ["discover", "Find"],
                  ["connect", "Connect"],
                  ["print", "Print"],
                ].map(([step, label], index) => {
                  const steps = ["select", "discover", "connect", "print"];
                  const currentIndex = steps.indexOf(printerStep);
                  const completed = index < currentIndex;
                  const active = step === printerStep;

                  return (
                    <div
                      key={step}
                      className="flex min-w-0 flex-1 items-center gap-1.5"
                    >
                      <div
                        className={`flex size-5.5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          completed || active
                            ? "bg-[#4F46E5] text-white"
                            : "bg-white/10 text-slate-400"
                        }`}
                      >
                        {completed ? <CheckCircle2 size={13} /> : index + 1}
                      </div>
                      <span
                        className={`truncate text-[11px] font-bold ${
                          active ? "text-white" : "text-slate-400"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* MODAL BODY */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
              {printerStep === "select" && (
                <div>
                  <h3 className="text-sm font-extrabold text-[#20223A]">
                    Choose connection
                  </h3>
                  <p className="mb-4 mt-0.5 text-xs text-slate-500">
                    Select how your thermal printer is connected.
                  </p>

                  {android ? (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => chooseConnection("classic")}
                        className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-3.5 text-left transition hover:border-[#4F46E5] hover:bg-indigo-50/50"
                      >
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                          <Bluetooth size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-extrabold text-[#20223A]">
                            Bluetooth Classic
                          </span>
                          <span className="block text-xs text-slate-500">
                            Paired thermal printers
                          </span>
                        </span>
                        <ChevronRight size={18} className="text-slate-400" />
                      </button>

                      <button
                        type="button"
                        onClick={() => chooseConnection("ble")}
                        className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-3.5 text-left transition hover:border-[#4F46E5] hover:bg-indigo-50/50"
                      >
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                          <Bluetooth size={22} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-extrabold text-[#20223A]">
                            Bluetooth LE
                          </span>
                          <span className="block text-xs text-slate-500">
                            BLE-compatible printers
                          </span>
                        </span>
                        <ChevronRight size={18} className="text-slate-400" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => chooseConnection("windows")}
                      className="flex w-full items-center gap-3.5 rounded-2xl border border-[#E6E3DC] bg-[#FAF9F5]/60 p-4 text-left transition hover:border-[#4F46E5] hover:bg-indigo-50/50"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                        <Monitor size={22} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-extrabold text-[#20223A]">
                          Windows Printer
                        </span>
                        <span className="block text-xs text-slate-500">
                          QZ Tray · Installed printers
                        </span>
                      </span>
                      <ChevronRight size={18} className="text-slate-400" />
                    </button>
                  )}
                </div>
              )}

              {printerStep === "discover" && (
                <div>
                  <button
                    type="button"
                    onClick={() => setPrinterStep("select")}
                    className="mb-3 text-xs font-bold text-[#4F46E5]"
                  >
                    ← Change connection type
                  </button>

                  <h3 className="text-sm font-extrabold text-[#20223A]">
                    Find your printer
                  </h3>
                  <p className="mb-4 mt-0.5 text-xs text-slate-500">
                    Make sure your printer is powered on.
                  </p>

                  {connectionMode === "ble" ? (
                    <button
                      type="button"
                      disabled={printerBusy}
                      onClick={handleSelectBlePrinter}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white disabled:opacity-50"
                    >
                      {printerBusy ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : (
                        <Bluetooth size={17} />
                      )}
                      <span>Select BLE Printer</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={printerBusy}
                      onClick={() =>
                        loadPrinters(
                          connectionMode === "classic" ? "scan" : "normal"
                        )
                      }
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white disabled:opacity-50"
                    >
                      {printerBusy ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : (
                        <Search size={17} />
                      )}
                      <span>{printerBusy ? "Searching..." : "Find Printers"}</span>
                    </button>
                  )}

                  {connectionMode === "classic" && (
                    <button
                      type="button"
                      disabled={printerBusy}
                      onClick={() => loadPrinters("normal")}
                      className="mt-2 flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-white px-4 text-xs font-bold text-[#20223A] disabled:opacity-50"
                    >
                      <Bluetooth size={15} />
                      <span>Show Paired Printers</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={printerBusy}
                    onClick={() =>
                      connectionMode === "ble"
                        ? handleSelectBlePrinter()
                        : loadPrinters(
                            connectionMode === "classic" ? "scan" : "normal"
                          )
                    }
                    className="mt-2 flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 text-xs font-semibold text-slate-600 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={15}
                      className={printerBusy ? "animate-spin" : ""}
                    />
                    <span>Refresh Search</span>
                  </button>
                </div>
              )}

              {printerStep === "connect" && (
                <div>
                  <button
                    type="button"
                    onClick={() => setPrinterStep("discover")}
                    className="mb-3 text-xs font-bold text-[#4F46E5]"
                  >
                    ← Back to discovery
                  </button>

                  <h3 className="text-sm font-extrabold text-[#20223A]">
                    Select printer
                  </h3>

                  <div className="mt-3 space-y-2">
                    {printerList.map((printer) => {
                      const key = getPrinterKey(printer);
                      const selected = selectedPrinterId === key;

                      return (
                        <button
                          type="button"
                          key={key}
                          onClick={() => setSelectedPrinterId(key)}
                          className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                            selected
                              ? "border-[#4F46E5] bg-indigo-50/70"
                              : "border-[#E6E3DC] bg-white"
                          }`}
                        >
                          <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                            {connectionMode === "windows" ? (
                              <Printer size={18} />
                            ) : (
                              <Bluetooth size={18} />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-extrabold text-[#20223A]">
                              {printer.name}
                            </span>
                            <span className="block truncate text-[11px] text-slate-500">
                              {printer.address || printer.deviceId || printer.id}
                            </span>
                          </span>
                          {selected && (
                            <CheckCircle2
                              size={19}
                              className="shrink-0 text-[#4F46E5]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={printerBusy || !selectedPrinterId}
                    onClick={handleConnectPrinter}
                    className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {printerBusy ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                    <span>{printerBusy ? "Connecting..." : "Connect Printer"}</span>
                  </button>
                </div>
              )}

              {printerStep === "print" && (
                <div>
                  <div className="mb-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5">
                    <CheckCircle2
                      size={22}
                      className="shrink-0 text-emerald-600"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-emerald-900">
                        Printer Connected
                      </p>
                      <p className="truncate text-xs text-emerald-700">
                        {printerStatus.printer || "Ready to print"}
                      </p>
                    </div>
                  </div>

                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Paper Width
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {["58", "80"].map((width) => (
                      <button
                        type="button"
                        key={width}
                        onClick={() => handlePaperWidthChange(width)}
                        className={`rounded-xl border p-3 text-center transition ${
                          paperWidth === width
                            ? "border-[#4F46E5] bg-indigo-50 text-[#4F46E5]"
                            : "border-[#E6E3DC] bg-white text-[#20223A]"
                        }`}
                      >
                        <span className="block text-lg font-extrabold">
                          {width} mm
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {width === "58" ? "Compact" : "Standard"}
                        </span>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={printerBusy}
                    onClick={handlePrint}
                    className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] disabled:opacity-50"
                  >
                    {printerBusy ? (
                      <LoaderCircle size={18} className="animate-spin" />
                    ) : (
                      <Printer size={18} />
                    )}
                    <span>{printerBusy ? "Printing..." : "Print Receipt"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={printerBusy}
                    onClick={handleDisconnectPrinter}
                    className="mt-2 flex min-h-10.5 w-full items-center justify-center gap-2 rounded-xl border border-[#E6E3DC] bg-[#FAF9F5] px-4 text-xs font-bold text-slate-600 disabled:opacity-50"
                  >
                    <Unplug size={15} />
                    <span>Disconnect</span>
                  </button>
                </div>
              )}
            </div>

            {/* MODAL STATUS FOOTER */}
            <div className="shrink-0 border-t border-[#E6E3DC] bg-[#FAF9F5] px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
              <div
                className={`flex items-start gap-2 rounded-xl p-2.5 text-xs ${
                  messageType === "success"
                    ? "bg-emerald-50 text-emerald-800"
                    : messageType === "error"
                    ? "bg-rose-50 text-rose-700"
                    : messageType === "warning"
                    ? "bg-amber-50 text-amber-800"
                    : "bg-white text-slate-600"
                }`}
                role="status"
              >
                <Printer size={14} className="mt-0.5 shrink-0" />
                <span className="min-w-0 break-words">
                  {printerMessage || "Ready to print."}
                </span>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

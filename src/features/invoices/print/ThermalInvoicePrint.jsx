import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import html2canvas from "html2canvas";
import {
  AlertCircle,
  ArrowLeft,
  Bluetooth,
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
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
import {
  canvasToEscPosBytes,
  createEscPosBuilder,
  getPaperDots,
} from "../services/printer/escPosService.js";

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

const isWebBluetoothSupported = () =>
  typeof navigator !== "undefined" && Boolean(navigator.bluetooth);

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
    connectionType: printer.connectionType || connectionType || "ble",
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
      connectionType: "ble",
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
      classic: { address: "", name: "" },
    };
  }
};

// ==================================================
// FALLBACK ESC/POS TEXT BUILDER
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

  builder.wrappedText(`Customer: ${customer?.name || "Customer"}`);
  if (customer?.code) builder.text(`ID: ${customer.code}`);
  if (customer?.phone) builder.text(`Ph: ${customer.phone}`);
  builder.wrappedText(
    `Period: ${formatReceiptDate(invoice.period_start)} - ${formatReceiptDate(
      invoice.period_end
    )}`
  );

  separator();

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

        builder.wrappedText(`${product}: ${vals.join(" ")} (T:${weekTotal})`);
      });
    });

    separator();
  }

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

    line(`Total Jars (${totalDeliveredQty} Del / ${totalReturnedQty} Ret)`, "");
    separator();
  }

  if (extraRows.length > 0) {
    builder.bold(true);
    center("LOST JARS & EXTRAS");
    builder.bold(false);

    extraRows.forEach((row) => {
      line(`${row.description} (${row.quantity})`, formatCurrency(row.amount));
    });
    separator();
  }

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
  const receiptRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [printerConfig, setPrinterConfig] = useState(getInitialPrinterSettings);
  const paperWidth = String(printerConfig?.paperWidth || DEFAULT_PAPER_WIDTH);
  const is58 = paperWidth === "58";

  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [printerStep, setPrinterStep] = useState("select");
  const [connectionMode, setConnectionMode] = useState(null);

  const [printerList, setPrinterList] = useState([]);
  const [selectedPrinterId, setSelectedPrinterId] = useState("");

  const [printerStatus, setPrinterStatus] = useState({
    connected: false,
    platform: null,
    printer: null,
    printerObj: null,
  });

  const [printerBusy, setPrinterBusy] = useState(false);
  const [printerMessage, setPrinterMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const android = isAndroidNative();
  const webBleAvailable = isWebBluetoothSupported();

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
      const rawPrinter =
        typeof status?.printer === "object" ? status.printer : null;
      const normalized = rawPrinter
        ? normalizePrinter(rawPrinter, status?.connectionType || "ble")
        : null;

      setPrinterStatus({
        connected: Boolean(status?.connected),
        platform: status?.platform || null,
        printer:
          normalized?.name ||
          (typeof status?.printer === "string" ? status.printer : null) ||
          status?.name ||
          null,
        printerObj: normalized,
      });

      if (normalized) {
        setPrinterList((prev) => {
          const exists = prev.some(
            (p) => getPrinterKey(p) === getPrinterKey(normalized)
          );
          return exists ? prev : [...prev, normalized];
        });
        setSelectedPrinterId((prev) => prev || getPrinterKey(normalized));
      }

      return status;
    } catch {
      setPrinterStatus({
        connected: false,
        platform: null,
        printer: null,
        printerObj: null,
      });
      return null;
    }
  }, []);

  const openPrinterModal = async () => {
    setPrinterModalOpen(true);
    const status = await refreshPrinterStatus();

    if (status?.connected) {
      setPrinterStep("print");
      setPrinterMessage("Printer connected and ready.");
      setMessageType("success");
      return;
    }

    if (!android && webBleAvailable) {
      setConnectionMode("ble");
      setPrinterStep("discover");
      setPrinterList([]);
      setSelectedPrinterId("");
      setPrinterMessage("Select your Bluetooth LE thermal printer.");
      setMessageType("info");
      return;
    }

    setPrinterStep("select");
    setConnectionMode(null);
    setPrinterList([]);
    setSelectedPrinterId("");
    setPrinterMessage("Choose your printer connection.");
    setMessageType("info");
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
      mode === "ble"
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

      const connectionType = connectionMode || printer.connectionType || "ble";
      let connectionConfig = {
        paperWidth: String(config.paperWidth || DEFAULT_PAPER_WIDTH),
      };

      if (connectionType === "ble") {
        const bleConfig = config.ble || {};
        connectionConfig = { ...connectionConfig, ...bleConfig };
      } else if (connectionType === "classic") {
        connectionConfig = { ...connectionConfig, ...(config.classic || {}) };
      }

      await connectPrinter({ ...printer, connectionType }, connectionConfig);

      setPrinterStatus({
        connected: true,
        platform: android ? "android" : "web",
        printer: printer.name,
        printerObj: printer,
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
      setPrinterStatus({
        connected: false,
        platform: null,
        printer: null,
        printerObj: null,
      });
      setPrinterStep(!android && webBleAvailable ? "discover" : "select");
      setConnectionMode(!android && webBleAvailable ? "ble" : null);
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

    const printer =
      printerList.find((item) => getPrinterKey(item) === selectedPrinterId) ||
      printerStatus.printerObj;

    if (!printer) {
      setPrinterMessage("Selected printer not found. Please reconnect.");
      setMessageType("error");
      return;
    }

    try {
      setPrinterBusy(true);
      setPrinterMessage("Rendering high-contrast receipt...");
      setMessageType("info");

      let bytes;
      const element = receiptRef.current;

      if (element) {
        const targetDots = getPaperDots(paperWidth);

        const rawCanvas = await html2canvas(element, {
          scale: 2.5,
          backgroundColor: "#FFFFFF",
          useCORS: true,
          logging: false,
          onclone: (clonedDoc) => {
            clonedDoc.querySelectorAll("style").forEach((el) => {
              if (el.textContent?.includes("oklch")) {
                el.textContent = el.textContent.replace(
                  /oklch\([^)]+\)/g,
                  "#000000"
                );
              }
            });

            const clonedPaper = clonedDoc.querySelector(".thermal-paper");
            if (clonedPaper) {
              clonedPaper.style.backgroundColor = "#FFFFFF";
              clonedPaper.style.color = "#000000";
              clonedPaper.style.border = "none";
              clonedPaper.style.borderRadius = "0";
              clonedPaper.style.boxShadow = "none";
              clonedPaper.style.padding = "4px 2px";
              clonedPaper.style.margin = "0";

              clonedPaper.querySelectorAll("*").forEach((node) => {
                node.style.color = "#000000";
                node.style.borderColor = "#000000";
                if (node.tagName === "TH" || node.tagName === "THEAD") {
                  node.style.backgroundColor = "#E5E5E5";
                } else {
                  node.style.backgroundColor = "transparent";
                }
              });
            }
          },
        });

        const scaledHeight = Math.round(
          (rawCanvas.height * targetDots) / rawCanvas.width
        );
        const printCanvas = document.createElement("canvas");
        printCanvas.width = targetDots;
        printCanvas.height = scaledHeight;

        const ctx = printCanvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetDots, scaledHeight);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(rawCanvas, 0, 0, targetDots, scaledHeight);

        bytes = canvasToEscPosBytes(printCanvas, {
          cut: true,
          feedLines: 4,
          threshold: 210,
        });
      } else {
        bytes = buildInvoiceEscPos({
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
      }

      setPrinterMessage("Printing receipt...");

      const result = await printReceipt({
        data: bytes,
        printer,
        paperWidth,
        options: {
          chunkSize: 120,
          delayMs: 12,
        },
      });

      if (result?.success === false) {
        throw new Error(result?.message || "Printer rejected the print job.");
      }

      setPrinterMessage(
        result?.message || "Receipt printed successfully! Check your printer."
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
    <main className="min-h-screen bg-[#FAF9F5] px-2 pt-3 pb-16 font-sans text-[#20223A] sm:p-5">
      {/* APP TOOLBAR */}
      <div className="no-print mx-auto mb-3 flex max-w-2xl items-center justify-between gap-2 rounded-2xl border border-[#E6E3DC] bg-white p-2.5 shadow-2xs sm:px-4">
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
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${paperWidth === width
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

      {/* FULL-WIDTH HIGH-CONTRAST THERMAL RECEIPT */}
      <article
        ref={receiptRef}
        className="thermal-paper mx-auto rounded-lg border border-slate-300 bg-white px-2 py-2 shadow-sm"
        aria-label={`Invoice ${formatInvoiceNumber(invoice.invoice_number)}`}
        style={{
          width: is58 ? "58mm" : "80mm",
          maxWidth: "100%",
          color: "#000000",
          fontSize: is58 ? "12px" : "13.5px",
          lineHeight: 1.28,
        }}
      >
        {/* BUSINESS HEADER: LOGO ON LEFT + LARGE TITLE & ADDRESS */}
        <header>
          <div>
            {/* Top Row: Logo on Left + Large Title */}
            <div className="flex items-center justify-center gap-2">
              {settings?.business_logo_url && (
                <img
                  src={settings.business_logo_url}
                  alt={`${business.name || "Business"} logo`}
                  crossOrigin="anonymous"
                  className={
                    is58
                      ? "h-12 w-12 shrink-0 object-contain"
                      : "h-14 w-14 shrink-0 object-contain"
                  }
                />
              )}

              <h1
                className={
                  is58
                    ? "min-w-0 flex-1 text-left text-[15px] font-black uppercase leading-tight tracking-tight"
                    : "min-w-0 flex-1 text-left text-[18px] font-black uppercase leading-tight tracking-tight"
                }
              >
                {business.name || "AMRIT JAL"}
              </h1>
            </div>

            {/* Bottom Row: Full-width Address & Phone below Title */}
            <div className="mt-1 text-center">
              {settings?.business_address && (
                <p
                  className={
                    is58
                      ? "whitespace-pre-wrap text-[11px] font-semibold leading-tight"
                      : "whitespace-pre-wrap text-[12.5px] font-semibold leading-tight"
                  }
                >
                  {settings.business_address}
                </p>
              )}

              {settings?.business_phone && (
                <p
                  className={
                    is58
                      ? "mt-0.5 text-[11px] font-bold"
                      : "mt-0.5 text-[12.5px] font-bold"
                  }
                >
                  Ph: {settings.business_phone}
                </p>
              )}
            </div>
          </div>


          <div className="my-1.5 border-t-2 border-dashed border-black" />

          <div className="text-center">
            <p
              className={
                is58
                  ? "text-[13.5px] font-black tracking-wide"
                  : "text-[15.5px] font-black tracking-wide"
              }
            >
              INVOICE: {formatInvoiceNumber(invoice.invoice_number)}
            </p>
            <p
              className={
                is58
                  ? "text-[11px] font-bold"
                  : "text-[12.5px] font-bold"
              }
            >
              Date: {formatDate(invoice.invoice_date)}
            </p>
          </div>
        </header>

        <div className="my-1.5 border-t-2 border-dashed border-black" />

        {/* CUSTOMER DETAILS */}
        <section
          className={
            is58
              ? "space-y-0.5 text-[11.5px] font-semibold"
              : "space-y-0.5 text-[13px] font-semibold"
          }
        >
          <p>
            <strong className="font-black">Customer:</strong>{" "}
            {customer?.name || "Customer"}
          </p>
          {customer?.code && (
            <p>
              <strong className="font-black">ID:</strong> {customer.code}
            </p>
          )}
          {customer?.phone && (
            <p>
              <strong className="font-black">Phone:</strong> {customer.phone}
            </p>
          )}
          <p>
            <strong className="font-black">Period:</strong>{" "}
            {formatDate(invoice.period_start)} –{" "}
            {formatDate(invoice.period_end)}
          </p>
        </section>

        <div className="my-1.5 border-t-2 border-dashed border-black" />

        {/* DAILY DELIVERY SUMMARY (ONLY DATE ROW BOLD) */}
        {summaryWeeks.length > 0 && summaryProducts.length > 0 && (
          <section>
            <div className="mb-1.5 flex items-baseline justify-between">
              <p
                className={
                  is58
                    ? "text-[12px] font-bold tracking-wide"
                    : "text-[13.5px] font-bold tracking-wide"
                }
              >
                Delivered Product Summary
              </p>
              <span
                className={
                  is58
                    ? "text-[9.5px] font-normal"
                    : "text-[10.5px] font-normal"
                }
              >
                (Del/Ret)
              </span>
            </div>

            <div className="space-y-1.5">
              {summaryWeeks.map((weekDays, weekIdx) => {
                const colsCount = weekDays.length;

                return (
                  <div key={`week-${weekIdx}`}>
                    {/* Row 1: ONLY Date Heading & Dates in BOLD */}
                    <div
                      className={
                        is58
                          ? "flex items-center border-b border-dashed border-black pb-1 text-[11px] font-black"
                          : "flex items-center border-b border-dashed border-black pb-1 text-[12.5px] font-black"
                      }
                    >
                      <span
                        className={
                          is58
                            ? "w-[44px] shrink-0 font-black"
                            : "w-[54px] shrink-0 font-black"
                        }
                      >
                        Date
                      </span>

                      <div
                        className="grid flex-1 text-center font-black tabular-nums"
                        style={{
                          gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))`,
                        }}
                      >
                        {weekDays.map((day, idx) => (
                          <span key={dateKey(day)} className="font-black">
                            {day.getDate()}
                            {idx < colsCount - 1 ? "," : ""}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Row 2+: Product Name & Del/Ret Quantities in Normal Weight */}
                    {summaryProducts.map((product) => {
                      const shortName =
                        colsCount > 4 && product.length > 5
                          ? `${product.slice(0, 4)}...`
                          : product;

                      return (
                        <div
                          key={`${weekIdx}-${product}`}
                          className={
                            is58
                              ? "flex items-center border-b border-dashed border-black py-1 text-[11.5px] font-normal"
                              : "flex items-center border-b border-dashed border-black py-1 text-[13px] font-normal"
                          }
                        >
                          <span
                            title={product}
                            className={
                              is58
                                ? "w-[44px] shrink-0 truncate pr-1 font-normal"
                                : "w-[54px] shrink-0 truncate pr-1 font-normal"
                            }
                          >
                            {shortName}
                          </span>

                          <div
                            className="grid flex-1 text-center tabular-nums"
                            style={{
                              gridTemplateColumns: `repeat(${colsCount}, minmax(0, 1fr))`,
                            }}
                          >
                            {weekDays.map((day) => {
                              const entry =
                                dailyProductQty[dateKey(day)]?.[product];
                              const del = entry?.delivered || 0;
                              const ret = entry?.returned || 0;

                              return (
                                <span
                                  key={dateKey(day)}
                                  className="font-normal leading-none"
                                >
                                  {del}
                                  {ret > 0 && (
                                    <span
                                      className={
                                        is58
                                          ? "text-[8px] font-normal"
                                          : "text-[9px] font-normal"
                                      }
                                    >
                                      /{ret}
                                    </span>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="my-1.5 border-t-2 border-dashed border-black" />
          </section>
        )}



        {/* ITEMIZED CHARGES SUMMARY */}
        {productRows.length > 0 && (
          <section
            className={
              is58 ? "text-[11px] font-normal" : "text-[12.5px] font-normal"
            }
          >
            <p
              className={
                is58
                  ? "mb-1 text-left text-[12px] font-black tracking-wide"
                  : "mb-1 text-left text-[13.5px] font-black tracking-wide"
              }
            >
              Charges Summary
            </p>

            {/* Header Row: Item | Rate | Del | Ret | Total */}
            <div className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-1.5 border-y border-dashed border-black py-1 font-bold">
              <span className="text-left">Item</span>
              <span className={is58 ? "w-10 text-right" : "w-12 text-right"}>
                Rate
              </span>
              <span className={is58 ? "w-7 text-right" : "w-8 text-right"}>
                Del
              </span>
              <span className={is58 ? "w-7 text-right" : "w-8 text-right"}>
                Ret
              </span>
              <span className={is58 ? "w-13 text-right" : "w-15 text-right"}>
                Total
              </span>
            </div>

            {/* Product Rows */}
            <div className="divide-y divide-dashed divide-black border-b border-dashed border-black">
              {productRows.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-1.5 py-1.5"
                >
                  <span className="break-words text-left font-medium leading-tight">
                    {row.description}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-10 text-right tabular-nums"
                        : "w-12 text-right tabular-nums"
                    }
                  >
                    {row.rate.toFixed(1)}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-7 text-right tabular-nums"
                        : "w-8 text-right tabular-nums"
                    }
                  >
                    {row.delivered}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-7 text-right tabular-nums"
                        : "w-8 text-right tabular-nums"
                    }
                  >
                    {row.returned}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-13 text-right font-semibold tabular-nums"
                        : "w-15 text-right font-semibold tabular-nums"
                    }
                  >
                    {row.amount.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LOST JARS & EXTRAS (MATCHING TABULAR LAYOUT) */}
        {extraRows.length > 0 && (
          <section
            className={
              is58
                ? "mt-1.5 text-[11px] font-normal"
                : "mt-1.5 text-[12.5px] font-normal"
            }
          >
            <p
              className={
                is58
                  ? "mb-1 text-left text-[12px] font-black tracking-wide"
                  : "mb-1 text-left text-[13.5px] font-black tracking-wide"
              }
            >
              Lost Jars &amp; Extras
            </p>

            {/* Header Row: Item | Rate | Qty | Total */}
            <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5 border-y border-dashed border-black py-1 font-bold">
              <span className="text-left">Item</span>
              <span className={is58 ? "w-10 text-right" : "w-12 text-right"}>
                Rate
              </span>
              <span className={is58 ? "w-8 text-right" : "w-10 text-right"}>
                Qty
              </span>
              <span className={is58 ? "w-13 text-right" : "w-15 text-right"}>
                Total
              </span>
            </div>

            <div className="divide-y divide-dashed divide-black border-b border-dashed border-black">
              {extraRows.map((row, idx) => (
                <div
                  key={`extra-${idx}`}
                  className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-1.5 py-1.5"
                >
                  <span className="break-words text-left font-medium leading-tight">
                    {row.description}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-10 text-right tabular-nums"
                        : "w-12 text-right tabular-nums"
                    }
                  >
                    {row.rate.toFixed(1)}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-8 text-right tabular-nums"
                        : "w-10 text-right tabular-nums"
                    }
                  >
                    {row.quantity}
                  </span>
                  <span
                    className={
                      is58
                        ? "w-13 text-right font-semibold tabular-nums"
                        : "w-15 text-right font-semibold tabular-nums"
                    }
                  >
                    {row.amount.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* RIGHT-ALIGNED BILL TOTALS (MATCHING REFERENCE IMAGE) */}
        <section
          className={
            is58
              ? "mt-1.5 space-y-1 text-[12px] font-medium"
              : "mt-1.5 space-y-1 text-[13.5px] font-medium"
          }
        >
          <div className="flex items-center justify-end gap-3">
            <span>Subtotal</span>
            <span
              className={
                is58
                  ? "w-20 text-right tabular-nums"
                  : "w-24 text-right tabular-nums"
              }
            >
              {formatCurrency(subtotal)}
            </span>
          </div>

          {charges !== 0 && (
            <div className="flex items-center justify-end gap-3">
              <span>Extra Charges</span>
              <span
                className={
                  is58
                    ? "w-20 text-right tabular-nums"
                    : "w-24 text-right tabular-nums"
                }
              >
                {formatCurrency(charges)}
              </span>
            </div>
          )}

          {previousOutstanding !== 0 && (
            <div className="flex items-center justify-end gap-3">
              <span>Past Due Amount</span>
              <span
                className={
                  is58
                    ? "w-20 text-right tabular-nums"
                    : "w-24 text-right tabular-nums"
                }
              >
                {formatCurrency(previousOutstanding)}
              </span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex items-center justify-end gap-3">
              <span>Discount</span>
              <span
                className={
                  is58
                    ? "w-20 text-right tabular-nums"
                    : "w-24 text-right tabular-nums"
                }
              >
                -{formatCurrency(discount)}
              </span>
            </div>
          )}

          {paid > 0 && (
            <div className="flex items-center justify-end gap-3">
              <span>Paid</span>
              <span
                className={
                  is58
                    ? "w-20 text-right tabular-nums"
                    : "w-24 text-right tabular-nums"
                }
              >
                -{formatCurrency(paid)}
              </span>
            </div>
          )}

          <div
            className={
              is58
                ? "mt-1 flex items-center justify-end gap-3 border-b border-dashed border-black pb-1.5 text-[14px] font-black"
                : "mt-1 flex items-center justify-end gap-3 border-b border-dashed border-black pb-1.5 text-[16px] font-black"
            }
          >
            <span>Amount to Pay</span>
            <span
              className={
                is58
                  ? "w-20 text-right tabular-nums"
                  : "w-24 text-right tabular-nums"
              }
            >
              {formatCurrency(balance)}
            </span>
          </div>
        </section>

              {/* PAYMENT QR & BANK DETAILS (LARGER QR + bank_account_name) */}
        {(settings?.payment_qr_url || settings?.bank_name) && (
          <section className="mt-1.5 border-b border-dashed border-black pb-2">
            {settings?.payment_qr_url && settings?.bank_name ? (
              /* Side-by-Side: Larger QR on Left | Compact Bank Details on Right */
              <div className="grid grid-cols-[auto_1fr] items-center gap-2">
                {/* Left: Larger QR Box */}
                <div className="flex flex-col items-center text-center">
                  <p
                    className={
                      is58
                        ? "mb-1 text-[10px] font-black uppercase tracking-wide"
                        : "mb-1 text-[11px] font-black uppercase tracking-wide"
                    }
                  >
                    Scan &amp; Pay
                  </p>

                  <div className="border border-black p-1">
                    <img
                      src={settings.payment_qr_url}
                      alt="Payment QR code"
                      crossOrigin="anonymous"
                      className={
                        is58
                          ? "h-30 w-30 object-contain"
                          : "h-36 w-36 object-contain"
                      }
                    />
                  </div>
                </div>

                {/* Right: UPI + Bank Details (bank_account_name) */}
                <div
                  className={
                    is58
                      ? "min-w-0 space-y-0.5 border-l border-dashed border-black pl-1.5 text-left text-[10px] leading-tight"
                      : "min-w-0 space-y-0.5 border-l border-dashed border-black pl-2 text-left text-[11.5px] leading-tight"
                  }
                >
                  {settings?.upi_id && (
                    <div className="border-b border-dotted border-black pb-1">
                      <p className="font-black uppercase">UPI ID</p>
                      <p className="break-all font-semibold">
                        {settings.upi_id}
                      </p>
                    </div>
                  )}

                  <div className="pt-0.5">
                    <p className="font-black uppercase">Bank Details</p>

                    {settings?.bank_account_name && (
                      <p className="break-words font-bold">
                        {settings.bank_account_name}
                      </p>
                    )}

                    <p className="font-semibold">{settings.bank_name}</p>

                    {settings.bank_account_number && (
                      <p className="break-all font-medium">
                        <span className="font-bold">A/C:</span>{" "}
                        {settings.bank_account_number}
                      </p>
                    )}

                    {settings.bank_ifsc && (
                      <p className="font-medium">
                        <span className="font-bold">IFSC:</span>{" "}
                        {settings.bank_ifsc}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : settings?.payment_qr_url ? (
              /* Only QR Available: Centered Large Card */
              <div className="flex flex-col items-center text-center">
                <p
                  className={
                    is58
                      ? "mb-1 text-[11px] font-black uppercase tracking-wide"
                      : "mb-1 text-[12.5px] font-black uppercase tracking-wide"
                  }
                >
                  Scan &amp; Pay (UPI)
                </p>

                <div className="border border-black p-1">
                  <img
                    src={settings.payment_qr_url}
                    alt="Payment QR code"
                    crossOrigin="anonymous"
                    className={
                      is58
                        ? "h-34 w-34 object-contain"
                        : "h-44 w-44 object-contain"
                    }
                  />
                </div>

                {settings?.upi_id && (
                  <p
                    className={
                      is58
                        ? "mt-1 break-all text-[11px] font-bold"
                        : "mt-1 break-all text-[12.5px] font-bold"
                    }
                  >
                    UPI: {settings.upi_id}
                  </p>
                )}
              </div>
            ) : (
              /* Only Bank Details Available */
              <div
                className={
                  is58
                    ? "space-y-0.5 text-[11px]"
                    : "space-y-0.5 text-[12.5px]"
                }
              >
                <p className="font-black uppercase">Bank Details</p>

                {settings?.bank_account_name && (
                  <p className="font-bold">{settings.bank_account_name}</p>
                )}

                <p className="font-semibold">{settings.bank_name}</p>

                {settings.bank_account_number && (
                  <p className="break-all">
                    <span className="font-bold">A/C:</span>{" "}
                    {settings.bank_account_number}
                  </p>
                )}

                {settings.bank_ifsc && (
                  <p>
                    <span className="font-bold">IFSC:</span>{" "}
                    {settings.bank_ifsc}
                  </p>
                )}
              </div>
            )}
          </section>
        )}



        {/* FOOTER */}
        <footer
          className={
            is58
              ? "mt-1.5 pt-1.5 text-center text-[11px] font-medium"
              : "mt-1.5 pt-1.5 text-center text-[12.5px] font-medium"
          }
        >
          <p className="font-black">Thank you for choosing Amrit Jal!</p>
          <p className="mt-0.5 text-[10.5px] font-normal">
            Please keep this receipt for your records.
          </p>
        </footer>

      </article>

      {/* ==================================================
          PRINTER MODAL (ANDROID + WEB BLUETOOTH)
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
                        className={`flex size-5.5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${completed || active
                          ? "bg-[#4F46E5] text-white"
                          : "bg-white/10 text-slate-400"
                          }`}
                      >
                        {completed ? <CheckCircle2 size={13} /> : index + 1}
                      </div>
                      <span
                        className={`truncate text-[11px] font-bold ${active ? "text-white" : "text-slate-400"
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
                  ) : webBleAvailable ? (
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
                          Web Bluetooth (BLE)
                        </span>
                        <span className="block text-xs text-slate-500">
                          Connect directly from Chrome / Edge browser
                        </span>
                      </span>
                      <ChevronRight size={18} className="text-slate-400" />
                    </button>
                  ) : (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                      Is browser mein Web Bluetooth supported nahi hai. Direct
                      Bluetooth printing ke liye <strong>Google Chrome</strong> ya{" "}
                      <strong>Microsoft Edge</strong> (HTTPS par) ya Amrit Jal
                      Android app use karein.
                    </div>
                  )}
                </div>
              )}

              {printerStep === "discover" && (
                <div>
                  {android && (
                    <button
                      type="button"
                      onClick={() => setPrinterStep("select")}
                      className="mb-3 text-xs font-bold text-[#4F46E5]"
                    >
                      ← Change connection type
                    </button>
                  )}

                  <h3 className="text-sm font-extrabold text-[#20223A]">
                    Find your printer
                  </h3>
                  <p className="mb-4 mt-0.5 text-xs text-slate-500">
                    Make sure your printer is powered on and Bluetooth is ON.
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
                      <span>
                        {printerBusy ? "Searching..." : "Find Printers"}
                      </span>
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
                          className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${selected
                            ? "border-[#4F46E5] bg-indigo-50/70"
                            : "border-[#E6E3DC] bg-white"
                            }`}
                        >
                          <span className="flex size-9.5 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5]">
                            <Bluetooth size={18} />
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
                    <span>
                      {printerBusy ? "Connecting..." : "Connect Printer"}
                    </span>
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
                        className={`rounded-xl border p-3 text-center transition ${paperWidth === width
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
                className={`flex items-start gap-2 rounded-xl p-2.5 text-xs ${messageType === "success"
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


import {
  getPairedClassicPrinters,
  scanClassicPrinters,
  connectClassicPrinter,
  disconnectClassicPrinter,
  isClassicPrinterConnected,
  writeClassicReceipt,
  enableBluetooth,
} from "./bluetoothClassicService.js";

import {
  scanBlePrinters,
  selectBlePrinter,
  getBlePrinterServices,
  connectBlePrinter,
  disconnectBlePrinter,
  isBlePrinterConnected,
  writeBleReceipt,
} from "./bluetoothBleService.js";

let activeConnectionType = null;
let activePrinter = null;
let activeConfig = {};

function getConnectionType(printer) {
  return (
    printer?.connectionType ||
    printer?.type ||
    activeConnectionType
  );
}

function normalizeBytes(data) {
  if (data instanceof Uint8Array) {
    return data;
  }

  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }

  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(
      data.buffer,
      data.byteOffset,
      data.byteLength
    );
  }

  if (Array.isArray(data)) {
    return new Uint8Array(data);
  }

  throw new Error("Invalid receipt data format.");
}

// -----------------------------
// PRINTER DISCOVERY
// -----------------------------

export async function getAvailablePrinters() {
  return getPairedClassicPrinters();
}

export async function scanAvailablePrinters() {
  return scanClassicPrinters();
}

export async function getAvailableBlePrinters(options = {}) {
  return scanBlePrinters(options);
}

export async function selectAvailableBlePrinter(config = {}) {
  return selectBlePrinter(config);
}

export async function getBlePrinterCapabilities(deviceId) {
  return getBlePrinterServices(deviceId);
}

// -----------------------------
// CONNECT PRINTER
// -----------------------------

export async function connectPrinter(printer, config = {}) {
  if (!printer) {
    throw new Error("Please select a printer.");
  }

  const type = getConnectionType(printer);

  if (!type) {
    throw new Error("Unknown printer connection type.");
  }

  if (activeConnectionType) {
    await disconnectPrinter();
  }

  let result;

  if (type === "classic") {
    await enableBluetooth();
    result = await connectClassicPrinter(printer);
  } else if (type === "ble") {
    result = await connectBlePrinter(printer, config);
  } else {
    throw new Error(
      "Unsupported printer type. Select Bluetooth Classic or Bluetooth LE."
    );
  }

  activeConnectionType = type;
  activePrinter = result?.printer || printer;
  activeConfig = { ...config };

  return {
    success: true,
    connected: true,
    configured: true,
    platform: "android",
    printer: activePrinter,
    connectionType: type,
  };
}

// -----------------------------
// DISCONNECT PRINTER
// -----------------------------

export async function disconnectPrinter() {
  if (activeConnectionType === "classic") {
    await disconnectClassicPrinter();
  } else if (activeConnectionType === "ble") {
    await disconnectBlePrinter();
  }

  activeConnectionType = null;
  activePrinter = null;
  activeConfig = {};

  return {
    success: true,
    connected: false,
    configured: false,
  };
}

// -----------------------------
// PRINTER STATUS
// -----------------------------

export async function getPrinterStatus() {
  let connected = false;

  if (activeConnectionType === "classic") {
    connected = await isClassicPrinterConnected();
  } else if (activeConnectionType === "ble") {
    connected = await isBlePrinterConnected();
  }

  if (!connected) {
    activeConnectionType = null;
    activePrinter = null;
    activeConfig = {};
  }

  return {
    connected,
    configured: connected,
    ready: connected,
    platform: "android",
    printer: activePrinter,
    connectionType: activeConnectionType,
  };
}

// -----------------------------
// PRINT RECEIPT
// -----------------------------

export async function printReceipt({
  data,
  printer,
  paperWidth = "80",
} = {}) {
  if (!data || !data.length) {
    throw new Error("Receipt data is empty.");
  }

  const status = await getPrinterStatus();

  if (!status.ready) {
    throw new Error("Connect a Bluetooth printer before printing.");
  }

  const type = getConnectionType(printer);
  const bytes = normalizeBytes(data);

  let result;

  if (type === "classic") {
    result = await writeClassicReceipt(bytes);
  } else if (type === "ble") {
    result = await writeBleReceipt(bytes);
  } else {
    throw new Error("No active printer connection.");
  }

  return {
    success: true,
    printer: activePrinter?.name || "Thermal Printer",
    connectionType: type,
    paperWidth: activeConfig.paperWidth || paperWidth,
    bytesSent: result?.bytesSent ?? bytes.length,
    message: "Receipt data sent to printer.",
  };
}

// -----------------------------
// TEST PRINT
// -----------------------------

export async function testPrinter({
  printer,
  paperWidth = "80",
} = {}) {
  const bytes = new TextEncoder().encode(
    "\x1B\x40" +
    "\x1B\x61\x01" +
    "AMRIT JAL\n" +
    "PRINTER TEST\n" +
    "------------------------------\n" +
    "ESC/POS TEST SUCCESSFUL\n" +
    "Paper: 80mm\n" +
    "\n\n\n" +
    "\x1B\x61\x00"
  );

  return printReceipt({
    data: bytes,
    printer,
    paperWidth,
  });
}

// -----------------------------
// ACTIVE PRINTER
// -----------------------------

export function getActivePrinter() {
  return activePrinter;
}

export function getActivePrinterConfig() {
  return { ...activeConfig };
}

// -----------------------------
// CAPABILITIES
// -----------------------------

export function getPrinterCapabilities() {
  return {
    platform: "android",
    bluetoothClassic: true,
    bluetoothLE: true,
    protocol: ["escpos"],
    paperWidths: ["58", "80"],
  };
}

import { Capacitor } from "@capacitor/core";

// Bluetooth-only thermal printer service (Android APK).
// Supports Bluetooth Classic (paired printers) and Bluetooth LE.

let adapterPromise = null;

function isAndroidNative() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

function ensureAndroid() {
  if (!isAndroidNative()) {
    throw new Error(
      "Bluetooth thermal printing is available only in the Android app."
    );
  }
}

async function getAdapter() {
  ensureAndroid();

  if (!adapterPromise) {
    adapterPromise = import("./androidPrinterService.js");
  }

  try {
    return await adapterPromise;
  } catch (error) {
    adapterPromise = null;
    throw error;
  }
}

// -----------------------------
// PRINTER DISCOVERY
// -----------------------------

// Paired Bluetooth Classic printers
export async function getAvailablePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.getAvailablePrinters(options);
}

// Scan for nearby Bluetooth Classic printers
export async function scanAvailablePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.scanAvailablePrinters(options);
}

// Scan for nearby Bluetooth LE printers
export async function getAvailableBlePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.getAvailableBlePrinters(options);
}

// Pick a Bluetooth LE printer from the system dialog
export async function selectAvailableBlePrinter(options = {}) {
  const adapter = await getAdapter();
  return adapter.selectAvailableBlePrinter(options);
}

export async function getBlePrinterCapabilities(deviceId) {
  const adapter = await getAdapter();
  return adapter.getBlePrinterCapabilities(deviceId);
}

// -----------------------------
// CONNECTION
// -----------------------------

export async function connectPrinter(printer, config = {}) {
  const adapter = await getAdapter();
  return adapter.connectPrinter(printer, config);
}

export async function disconnectPrinter() {
  if (!isAndroidNative()) {
    return { success: true, connected: false };
  }

  const adapter = await getAdapter();
  return adapter.disconnectPrinter();
}

export async function getPrinterStatus() {
  if (!isAndroidNative()) {
    return {
      connected: false,
      configured: false,
      ready: false,
      platform: "web",
      printer: null,
      connectionType: null,
    };
  }

  const adapter = await getAdapter();
  return adapter.getPrinterStatus();
}

// -----------------------------
// PRINT RECEIPT
// -----------------------------

export async function printReceipt({
  data,
  printer,
  paperWidth = "80",
  options = {},
} = {}) {
  const adapter = await getAdapter();

  return adapter.printReceipt({
    data,
    printer,
    paperWidth,
    options,
  });
}

// -----------------------------
// TEST PRINT
// -----------------------------

export async function testPrinter({
  printer,
  paperWidth = "80",
} = {}) {
  const adapter = await getAdapter();

  return adapter.testPrinter({
    printer,
    paperWidth,
  });
}

// -----------------------------
// ACTIVE PRINTER
// -----------------------------

export async function getActivePrinter() {
  if (!isAndroidNative()) return null;

  const adapter = await getAdapter();
  return adapter.getActivePrinter?.() || null;
}

export async function getActivePrinterConfig() {
  if (!isAndroidNative()) return {};

  const adapter = await getAdapter();
  return adapter.getActivePrinterConfig?.() || {};
}

// -----------------------------
// CAPABILITIES
// -----------------------------

export async function getPrinterCapabilities() {
  if (!isAndroidNative()) {
    return { platform: "web", bluetoothClassic: false, bluetoothLE: false };
  }

  const adapter = await getAdapter();
  return adapter.getPrinterCapabilities();
}

// -----------------------------
// RESET
// -----------------------------

export function resetPrinterAdapter() {
  adapterPromise = null;
}

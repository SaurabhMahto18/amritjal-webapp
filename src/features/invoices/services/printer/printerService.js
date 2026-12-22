import { Capacitor } from "@capacitor/core";

// Hybrid Thermal Printer Service
// - Android APK: uses androidPrinterService.js (Bluetooth Classic + BLE)
// - Web Browser: uses webBlePrinterService.js (Web Bluetooth API for BLE printers)

let adapterPromise = null;
let loadedPlatform = null;

function isAndroidNative() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

async function getAdapter() {
  const targetPlatform = isAndroidNative() ? "android" : "web";

  if (!adapterPromise || loadedPlatform !== targetPlatform) {
    loadedPlatform = targetPlatform;
    adapterPromise =
      targetPlatform === "android"
        ? import("./androidPrinterService.js")
        : import("./webBlePrinterService.js");
  }

  try {
    return await adapterPromise;
  } catch (error) {
    adapterPromise = null;
    loadedPlatform = null;
    throw error;
  }
}

// -----------------------------
// PRINTER DISCOVERY
// -----------------------------

// Paired Bluetooth Classic printers (Android only; returns [] on Web)
export async function getAvailablePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.getAvailablePrinters(options);
}

// Scan for nearby Bluetooth Classic printers (Android only; returns [] on Web)
export async function scanAvailablePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.scanAvailablePrinters(options);
}

// Scan / Select nearby Bluetooth LE printers
export async function getAvailableBlePrinters(options = {}) {
  const adapter = await getAdapter();
  return adapter.getAvailableBlePrinters(options);
}

// Pick a Bluetooth LE printer from the browser/system dialog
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
  const adapter = await getAdapter();
  return adapter.disconnectPrinter();
}

export async function getPrinterStatus() {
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
  const adapter = await getAdapter();
  return adapter.getActivePrinter?.() || null;
}

export async function getActivePrinterConfig() {
  const adapter = await getAdapter();
  return adapter.getActivePrinterConfig?.() || {};
}

// -----------------------------
// CAPABILITIES
// -----------------------------

export async function getPrinterCapabilities() {
  const adapter = await getAdapter();
  return adapter.getPrinterCapabilities();
}

// -----------------------------
// RESET
// -----------------------------

export function resetPrinterAdapter() {
  adapterPromise = null;
  loadedPlatform = null;
}

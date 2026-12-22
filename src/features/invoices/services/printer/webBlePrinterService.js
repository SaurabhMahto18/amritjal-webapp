// Web Bluetooth (BLE) Thermal Printer Adapter for Chrome / Edge Browsers

const COMMON_PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
];

const STORAGE_KEY = "amrit_jal_web_ble_printer";

let activeDevice = null;
let activeServer = null;
let activeCharacteristic = null;
let activePrinterMeta = null;
let activeConfig = {};

function ensureWebBluetooth() {
  if (typeof navigator === "undefined" || !navigator.bluetooth) {
    throw new Error(
      "Is browser mein Web Bluetooth supported nahi hai. Google Chrome ya Edge (HTTPS par) use karein."
    );
  }
}

function saveMetaToStorage(printer, config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ printer, config }));
  } catch (_) {}
}

function loadMetaFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function clearMetaStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (_) {}
}

async function resolveWritableCharacteristic(server, preferredConfig = {}) {
  const services = await server.getPrimaryServices();
  const candidates = [];

  for (const service of services) {
    const chars = await service.getCharacteristics();
    for (const char of chars) {
      if (char.properties.write || char.properties.writeWithoutResponse) {
        candidates.push({
          serviceUUID: service.uuid,
          characteristicUUID: char.uuid,
          characteristic: char,
        });
      }
    }
  }

  if (candidates.length === 0) {
    throw new Error("Printer mein koi writable BLE characteristic nahi mili.");
  }

  // Agar user ne specific UUID select kiya hai toh pehle use match karein
  if (preferredConfig.serviceUUID && preferredConfig.characteristicUUID) {
    const exact = candidates.find(
      (c) =>
        c.serviceUUID.toLowerCase() === preferredConfig.serviceUUID.toLowerCase() &&
        c.characteristicUUID.toLowerCase() === preferredConfig.characteristicUUID.toLowerCase()
    );
    if (exact) return exact;
  }

  return candidates[0];
}

function handleDisconnected() {
  activeServer = null;
  activeCharacteristic = null;
}

// -----------------------------
// DISCOVERY & SELECTION
// -----------------------------

export async function getAvailablePrinters() {
  // Web Bluetooth Classic (SPP) support nahi karta
  return [];
}

export async function scanAvailablePrinters() {
  return [];
}

export async function selectAvailableBlePrinter() {
  ensureWebBluetooth();

  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: COMMON_PRINTER_SERVICES,
  });

  activeDevice = device;
  device.removeEventListener("gattserverdisconnected", handleDisconnected);
  device.addEventListener("gattserverdisconnected", handleDisconnected);

  return {
    id: device.id,
    deviceId: device.id,
    name: device.name || "Web BLE Thermal Printer",
    connectionType: "ble",
  };
}

export async function getAvailableBlePrinters() {
  const selected = await selectAvailableBlePrinter();
  return [selected];
}

export async function getBlePrinterCapabilities() {
  if (!activeServer || !activeServer.connected) {
    if (!activeDevice) {
      await selectAvailableBlePrinter();
    }
    activeServer = await activeDevice.gatt.connect();
  }

  const resolved = await resolveWritableCharacteristic(activeServer, activeConfig);
  return {
    writableCharacteristics: [
      {
        serviceUUID: resolved.serviceUUID,
        characteristicUUID: resolved.characteristicUUID,
      },
    ],
  };
}

// -----------------------------
// CONNECTION
// -----------------------------

export async function connectPrinter(printer = null, config = {}) {
  ensureWebBluetooth();

  // Agar device pehle select nahi hua hai (ya page reload ke baad user connect click kare)
  if (!activeDevice || (printer?.deviceId && activeDevice.id !== printer.deviceId)) {
    await selectAvailableBlePrinter();
  }

  if (!activeDevice.gatt.connected) {
    activeServer = await activeDevice.gatt.connect();
  } else {
    activeServer = activeDevice.gatt;
  }

  const resolved = await resolveWritableCharacteristic(activeServer, config);
  activeCharacteristic = resolved.characteristic;

  activeConfig = {
    ...config,
    serviceUUID: resolved.serviceUUID,
    characteristicUUID: resolved.characteristicUUID,
    chunkSize: Number(config.chunkSize) || 20,
    delayMs: Number(config.delayMs) || 20,
  };

  activePrinterMeta = {
    id: activeDevice.id,
    deviceId: activeDevice.id,
    name: printer?.name || activeDevice.name || "Web BLE Thermal Printer",
    connectionType: "ble",
  };

  saveMetaToStorage(activePrinterMeta, activeConfig);

  return {
    success: true,
    connected: true,
    printer: activePrinterMeta,
    config: activeConfig,
  };
}

export async function disconnectPrinter() {
  if (activeDevice?.gatt?.connected) {
    activeDevice.gatt.disconnect();
  }
  activeServer = null;
  activeCharacteristic = null;
  activePrinterMeta = null;
  clearMetaStorage();

  return { success: true, connected: false };
}

export async function getPrinterStatus() {
  const connected = Boolean(activeDevice?.gatt?.connected && activeCharacteristic);
  const saved = loadMetaFromStorage();

  return {
    connected,
    configured: Boolean(activePrinterMeta || saved?.printer),
    ready: connected,
    platform: "web",
    printer: activePrinterMeta || saved?.printer || null,
    connectionType: connected ? "ble" : null,
  };
}

// -----------------------------
// PRINTING (ESC/POS)
// -----------------------------

function buildEscPosPayload(data, paperWidth = "80") {
  const encoder = new TextEncoder();
  const ESC = 0x1b;
  const GS = 0x1d;

  // Agar pehle se Uint8Array ya byte array bheja gaya hai
  if (data instanceof Uint8Array) return data;
  if (Array.isArray(data)) return new Uint8Array(data);

  // Agar plain text string hai
  const text =
    typeof data === "string"
      ? data
      : data?.text || JSON.stringify(data, null, 2);

  return new Uint8Array([
    ESC, 0x40, // Initialize printer
    ...encoder.encode(text.endsWith("\n") ? text : `${text}\n`),
    0x0a, 0x0a, 0x0a, // Feed 3 lines
    GS, 0x56, 0x00, // Cut paper (if supported)
  ]);
}

export async function printReceipt({
  data,
  printer,
  paperWidth = "80",
  options = {},
} = {}) {
  if (!activeDevice?.gatt?.connected || !activeCharacteristic) {
    await connectPrinter(printer, { ...activeConfig, ...options });
  }

  const bytes = buildEscPosPayload(data, paperWidth);
  const chunkSize = Number(options.chunkSize || activeConfig.chunkSize || 20);
  const delayMs = Number(options.delayMs ?? activeConfig.delayMs ?? 20);

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize);

    if (activeCharacteristic.properties.writeWithoutResponse) {
      await activeCharacteristic.writeValueWithoutResponse(chunk);
    } else {
      await activeCharacteristic.writeValue(chunk);
    }

    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return { success: true, bytesWritten: bytes.length };
}

export async function testPrinter({ printer, paperWidth = "80" } = {}) {
  const line = paperWidth === "58" ? "--------------------------------" : "------------------------------------------------";
  const sampleText = [
    "          AMRIT JAL",
    line,
    "Web Bluetooth Printer Test",
    `Paper Width: ${paperWidth}mm`,
    `Status: Connected OK`,
    line,
    "Thank You!",
  ].join("\n");

  return printReceipt({
    data: sampleText,
    printer,
    paperWidth,
  });
}

// -----------------------------
// ACTIVE PRINTER & CAPABILITIES
// -----------------------------

export function getActivePrinter() {
  return activePrinterMeta || loadMetaFromStorage()?.printer || null;
}

export function getActivePrinterConfig() {
  return Object.keys(activeConfig).length > 0
    ? activeConfig
    : loadMetaFromStorage()?.config || {};
}

export async function getPrinterCapabilities() {
  const supported = typeof navigator !== "undefined" && Boolean(navigator.bluetooth);
  return {
    platform: "web",
    bluetoothClassic: false,
    bluetoothLE: supported,
  };
}

import { BleClient } from "@capacitor-community/bluetooth-le";
import { Capacitor } from "@capacitor/core";

const COMMON_PRINTER_SERVICES = [
  "000018f0-0000-1000-8000-00805f9b34fb",
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "0000ff00-0000-1000-8000-00805f9b34fb",
  "0000ffe0-0000-1000-8000-00805f9b34fb",
];

let initialized = false;

function isNativeAndroid() {
  return (
    Capacitor.isNativePlatform() &&
    Capacitor.getPlatform() === "android"
  );
}

async function initializeNative() {
  if (!initialized) {
    await BleClient.initialize({
      androidNeverForLocation: true,
    });
    initialized = true;
  }

  if (!(await BleClient.isEnabled())) {
    await BleClient.requestEnable();
  }
}

function getWritableCharacteristics(services) {
  const result = [];

  for (const service of services || []) {
    for (const characteristic of service.characteristics || []) {
      const properties = characteristic.properties || {};

      if (properties.write || properties.writeWithoutResponse) {
        result.push({
          serviceUUID: service.uuid,
          characteristicUUID: characteristic.uuid,
          write: Boolean(properties.write),
          writeWithoutResponse: Boolean(properties.writeWithoutResponse),
        });
      }
    }
  }

  return result;
}

// 1. Android APK ke liye BLE Inspection
async function inspectNativeBlePrinter() {
  await initializeNative();

  let deviceId = null;
  let connected = false;

  try {
    const device = await BleClient.requestDevice({
      acceptAllDevices: true,
      optionalServices: COMMON_PRINTER_SERVICES,
    });

    deviceId = device.deviceId;
    await BleClient.connect(deviceId);
    connected = true;

    const services = await BleClient.getServices(deviceId);
    const writableCharacteristics = getWritableCharacteristics(services);

    return {
      platform: "android",
      printer: {
        name: device.name || "BLE Thermal Printer",
        deviceId,
      },
      services: services.map((service) => ({
        serviceUUID: service.uuid,
        characteristics: (service.characteristics || []).map((c) => ({
          characteristicUUID: c.uuid,
          properties: c.properties || {},
        })),
      })),
      writableCharacteristics,
      recommendedConfiguration: writableCharacteristics[0] || null,
    };
  } finally {
    if (connected && deviceId) {
      try {
        await BleClient.disconnect(deviceId);
      } catch (error) {
        console.warn("BLE disconnect warning:", error);
      }
    }
  }
}

// 2. Website (Chrome / Edge Browser) ke liye Web Bluetooth Inspection
async function inspectWebBlePrinter() {
  if (typeof navigator === "undefined" || !navigator.bluetooth) {
    throw new Error(
      "Is browser mein Web Bluetooth supported nahi hai. Chrome ya Edge browser (HTTPS par) use karein."
    );
  }

  let server = null;

  try {
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: COMMON_PRINTER_SERVICES,
    });

    server = await device.gatt.connect();
    const primaryServices = await server.getPrimaryServices();

    const formattedServices = [];

    for (const service of primaryServices) {
      const characteristics = await service.getCharacteristics();

      formattedServices.push({
        serviceUUID: service.uuid,
        characteristics: characteristics.map((char) => ({
          characteristicUUID: char.uuid,
          properties: {
            write: Boolean(char.properties.write),
            writeWithoutResponse: Boolean(char.properties.writeWithoutResponse),
            read: Boolean(char.properties.read),
            notify: Boolean(char.properties.notify),
          },
        })),
      });
    }

    const writableCharacteristics = getWritableCharacteristics(formattedServices);

    return {
      platform: "web",
      printer: {
        name: device.name || "Web BLE Thermal Printer",
        deviceId: device.id,
      },
      services: formattedServices,
      writableCharacteristics,
      recommendedConfiguration: writableCharacteristics[0] || null,
    };
  } finally {
    if (server && server.connected) {
      try {
        server.disconnect();
      } catch (error) {
        console.warn("Web BLE disconnect warning:", error);
      }
    }
  }
}

// Main Exported Function (Auto-detects Website vs Android APK)
export async function inspectBlePrinter() {
  const report = isNativeAndroid()
    ? await inspectNativeBlePrinter()
    : await inspectWebBlePrinter();

  console.log("BLE PRINTER DIAGNOSTIC REPORT:", JSON.stringify(report, null, 2));
  return report;
}

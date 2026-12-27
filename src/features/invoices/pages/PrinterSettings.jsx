import { useLanguage as useAmritStaticLanguage } from "../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import {
  Bluetooth,
  Printer,
  Search,
  Save,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Copy,
  Plug,
  Unplug,
} from "lucide-react";

import {
  connectPrinter,
  disconnectPrinter,
  getPrinterStatus,
  testPrinter,
} from "../services/printer/printerService.js";

import { inspectBlePrinter } from "../services/printer/blePrinterDiagnostics.js";

import {
  getPrinterSettings,
  savePrinterSettings,
} from "../services/printer/printerSettingsStore.js";

function loadSettings() {
  const saved = getPrinterSettings();

  return {
    protocol: saved.protocol || "escpos",
    paperWidth: String(saved.paperWidth || "80"),
    chunkSize: String(saved.ble?.chunkSize ?? 20),
    delayMs: String(saved.ble?.delayMs ?? 20),
  };
}

export default function PrinterSettings() {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [settings, setSettings] = useState(loadSettings);

  const [printer, setPrinter] = useState(null);
  const [report, setReport] = useState(null);
  const [selectedCharacteristic, setSelectedCharacteristic] = useState("");

  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Sync existing connection status & saved printer on load
  useEffect(() => {
    let active = true;

    async function syncStatus() {
      try {
        const saved = getPrinterSettings();
        if (saved?.ble?.deviceId && active) {
          setPrinter({
            id: saved.ble.deviceId,
            deviceId: saved.ble.deviceId,
            name: saved.ble.name || "BLE Thermal Printer",
            connectionType: "ble",
          });
          if (saved.ble.serviceUUID && saved.ble.characteristicUUID) {
            setSelectedCharacteristic(
              `${saved.ble.serviceUUID}|${saved.ble.characteristicUUID}`
            );
          }
        }

        const status = await getPrinterStatus();
        if (active && status?.connected) {
          setConnected(true);
          if (status.printer) {
            setPrinter(status.printer);
          }
        }
      } catch {
        // Ignore initial status check errors
      }
    }

    syncStatus();
    return () => {
      active = false;
    };
  }, []);

  const updateSetting = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleSaveSettings = () => {
    const existing = getPrinterSettings();

    savePrinterSettings({
      ...existing,
      protocol: settings.protocol,
      paperWidth: settings.paperWidth,
      ble: {
        ...(existing.ble || {}),
        chunkSize: Number(settings.chunkSize) || 20,
        delayMs: Number(settings.delayMs) || 0,
      },
    });

    setMessage("Printer settings saved successfully.");
    setError("");
  };

  const inspectPrinter = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      setReport(null);
      setPrinter(null);
      setSelectedCharacteristic("");

      const result = await inspectBlePrinter();

      setReport(result);

      setPrinter({
        id: result.printer.deviceId,
        deviceId: result.printer.deviceId,
        name: result.printer.name,
        connectionType: "ble",
      });

      if (result.writableCharacteristics?.length) {
        const first = result.writableCharacteristics[0];

        setSelectedCharacteristic(
          `${first.serviceUUID}|${first.characteristicUUID}`
        );
      } else {
        setError(
          "No writable BLE characteristic found. Check the printer protocol."
        );
      }
    } catch (err) {
      setError(err.message || "BLE inspection failed.");
    } finally {
      setLoading(false);
    }
  };

  const connectBle = async () => {
    if (!printer || !selectedCharacteristic) {
      setError(
        "Inspect a BLE printer and select its writable characteristic first."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const [serviceUUID, characteristicUUID] =
        selectedCharacteristic.split("|");

      await connectPrinter(printer, {
        serviceUUID,
        characteristicUUID,
        chunkSize: Number(settings.chunkSize) || 20,
        delayMs: Number(settings.delayMs) || 0,
      });

      savePrinterSettings({
        connectionType: "ble",
        protocol: settings.protocol,
        paperWidth: settings.paperWidth,
        ble: {
          deviceId: printer.deviceId,
          name: printer.name,
          serviceUUID,
          characteristicUUID,
          chunkSize: Number(settings.chunkSize) || 20,
          delayMs: Number(settings.delayMs) || 0,
        },
      });

      setConnected(true);
      setMessage("BLE printer connected successfully.");
    } catch (err) {
      setConnected(false);
      setError(err.message || "BLE connection failed.");
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async () => {
    try {
      setLoading(true);
      await disconnectPrinter();

      setConnected(false);
      setMessage("Printer disconnected.");
    } catch (err) {
      setError(err.message || "Disconnect failed.");
    } finally {
      setLoading(false);
    }
  };

  const runTestPrint = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const status = await getPrinterStatus();

      if (!status.connected) {
        throw new Error("Connect your Bluetooth printer first.");
      }

      const result = await testPrinter({
        printer: status.printer || printer || undefined,
        paperWidth: settings.paperWidth,
      });

      const sent = result?.bytesSent ?? result?.bytesWritten ?? "N/A";
      setMessage(`Test print sent successfully. Bytes: ${sent}`);
    } catch (err) {
      setError(err.message || "Test printing failed.");
    } finally {
      setLoading(false);
    }
  };

  const copyReport = async () => {
    if (!report) return;

    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setMessage("BLE diagnostic report copied.");
    } catch {
      setError("Unable to copy report.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F0] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* HEADER */}
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#E9CA43] p-3 text-[#24262B]">
              <Printer size={25} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#24262B]">{amritStaticT("Printer Settings")}</h1>

              <p className="text-sm text-gray-500">
                Amrit Jal Bluetooth thermal printer
              </p>
            </div>
          </div>
        </div>

        {/* NOTIFICATIONS */}
        {message && (
          <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            <CheckCircle2 size={19} />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* CONNECTION TYPE */}
        <section className="rounded-2xl border border-[#EDEAE0] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Bluetooth size={24} />
            <div>
              <p className="font-semibold">Bluetooth Thermal Printer</p>
              <p className="mt-1 text-xs text-gray-500">
                Supports Android APK &amp; Web Bluetooth (Chrome / Edge on HTTPS).
              </p>
            </div>
          </div>
        </section>

        {/* COMMON SETTINGS */}
        <section className="space-y-4 rounded-2xl border border-[#EDEAE0] bg-white p-5 shadow-sm">
          <h2 className="font-bold text-[#24262B]">{amritStaticT("Print Configuration")}</h2>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">{amritStaticT("Printer Protocol")}</label>

            <select
              value={settings.protocol}
              onChange={(e) => updateSetting("protocol", e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-yellow-500"
            >
              <option value="escpos">ESC/POS</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">{amritStaticT("Paper Width")}</label>

            <select
              value={settings.paperWidth}
              onChange={(e) => updateSetting("paperWidth", e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white p-3 outline-none focus:border-yellow-500"
            >
              <option value="58">58 mm</option>
              <option value="80">80 mm</option>
            </select>
          </div>
        </section>

        {/* BLE SETTINGS */}
        <section className="space-y-4 rounded-2xl border border-[#EDEAE0] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-[#24262B]">{amritStaticT("Bluetooth Printer")}</h2>

            <Bluetooth size={22} />
          </div>

          <button
            type="button"
            onClick={inspectPrinter}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#24262B] p-3 font-semibold text-white disabled:opacity-50"
          >
            {loading ? (
              <LoaderCircle className="animate-spin" size={19} />
            ) : (
              <Search size={19} />
            )}

            {loading ? amritStaticT("Inspecting...") : amritStaticT("Select & Inspect BLE Printer")}
          </button>

          {printer && (
            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-xs text-gray-500">Selected Printer</p>

              <p className="font-semibold text-gray-900">{printer.name}</p>

              <p className="break-all text-xs text-gray-500">
                {printer.deviceId}
              </p>
            </div>
          )}

          {report?.writableCharacteristics?.length > 0 && (
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">{amritStaticT("Writable Characteristic")}</label>

              <select
                value={selectedCharacteristic}
                onChange={(e) => setSelectedCharacteristic(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm"
              >
                {report.writableCharacteristics.map((item, index) => (
                  <option
                    key={`${item.serviceUUID}-${item.characteristicUUID}`}
                    value={`${item.serviceUUID}|${item.characteristicUUID}`}
                  >
                    Characteristic {index + 1} — {item.characteristicUUID}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-2 block text-xs text-gray-600">{amritStaticT("Chunk Size")}</label>

              <input
                type="number"
                min="20"
                value={settings.chunkSize}
                onChange={(e) => updateSetting("chunkSize", e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-gray-600">{amritStaticT("Delay (ms)")}</label>

              <input
                type="number"
                min="0"
                value={settings.delayMs}
                onChange={(e) => updateSetting("delayMs", e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-3"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={connectBle}
            disabled={loading || !selectedCharacteristic || !printer}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-50"
          >
            <Plug size={18} />{amritStaticT("Connect BLE Printer")}</button>
        </section>

        {/* CONNECTION ACTIONS */}
        <section className="rounded-2xl border border-[#EDEAE0] bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-bold text-[#24262B]">{amritStaticT("Printer Actions")}</h2>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleSaveSettings}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E9CA43] p-3 font-bold text-[#24262B]"
            >
              <Save size={18} />{amritStaticT("Save Settings")}</button>

            <button
              type="button"
              onClick={runTestPrint}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 p-3 font-semibold text-gray-800 disabled:opacity-50"
            >
              <Printer size={18} />{amritStaticT("Print Test Receipt")}</button>

            <button
              type="button"
              onClick={disconnect}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 p-3 font-semibold text-red-600 disabled:opacity-50"
            >
              <Unplug size={18} />{amritStaticT("Disconnect Printer")}</button>
          </div>

          {connected && (
            <p className="mt-3 flex items-center gap-2 text-sm text-green-700">
              <CheckCircle2 size={17} />
              BLE printer connected
            </p>
          )}
        </section>

        {/* DIAGNOSTIC REPORT */}
        {report && (
          <section className="rounded-2xl border border-[#EDEAE0] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-[#24262B]">{amritStaticT("BLE Diagnostic Report")}</h2>

              <button
                type="button"
                onClick={copyReport}
                className="flex items-center gap-2 text-sm text-blue-600"
              >
                <Copy size={16} />{amritStaticT("Copy")}</button>
            </div>

            <pre className="max-h-80 overflow-auto rounded-xl bg-gray-100 p-3 text-xs text-gray-800">
              {JSON.stringify(report, null, 2)}
            </pre>
          </section>
        )}

        <p className="text-center text-xs text-gray-500">
          Amrit Jal · Thermal Printer Configuration
        </p>
      </div>
    </div>
  );
}

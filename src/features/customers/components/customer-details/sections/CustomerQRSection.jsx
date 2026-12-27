import { useLanguage as useAmritStaticLanguage } from "../../../../../i18n/LanguageProvider";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  Info,
  Printer,
  QrCode,
  UserRound,
  Phone,
  MapPin,
  ExternalLink,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Navigation,
} from "lucide-react";

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";

  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  textarea.remove();
  return copied;
}

function safeFilename(value) {
  return String(value || "customer")
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 60);
}

function printQR({
  qrDataUrl,
  businessName,
  customerName,
  customerCode,
  phone,
  address,
}) {
  if (!qrDataUrl) {
    throw new Error("QR code is not ready yet.");
  }

  const printWindow = window.open("", "_blank", "width=650,height=780");

  if (!printWindow) {
    throw new Error("Please allow pop-ups to print the QR code.");
  }

  const doc = printWindow.document;
  doc.title = `Customer QR Pass - ${customerName}`;

  const style = doc.createElement("style");
  style.textContent = `
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 20px;
      background: #FAF9F5;
      color: #20223A;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      text-align: center;
    }
    .card {
      max-width: 400px;
      margin: 0 auto;
      background: #ffffff;
      border: 1px solid #E6E4DD;
      border-radius: 22px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(32,34,58,0.08);
    }
    .banner {
      background: #20223A;
      color: #ffffff;
      padding: 20px 24px;
    }
    .banner h2 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
    .banner p { margin: 4px 0 0; font-size: 11px; color: #C7D2FE; text-transform: uppercase; letter-spacing: 0.12em; }
    .body { padding: 24px; }
    .qr-box {
      display: inline-block;
      padding: 14px;
      border: 1px solid #ECEAE2;
      border-radius: 18px;
      background: #FAF9F5;
    }
    img { width: 220px; height: 220px; object-fit: contain; display: block; }
    h3 { margin: 18px 0 6px; font-size: 19px; color: #20223A; }
    .code {
      display: inline-block;
      margin: 4px 0 12px;
      padding: 6px 14px;
      border-radius: 999px;
      background: #EEF0FF;
      color: #3730A3;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .detail { margin: 5px 0; font-size: 13px; color: #475569; overflow-wrap: anywhere; }
    .footer {
      border-top: 1px dashed #E6E4DD;
      padding: 14px 20px;
      background: #FAF9F5;
      color: #64748B;
      font-size: 11px;
    }
    @media print {
      body { background: #ffffff; padding: 10px; }
      .card { box-shadow: none; }
    }
  `;

  doc.head.appendChild(style);

  const card = doc.createElement("main");
  card.className = "card";

  const banner = doc.createElement("div");
  banner.className = "banner";
  const heading = doc.createElement("h2");
  heading.textContent = businessName;
  const subtitle = doc.createElement("p");
  subtitle.textContent = "Customer Digital Pass";
  banner.append(heading, subtitle);

  const body = doc.createElement("div");
  body.className = "body";

  const qrBox = doc.createElement("div");
  qrBox.className = "qr-box";
  const image = doc.createElement("img");
  image.src = qrDataUrl;
  image.alt = "Customer QR Code";
  qrBox.appendChild(image);

  const name = doc.createElement("h3");
  name.textContent = customerName;

  const code = doc.createElement("div");
  code.className = "code";
  code.textContent = `ID: ${customerCode}`;

  const phoneText = doc.createElement("p");
  phoneText.className = "detail";
  phoneText.textContent = `Mobile: ${phone}`;

  const addressText = doc.createElement("p");
  addressText.className = "detail";
  addressText.textContent = address;

  body.append(qrBox, name, code, phoneText, addressText);

  const footer = doc.createElement("div");
  footer.className = "footer";
  footer.textContent = "Scan this QR code to open the verified customer profile.";

  card.append(banner, body, footer);
  doc.body.replaceChildren(card);

  const startPrint = () => {
    printWindow.focus();
    printWindow.print();
  };

  image.onload = startPrint;
  image.onerror = () => {
    printWindow.close();
  };

  if (image.complete && image.naturalWidth > 0) {
    startPrint();
  }
}

export default function CustomerQRSection({
  customer,
  qrImageUrl = "",
  businessName = "Amrit Jal",
}) {
  const { t: amritStaticT } = useAmritStaticLanguage();
  const [generatedQR, setGeneratedQR] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [generating, setGenerating] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const customerCode = String(customer?.code || customer?.id || "");
  const customerName = customer?.name?.trim() || "Customer";
  const phone = customer?.phone || "—";
  const area = customer?.area || "—";
  const address = customer?.address || "—";

  // Generate high-contrast Deep Ink QR matrix encoding the customer profile URL
  useEffect(() => {
    let active = true;

    async function generateQR() {
      setGenerating(true);
      setError("");
      setGeneratedQR("");
      setProfileUrl("");

      if (!customer?.id) {
        setError("Customer ID is missing. Cannot generate QR code.");
        setGenerating(false);
        return;
      }

      try {
        const url = `${window.location.origin}/customers/${encodeURIComponent(
          customer.id
        )}`;

        const dataUrl = await QRCode.toDataURL(url, {
          errorCorrectionLevel: "H",
          type: "image/png",
          quality: 1,
          margin: 2,
          width: 640,
          color: {
            dark: "#20223A",
            light: "#FFFFFF",
          },
        });

        if (!active) return;

        setProfileUrl(url);
        setGeneratedQR(dataUrl);
      } catch (err) {
        if (!active) return;
        setError(err?.message || "Unable to generate customer QR code.");
      } finally {
        if (active) setGenerating(false);
      }
    }

    void generateQR();

    return () => {
      active = false;
    };
  }, [customer?.id, retryCount]);

  const activeQR = qrImageUrl || generatedQR;

  async function handleCopy(value, type) {
    setActionMessage("");
    if (!value) return;

    const result = await copyText(value);
    if (result) {
      setCopied(type);
      setActionMessage(
        type === "code"
          ? "Customer ID copied to clipboard."
          : "Profile link copied to clipboard."
      );
      window.setTimeout(() => setCopied(""), 2000);
    } else {
      setCopied("");
      setActionMessage("Unable to copy automatically. Please copy manually.");
    }
  }

  async function handleShare() {
    setActionMessage("");
    if (!profileUrl) return;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${customerName} · ${businessName}`,
          text: `Customer Profile (${customerName} - ID: ${customerCode})`,
          url: profileUrl,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }

    await handleCopy(profileUrl, "link");
  }

  function handlePrint() {
    setActionMessage("");
    try {
      printQR({
        qrDataUrl: activeQR,
        businessName,
        customerName,
        customerCode,
        phone,
        address:
          address !== "—"
            ? address
            : area !== "—"
              ? area
              : "Address not provided",
      });
    } catch (err) {
      setActionMessage(err?.message || "Unable to open print window.");
    }
  }

  function handleDownload() {
    if (!activeQR) return;

    const link = document.createElement("a");
    link.href = activeQR;
    link.download = `customer-${safeFilename(customerCode)}-qr.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  if (!customer) {
    return (
      <div className="rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-8 text-center text-sm text-slate-500 shadow-2xs font-sans">
        <UserRound
          size={28}
          className="mx-auto mb-3 text-slate-300"
          aria-hidden="true"
        />
        Customer information is not available.
      </div>
    );
  }

  return (
    <section
      aria-labelledby="customer-qr-heading"
      className="w-full min-w-0 space-y-3.5 sm:space-y-5 font-sans text-[#20223A]"
    >
      {/* EXECUTIVE TOP HEADER */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] sm:rounded-[24px] border border-[#E6E4DD] bg-white p-3.5 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 sm:size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100">
            <QrCode size={21} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="customer-qr-heading"
                className="truncate text-sm sm:text-lg font-extrabold tracking-tight text-[#20223A]"
              >{amritStaticT("Customer QR Pass")}</h2>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                <span className="size-1.5 rounded-full bg-emerald-500" />{amritStaticT("Active")}</span>
            </div>
            <p className="mt-0.5 truncate text-[11px] sm:text-xs text-slate-500">
              Instant scan access, printable ID card & shareable profile link.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShare}
          disabled={!profileUrl}
          className="inline-flex h-9 sm:h-10 shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 text-xs font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white active:scale-95 disabled:opacity-50"
        >
          <Share2 size={14} aria-hidden="true" />
          <span>Share Pass</span>
        </button>
      </header>

      {/* MAIN 2-COLUMN WORKSPACE */}
      <div className="grid min-w-0 grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* DIGITAL ID PASS CARD (First on mobile for quick scanning) */}
        <article className="order-1 overflow-hidden rounded-[22px] sm:rounded-[26px] border border-[#E6E4DD] bg-white shadow-[0_10px_30px_rgba(32,34,58,0.06)] lg:order-2">
          {/* Dark Pass Top Header */}
          <div className="relative overflow-hidden bg-gradient-to-r from-[#20223A] via-[#282B4A] to-[#1A1C30] px-4 py-3.5 text-white">
            <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-indigo-500/25 blur-xl" />
            <div className="relative flex items-center justify-between gap-2">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.16em] text-indigo-300">
                  {businessName}
                </p>
                <p className="mt-0.5 text-xs font-bold text-white">
                  Scan to Verify Profile
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-100 ring-1 ring-white/15">
                <Sparkles size={10} aria-hidden="true" />
                QR ID
              </span>
            </div>
          </div>

          {/* QR Matrix Container */}
          <div className="flex flex-col items-center p-4 text-center sm:p-5">
            <div className="relative flex size-56 max-w-full items-center justify-center rounded-2xl border border-[#ECEAE2] bg-[#FAF9F5] p-3.5 shadow-inner sm:size-60">
              {/* Viewfinder corner accents */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-2 size-3.5 rounded-tl-md border-l-2 border-t-2 border-indigo-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-2 size-3.5 rounded-tr-md border-r-2 border-t-2 border-indigo-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-2 size-3.5 rounded-bl-md border-b-2 border-l-2 border-indigo-500"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 right-2 size-3.5 rounded-br-md border-b-2 border-r-2 border-indigo-500"
              />

              {generating ? (
                <div className="flex flex-col items-center gap-2.5">
                  <LoaderCircle
                    size={28}
                    className="animate-spin text-indigo-600"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-semibold text-slate-500">{amritStaticT("Generating QR pass...")}</p>
                </div>
              ) : activeQR ? (
                <img
                  src={activeQR}
                  alt={`QR code for ${customerName}`}
                  className="size-full rounded-lg bg-white p-1.5 object-contain shadow-2xs"
                />
              ) : (
                <div className="px-3">
                  <QrCode
                    size={38}
                    className="mx-auto text-slate-300"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-xs font-bold text-[#20223A]">
                    QR code unavailable
                  </p>
                  <button
                    type="button"
                    onClick={() => setRetryCount((c) => c + 1)}
                    className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700"
                  >
                    <RefreshCw size={12} />{amritStaticT("Regenerate")}</button>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 flex w-full items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-left text-xs text-rose-800"
              >
                <AlertCircle
                  size={15}
                  className="mt-0.5 shrink-0 text-rose-600"
                  aria-hidden="true"
                />
                <span className="break-words">{error}</span>
              </div>
            )}

            {/* Download & Print Buttons */}
            <div className="mt-4 grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!activeQR}
                className="inline-flex h-10 sm:h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={15} aria-hidden="true" />
                <span>{amritStaticT("Download")}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                disabled={!activeQR}
                className="inline-flex h-10 sm:h-11 items-center justify-center gap-1.5 rounded-xl bg-[#20223A] px-3 text-xs sm:text-sm font-bold text-white shadow-xs transition hover:bg-indigo-600 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Print Pass</span>
              </button>
            </div>

            <p className="mt-3 text-[10px] leading-4 text-slate-400">
              Encodes only the secure profile URL—no sensitive phone or balance data is exposed in raw text.
            </p>
          </div>
        </article>

        {/* CUSTOMER IDENTITY & QUICK SHARE CONTROLS */}
        <section className="order-2 flex min-w-0 flex-col justify-between rounded-[22px] sm:rounded-[26px] border border-[#E6E4DD] bg-white p-4 shadow-[0_8px_28px_rgba(32,34,58,0.04)] sm:p-5 lg:order-1">
          <div>
            {/* Customer Header Chip */}
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-[#EEF0FF] to-white text-sm font-extrabold text-indigo-800 shadow-2xs sm:size-12 sm:text-base">
                {customerName.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm sm:text-base font-extrabold text-[#20223A]">
                  {customerName}
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {businessName} · Verified Customer Record
                </p>
              </div>
            </div>

            {/* Structured Detail Tiles */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{amritStaticT("Customer ID")}</span>
                <p className="mt-1 break-all text-xs font-extrabold text-[#20223A] tabular-nums">
                  {customerCode || "Not assigned"}
                </p>
              </div>

              <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Phone size={11} className="text-indigo-600" aria-hidden="true" />{amritStaticT("Mobile Number")}</span>
                <p className="mt-1 break-all text-xs font-extrabold text-[#20223A] tabular-nums">
                  {phone}
                </p>
              </div>

              <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <Navigation size={11} className="text-indigo-600" aria-hidden="true" />{amritStaticT("Area / Locality")}</span>
                <p className="mt-1 break-words text-xs font-extrabold text-[#20223A]">
                  {area}
                </p>
              </div>

              <div className="rounded-xl border border-[#ECEAE2] bg-[#FAF9F5] p-3">
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <MapPin size={11} className="text-indigo-600" aria-hidden="true" />{amritStaticT("Address")}</span>
                <p className="mt-1 break-words text-xs font-extrabold text-[#20223A]">
                  {address}
                </p>
              </div>
            </div>

            {/* Encoded URL Preview Box */}
            {profileUrl && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-[#EEF0FF]/50 px-3 py-2">
                <span className="min-w-0 truncate text-[11px] font-semibold text-indigo-950/80">
                  {profileUrl}
                </span>
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={amritStaticT("Open customer profile in new tab")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-indigo-700 shadow-2xs ring-1 ring-indigo-100 transition hover:bg-indigo-600 hover:text-white"
                >
                  <span>{amritStaticT("Open")}</span>
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          {/* Copy & Share Action Row */}
          <div className="mt-4 space-y-2.5 border-t border-[#F1EFEA] pt-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopy(customerCode, "code")}
                disabled={!customerCode}
                className="inline-flex h-10 sm:h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-800 active:scale-95 disabled:opacity-50"
              >
                {copied === "code" ? (
                  <Check size={15} className="text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy size={15} className="text-indigo-600" aria-hidden="true" />
                )}
                <span>{copied === "code" ? "Copied ID" : "Copy ID"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(profileUrl, "link")}
                disabled={!profileUrl}
                className="inline-flex h-10 sm:h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E6E4DD] bg-[#FAF9F5] px-3 text-xs sm:text-sm font-bold text-[#20223A] transition hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-800 active:scale-95 disabled:opacity-50"
              >
                {copied === "link" ? (
                  <Check size={15} className="text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy size={15} className="text-indigo-600" aria-hidden="true" />
                )}
                <span>{copied === "link" ? "Copied Link" : "Copy Link"}</span>
              </button>
            </div>

            {actionMessage && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-lg bg-emerald-50/80 py-1.5 text-center text-[11px] font-bold text-emerald-800"
              >
                {actionMessage}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* SECURITY & USAGE NOTE */}
      <footer className="flex items-start gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#EEF0FF]/70 to-white p-3.5 sm:p-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-700 shadow-2xs ring-1 ring-indigo-100">
          <ShieldCheck size={17} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-[#20223A]">
            Protected QR Identification
          </p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-600 sm:text-xs">
            Scanning this QR opens the customer's {businessName} profile link. Only authenticated staff members with account permissions can view or record deliveries.
          </p>
        </div>
      </footer>
    </section>
  );
}

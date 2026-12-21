export const TEMPLATE_VARIABLES = [
  { key: "{{customer_name}}", label: "+ Customer Name" },
  { key: "{{due_amount}}", label: "+ Due Amount (₹)" },
  { key: "{{due_jars}}", label: "+ Due Jars" },
  { key: "{{delivered_qty}}", label: "+ Today Delivered" },
  { key: "{{received_qty}}", label: "+ Today Received" },
  { key: "{{date}}", label: "+ Today Date" },
  { key: "{{business_name}}", label: "+ Business Name" },
];

export const DEFAULT_WHATSAPP_TEMPLATES = [
  {
    id: "payment_reminder_hinglish",
    category: "payment_due",
    name: "Payment Reminder (Hinglish)",
    language: "Hinglish",
    body:
      "Namaste *{{customer_name}}* ji 🙏,\n\nAapke *{{business_name}}* account mein *₹{{due_amount}}* ka payment pending hai.\nKripya jaldi payment clear karne ki kripa karein.\n\nDhanyavaad! 💧",
  },
  {
    id: "payment_reminder_english",
    category: "payment_due",
    name: "Payment Reminder (English)",
    language: "English",
    body:
      "Hello *{{customer_name}}*,\n\nThis is a gentle reminder from *{{business_name}}* that an amount of *₹{{due_amount}}* is currently due on your account.\nPlease settle the balance at your earliest convenience.\n\nThank you!",
  },
  {
    id: "due_jars_hinglish",
    category: "due_jars",
    name: "Empty Jar Return Alert (Hinglish)",
    language: "Hinglish",
    body:
      "Namaste *{{customer_name}}* ji 🙏,\n\n*{{business_name}}* ke *{{due_jars}} empty water jars* aapke paas pending hain.\nAgli delivery ke samay kripya khali jars wapas kar dein taaki supply regular bani rahe.\n\nDhanyavaad! 💧",
  },
  {
    id: "delivery_receipt_hinglish",
    category: "today_delivery",
    name: "Daily Delivery Update (Hinglish)",
    language: "Hinglish",
    body:
      "Namaste *{{customer_name}}* ji,\n\n📅 Date: *{{date}}*\n🚚 Delivered Jars: *{{delivered_qty}}*\n🔄 Empty Jars Received: *{{received_qty}}*\n📦 Total Due Jars: *{{due_jars}}*\n💰 Total Due Balance: *₹{{due_amount}}*\n\n— *{{business_name}}*",
  },
  {
    id: "general_notice_hinglish",
    category: "broadcast",
    name: "Holiday / Supply Notice (Hinglish)",
    language: "Hinglish",
    body:
      "Namaste *{{customer_name}}* ji 🙏,\n\n*{{business_name}}* ki taraf se zaroori soochna: Kal delivery timing mein badlav rahega. Kripya apna order pehle confirm kar dein.\n\nDhanyavaad! 💧",
  },
];

export function renderWhatsAppMessage(templateBody, customer, businessName = "Amrit Jal") {
  const formattedDate = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const replacements = {
    "{{customer_name}}": customer?.name || "Customer",
    "{{due_amount}}": Number(customer?.dueAmount || 0).toLocaleString("en-IN"),
    "{{due_jars}}": String(customer?.dueJars ?? 0),
    "{{delivered_qty}}": String(customer?.todayDelivery?.delivered ?? 0),
    "{{received_qty}}": String(customer?.todayDelivery?.received ?? 0),
    "{{date}}": formattedDate,
    "{{business_name}}": businessName || "Amrit Jal",
  };

  let output = String(templateBody || "");
  for (const [token, value] of Object.entries(replacements)) {
    output = output.split(token).join(value);
  }
  return output;
}

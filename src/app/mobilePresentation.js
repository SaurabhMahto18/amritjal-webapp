// Classifies existing routes for responsive presentation only.
const themeByModule = {
  deliveries:"operations", jars:"operations", products:"operations", routes:"operations", events:"operations", "load-unload":"operations", imports:"operations", "monthly-card":"operations",
  customers:"people", groups:"people", employees:"people", leaves:"people", "employee-payments":"people",
  payments:"billing", invoices:"billing", expenses:"billing", ledger:"billing", "wallet-transactions":"billing", "security-deposits":"billing",
  reports:"business", subscription:"business", settings:"business",
  announcements:"communication", sms:"communication", whatsapp:"communication", support:"communication",
};
export function mobilePresentation(pathname) {
  const parts=String(pathname||"/").split("/").filter(Boolean);
  const module=parts[0]||"dashboard";
  let page="list";
  if(module==="dashboard") page="dashboard";
  else if(module==="invoices" && parts.includes("print")) page="print";
  else if(module==="monthly-card" || (module==="deliveries" && parts[1]==="bulk")) page="register";
  else if(module==="settings") page="settings";
  else if(module==="reports") page="report";
  else if(module==="subscription") page="subscription";
  else if(module==="imports" || parts[1]==="import" || parts[1]==="new" || parts.at(-1)==="edit" || parts[1]==="printer-settings") page="form";
  else if(parts.length>1) page="detail";
  else if(["sms","whatsapp","announcements","support"].includes(module)) page="communication";
  return {page,theme:themeByModule[module]||"business",module};
}

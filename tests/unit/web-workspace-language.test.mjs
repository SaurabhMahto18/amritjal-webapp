import test from "node:test";
import assert from "node:assert/strict";
import { loadLanguage, translate } from "../../src/i18n/index.js";
import en from "../../src/i18n/locales/en.json" with {type:"json"};
const locales={bn:/[\u0980-\u09FF]/u,mr:/[\u0900-\u097F]/u,ta:/[\u0B80-\u0BFF]/u,te:/[\u0C00-\u0C7F]/u,gu:/[\u0A80-\u0AFF]/u};
const operationalLabels=[
"Registration Requests","Registered Businesses","System Configuration","Export CSV","Announcement Title","Operator Email","Enter password","Customer ID","Price Per Jar (₹)","Invoice Preferences","Opening Delivery","Security Deposit Amount (₹)","Customer account summary","New Delivery","Loading delivery records...","Edit delivery","Add Employee","Employee sections","Booking Date","Record Event Payment","Event Status","Search expenses","Create New Group","Import Summary Report","Invoice Date","Invoice Records","Loading invoices...","Loading inventory...","Current Stock","Running Balance","Daily Delivery Report","Loading customer products...","Payment Receipt Details","Selling Price","Stock","Refresh reports","Delivery Routes","Save Settings","Communication Settings","SMS Alerts","Subscription workspace","Subscription Plan","Support Tickets","Search support tickets","Wallet Transactions","Search wallet transactions","WhatsApp customer","Route Management","Loading monthly register...","Customer web sign-in is not available yet.","Customer Statistics","Delete pending payment","Manage Access","Close My Account","Search product or SKU..."
];
test("regional workspace labels are real native-script translations for all five locales",async()=>{
 for(const [lang,script] of Object.entries(locales)){
  const cat=await loadLanguage(lang);
  assert.ok(Object.keys(cat).length>=1176, lang);
  for(const [key,value] of Object.entries(cat)){
   assert.ok(Object.hasOwn(en,key),lang+' '+key);
   assert.notEqual(value,key,lang+' '+key);
   assert.match(value,script,lang+' '+key);
  }
  for(const key of operationalLabels){
   assert.ok(Object.hasOwn(en,key),key);
   assert.ok(Object.hasOwn(cat,key),lang+' '+key);
   assert.notEqual(translate(lang,key),key);
  }
 }
});

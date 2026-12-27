import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, LANGUAGE_STORAGE_KEY, normalizeLanguage, readLanguage, saveLanguage, isLanguageLoaded, loadLanguage, translate, translatePageTitle } from "../../src/i18n/index.js";
import en from "../../src/i18n/locales/en.json" with { type: "json" };
import hi from "../../src/i18n/locales/hi.json" with { type: "json" };
import hinglish from "../../src/i18n/locales/hinglish.json" with { type: "json" };

const nativeScripts = {
  hi: /[\u0900-\u097F]/u, bn: /[\u0980-\u09FF]/u, mr: /[\u0900-\u097F]/u,
  ta: /[\u0B80-\u0BFF]/u, te: /[\u0C00-\u0C7F]/u, gu: /[\u0A80-\u0AFF]/u
};
const core = ["Language","Dashboard","Customers","Customer","Business Login","Customer Login",
  "Customer account access","Product","Solutions","Resources","Free Tools","Company & Help",
  "Payments","Deliveries","Invoices","Expenses","Save","Cancel","Edit","Delete","Settings",
  "Sign in","Password","Create account","Pricing","Contact","Help Center","Business Guides",
  "Cancellation & Refund Policy","Cookie Policy","Acceptable Use Policy","Account & Data Deletion"];

test("English only is eager; all seven optional catalogs are lazily loaded, deduplicated and cached", async () => {
  for (const [key,expected] of Object.entries(en)) assert.equal(translate("en",key),expected);
  assert.equal(isLanguageLoaded("en"),true);
  for(const {id} of LANGUAGES.filter(item=>item.id!=="en")) {
    assert.equal(isLanguageLoaded(id),false,id);
    assert.equal(translate(id,"Customers"),"Customers");
    const first=loadLanguage(id);
    assert.equal(loadLanguage(id),first);
    await first;
    assert.equal(isLanguageLoaded(id),true);
    assert.equal(await loadLanguage(id),await first);
  }
});

test("exactly eight choices, correct native-script labels and region-aware locales", () => {
  assert.deepEqual(LANGUAGES.map(x=>x.id),["en","hi","hinglish","bn","mr","ta","te","gu"]);
  assert.equal(LANGUAGES.find(x=>x.id==="hinglish").htmlLang,"hi-Latn");
  for(const item of LANGUAGES) {
    assert.equal(normalizeLanguage(item.id),item.id);
    assert.ok(item.loadingLabel.length>0);
    if(nativeScripts[item.id]) {
      assert.equal(item.htmlLang,item.id);
      assert.equal(item.locale,item.id+"-IN");
      assert.match(item.label,nativeScripts[item.id]);
      assert.match(item.loadingLabel,nativeScripts[item.id]);
    }
    assert.ok(new Intl.DateTimeFormat(item.locale).format(new Date("2026-12-27T00:00:00Z")));
  }
  assert.equal(normalizeLanguage("invalid"),"en");
});

test("retain original complete Hindi/Hinglish catalogs and English aliases", async () => {
  for (const catalog of [hi,hinglish]) {
    assert.deepEqual(Object.keys(catalog).sort(),Object.keys(en).sort());
    assert.ok(Object.values(catalog).every(x=>typeof x==="string"&&x.length));
  }
  await Promise.all([loadLanguage("hi"),loadLanguage("hinglish")]);
  assert.equal(translate("hi","Customers"),hi.Customers);
  assert.match(translate("hi","Customers"),nativeScripts.hi);
  assert.equal(translate("hinglish","Expenses"),"Kharch");
  assert.equal(translate("en","nav.customers"),"Customers");
  assert.equal(translatePageTitle("hi","Customers - Create"),hi.Customers+" - "+hi.Create);
});

test("five new languages contain actual translations for shared core UI and use English fallback for remaining keys",async()=>{
  for(const id of ["bn","mr","ta","te","gu"]){
    const catalog=await loadLanguage(id),keys=Object.keys(catalog);
    assert.ok(keys.length>=450,id+" meaningful catalog coverage");
    assert.ok(keys.length<Object.keys(en).length,id+" honestly partial catalog");
    assert.ok(keys.every(k=>Object.hasOwn(en,k)),id+" canonical key");
    assert.ok(Object.values(catalog).every(v=>typeof v==="string"&&v.length>0));
    for(const key of core){
      assert.ok(Object.hasOwn(catalog,key),id+": "+key);
      assert.match(translate(id,key),nativeScripts[id],id+": "+key);
      assert.notEqual(translate(id,key),key,id+": real translation for "+key);
    }
    assert.ok(Object.values(catalog).filter(value=>nativeScripts[id].test(value)).length>=450);
    const missing=Object.keys(en).find(key=>!Object.hasOwn(catalog,key)&&en[key]===key);
    assert.ok(missing);
    assert.equal(translate(id,missing),missing,id+" missing text fallback");
    assert.equal(translate(id,"Unknown dynamic customer name"),"Unknown dynamic customer name");
    assert.equal(translatePageTitle(id,"Customers - Create"),catalog.Customers+" - "+catalog.Create);
  }
});

test("preference survives reload for every language; invalid and denied storage are safe", () => {
  const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  assert.equal(readLanguage(storage),"en");
  for(const {id} of LANGUAGES){
    assert.equal(saveLanguage(storage,id),id);
    assert.equal(values.get(LANGUAGE_STORAGE_KEY),id);
    assert.equal(readLanguage(storage),id);
  }
  assert.equal(saveLanguage(storage,"invalid"),"en");
  const denied={getItem(){throw new Error()},setItem(){throw new Error()}};
  assert.equal(readLanguage(denied),"en");
  assert.equal(saveLanguage(denied,"ta"),"ta");
});

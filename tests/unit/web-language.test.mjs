import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, LANGUAGE_STORAGE_KEY, normalizeLanguage, readLanguage, saveLanguage, isLanguageLoaded, loadLanguage, translate, translatePageTitle } from "../../src/i18n/index.js";
import en from "../../src/i18n/locales/en.json" with { type: "json" };
import hi from "../../src/i18n/locales/hi.json" with { type: "json" };
import hinglish from "../../src/i18n/locales/hinglish.json" with { type: "json" };

test("English aliases only are eager; non-English catalog is loaded lazily, deduplicated, and cached", async () => {
  for (const [key, expected] of Object.entries(en)) assert.equal(translate("en", key), expected);
  assert.equal(isLanguageLoaded("en"), true);
  assert.equal(isLanguageLoaded("hi"), false);
  assert.equal(isLanguageLoaded("hinglish"), false);
  assert.equal(translate("hi","Customers"),"Customers");
  const first = loadLanguage("hi");
  assert.equal(loadLanguage("hi"),first);
  await first;
  assert.equal(isLanguageLoaded("hi"),true);
  assert.equal(isLanguageLoaded("hinglish"),false);
  assert.equal(translate("hi","Customers"),"ग्राहक");
  await loadLanguage("hinglish");
  assert.equal(isLanguageLoaded("hinglish"),true);
  assert.equal(translate("hinglish","Expenses"),"Kharch");
  assert.equal(await loadLanguage("hi"),await first);
});

test("only English, Hindi and Hinglish; complete catalog keys", async () => {
  assert.deepEqual(LANGUAGES.map(x => x.id), ["en", "hi", "hinglish"]);
  for (const catalog of [hi, hinglish]) {
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(en).sort());
    assert.ok(Object.values(catalog).every(x => typeof x === "string" && x.length));
  }
  await Promise.all([loadLanguage("hi"), loadLanguage("hinglish")]);
  assert.equal(normalizeLanguage("ta"), "en");
  assert.equal(translate("hi", "Customers"), "ग्राहक");
  assert.equal(translate("hinglish", "Expenses"), "Kharch");
  assert.equal(translate("en", "nav.customers"), "Customers");
  assert.equal(translatePageTitle("hi", "Customers - Create"), "ग्राहक - बनाएँ");
  assert.equal(translate("hi", "Unknown dynamic name"), "Unknown dynamic name");
});

test("preference survives reload, invalid values and denied storage are safe", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(readLanguage(storage), "en");
  assert.equal(saveLanguage(storage, "hinglish"), "hinglish");
  assert.equal(values.get(LANGUAGE_STORAGE_KEY), "hinglish");
  assert.equal(readLanguage(storage), "hinglish");
  assert.equal(saveLanguage(storage, "invalid"), "en");
  const denied = { getItem(){throw new Error()}, setItem(){throw new Error()} };
  assert.equal(readLanguage(denied), "en");
  assert.equal(saveLanguage(denied, "hi"), "hi");
});

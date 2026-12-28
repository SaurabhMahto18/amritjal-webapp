import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runQuickActionMutation } from "../../src/features/dashboard/components/dashboardQuickActionMutation.js";

test("all eight dashboard actions use canonical forms and services", () => {
  const dialog = readFileSync(new URL("../../src/features/dashboard/components/dashboardQuickActionLoaders.js", import.meta.url), "utf8");
  const expected = [
    ["deliveries", "DeliveryForm", "service.create(payload)"],
    ["payments", "PaymentsPage", "service.createPayment(payload)"],
    ["customers", "CustomerForm", "service.create(payload)"],
    ["expenses", "ExpenseForm", "service.create(payload)"],
    ["groups", "GroupForm", "service.create(payload)"],
    ["events", "EventFormModal", "service.create(payload)"],
    ["jars", "JarTransactionForm", "service.createTransaction(payload)"],
    ["products", "ProductForm", "service.create(payload)"],
  ];
  for (const [feature, component, mutation] of expected) {
    const entry = dialog.split('"/' + feature + '": async (')[1]?.split("\n  },")[0];
    assert.ok(entry, feature);
    assert.ok(dialog.split('"/' + feature + '": () => Promise.all([')[1]?.split("\n")[0].includes(component), component);
    assert.ok(entry.includes(mutation), mutation);
  }
});

test("concurrent submits are suppressed, successful write refreshes and closes once", async () => {
  const lock = { current: false };
  const calls = [];
  let resolve;
  const pending = new Promise((r) => { resolve = r; });
  const args = { lock, save: () => { calls.push("write"); return pending; },
    setSaving: (value) => calls.push(value), onClose: () => calls.push("close"),
    onSaved: (result) => calls.push(result) };
  const first = runQuickActionMutation(args);
  assert.equal(await runQuickActionMutation(args), false);
  resolve("saved");
  assert.equal(await first, true);
  assert.deepEqual(calls, [true, "write", false, "close", "saved"]);
});

test("failed write stays open, unlocks and can be retried", async () => {
  const lock = { current: false };
  const calls = [];
  const args = { lock, save: () => { throw new Error("Denied"); },
    setSaving: (value) => calls.push(value), onClose: () => calls.push("close"),
    onSaved: () => calls.push("refresh") };
  await assert.rejects(runQuickActionMutation(args), /Denied/);
  assert.equal(lock.current, false);
  assert.deepEqual(calls, [true, false]);
  assert.equal(await runQuickActionMutation({ ...args, save: async () => ({ id: "fixture" }) }), true);
});

test("refresh failure is never presented as a rejected database write", async () => {
  assert.equal(await runQuickActionMutation({ lock: { current: false },
    save: async () => ({ id: "fixture" }), setSaving: () => {},
    onClose: () => {}, onSaved: () => Promise.reject(new Error("Offline")) }), true);
});

test("interaction intent warms code only; each popup open fetches fresh lookups", async () => {
  const file = readFileSync(new URL("../../src/features/dashboard/components/dashboardQuickActionLoaders.js", import.meta.url), "utf8");
  const fixture = `
    export let codeImports = 0;
    export let dataReads = 0;
    const service = { getCustomers: async () => { dataReads++; return []; },
      getEmployees: async () => { dataReads++; return []; },
      getProducts: async () => { dataReads++; return []; },
      create: async () => ({ id: "fixture" }) };
    async function fixtureImport() { codeImports++; return { default: service }; }
  `;
  const source = fixture + file.replaceAll("import(", "fixtureImport(");
  const mod = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
  mod.warmDashboardQuickAction("/deliveries");
  mod.warmDashboardQuickAction("/deliveries");
  await Promise.resolve();
  assert.equal(mod.dataReads, 0);
  const warmed = mod.codeImports;
  assert.ok(warmed >= 2);
  await mod.loadDashboardQuickAction("/deliveries");
  assert.equal(mod.codeImports, warmed);
  assert.equal(mod.dataReads, 2);
  await mod.loadDashboardQuickAction("/deliveries");
  assert.equal(mod.codeImports, warmed);
  assert.equal(mod.dataReads, 4);
});

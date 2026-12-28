const moduleLoaders = {
  "/deliveries": () => Promise.all([import("../../deliveries/components/DeliveryForm"), import("../../deliveries/services/deliveryService")]),
  "/payments": () => Promise.all([import("../../payments/pages/PaymentsPage"), import("../../payments/services/paymentService")]),
  "/customers": () => Promise.all([import("../../customers/components/CustomerForm"), import("../../customers/services/customerService")]),
  "/expenses": () => Promise.all([import("../../expenses/components/ExpenseForm"), import("../../expenses/services/expenseService")]),
  "/groups": () => Promise.all([import("../../groups/components/GroupForm"), import("../../groups/services/groupService")]),
  "/events": () => Promise.all([import("../../events/components/EventFormModal"), import("../../events/services/eventService")]),
  "/jars": () => Promise.all([import("../../jars/components/JarTransactionForm"), import("../../jars/services/jarService")]),
  "/products": () => Promise.all([import("../../products/components/ProductForm"), import("../../products/services/productService")]),
};

const actionAdapters = {
  "/deliveries": async ([{ default: Form }, { default: service }]) => {
    const [customers, employees] = await Promise.all([service.getCustomers(), service.getEmployees()]);
    return { Form, props: { customers, employees }, save: (payload) => service.create(payload) };
  },
  "/payments": async ([{ AddPaymentModal: Form }, { default: service }]) => {
    const [customers, employees] = await Promise.all([service.getCustomers(), service.getEmployees()]);
    return { Form, kind: "payment", props: { customers, employees }, save: (payload) => service.createPayment(payload) };
  },
  "/customers": async ([{ default: Form }, { default: service }]) => {
    return { Form, save: (payload) => service.create(payload) };
  },
  "/expenses": async ([{ default: Form }, { default: service }]) => {
    return { Form, save: (payload) => service.create(payload) };
  },
  "/groups": async ([{ default: Form }, { default: service }]) => {
    return { Form, kind: "group", save: (payload) => service.create(payload) };
  },
  "/events": async ([{ default: Form }, { default: service }]) => {
    return { Form, kind: "event", props: { customers: await service.getCustomers() }, save: (payload) => service.create(payload) };
  },
  "/jars": async ([{ default: Form }, { jarService: service }]) => {
    const [products, customers, employees] = await Promise.all([
      service.getProducts(), service.getCustomers(), service.getEmployees(),
    ]);
    return { Form, kind: "jar", props: { products, customers, employees }, save: (payload) => service.createTransaction(payload) };
  },
  "/products": async ([{ default: Form }, { default: service }]) => {
    return { Form, save: (payload) => service.create(payload) };
  },
};

const codePromises = new Map();
function normalizePath(path) {
  return path?.replace(/\/new\/$|\/new$/, "");
}
function loadCode(path) {
  if (!Object.hasOwn(moduleLoaders, path)) return Promise.reject(new Error("This action is unavailable."));
  if (!codePromises.has(path)) {
    const pending = moduleLoaders[path]().catch((error) => {
      codePromises.delete(path);
      throw error;
    });
    codePromises.set(path, pending);
  }
  return codePromises.get(path);
}

// Prefetch JavaScript modules only in response to an explicit interaction intent.
// No database request, business context, customer list or other data is retained.
export function warmDashboardQuickAction(path) {
  if (globalThis.navigator?.connection?.saveData) return;
  void loadCode(normalizePath(path)).catch(() => {});
  void import("./DashboardQuickActionDialog").catch(() => {});
}

export async function loadDashboardQuickAction(path) {
  path = normalizePath(path);
  if (!Object.hasOwn(actionAdapters, path)) throw new Error("This action is unavailable.");
  return actionAdapters[path](await loadCode(path));
}
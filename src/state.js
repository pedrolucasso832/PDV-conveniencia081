import { navItems } from "./constants.js";
import { loadFallbackState, loadPersistedState, prepareStateForSave, resetPersistedState, savePersistedState } from "./persistence.js";
import { calculateCashExpected, numberFromInput, openCashSession, payableStatus, todayIso } from "./utils.js";

export const app = {
  state: loadFallbackState(),
  storageReady: false,
  storagePath: "",
  currentUser: null,
  activeModule: "dashboard",
  toast: null,
  loginForm: defaultLoginForm(),
  productForm: blankProductForm(loadFallbackState()),
  productSearch: "",
  salesFilters: {
    date: "",
    startTime: "",
    endTime: "",
  },
  categoryName: "",
  supplierName: "",
  stockForm: {
    productId: "",
    type: "Entrada",
    quantity: "1",
    note: "",
  },
  barcodeInput: "",
  manualSearch: "",
  cart: [],
  discount: "0",
  paymentMethod: "Dinheiro",
  received: "",
  paymentDialogOpen: false,
  cashOpenAmount: "100",
  cashMovement: {
    type: "Sangria",
    amount: "",
    note: "",
  },
  cashCloseAmount: "",
  accountForm: defaultAccountForm(),
};

let renderCallback = () => {};
let toastTimer = 0;

export function setRenderCallback(callback) {
  renderCallback = callback;
}

export function requestRender(focusHint = null) {
  renderCallback(focusHint);
}

export function initializeAppState() {
  return loadPersistedState()
    .then((result) => {
      app.state = result.state;
      app.productForm = blankProductForm(result.state);
      app.storagePath = result.dbPath ?? "";
      app.storageReady = true;
      requestRender();
    })
    .catch(() => {
      app.storageReady = true;
      notify("error", "Nao foi possivel abrir a base local. Usando fallback temporario.");
    });
}

export function canAccess(user, item) {
  return user.role === "Administrador" || item.roles.includes(user.role);
}

export function defaultLoginForm() {
  return {
    username: "admin",
    password: "admin081",
  };
}

export function defaultAccountForm() {
  return {
    description: "",
    category: "Despesa fixa",
    customCategory: "",
    fixedExpenseType: "Energia",
    customFixedExpenseType: "",
    supplierId: "",
    amount: "",
    installments: "1",
    dueDate: todayIso(),
    paidNow: false,
    paymentMethod: "Pix",
    note: "",
  };
}

export function blankProductForm(state) {
  return {
    id: "",
    name: "",
    barcode: "",
    categoryId: state.categories[0]?.id ?? "",
    supplierId: state.suppliers[0]?.id ?? "",
    costPrice: "",
    salePrice: "",
    stock: "0",
    minStock: "0",
    expiryDate: "",
  };
}

export function getCategoryName(id) {
  return app.state.categories.find((category) => category.id === id)?.name ?? "Sem categoria";
}

export function getSupplierName(id) {
  return app.state.suppliers.find((supplier) => supplier.id === id)?.name ?? "Sem fornecedor";
}

export function computeView() {
  const state = app.state;
  const openCash = openCashSession(state);
  const visibleNav = app.currentUser ? navItems.filter((item) => canAccess(app.currentUser, item)) : [];
  const activeProducts = state.products.filter((product) => product.status === "Ativo");
  const activeSuppliers = state.suppliers.filter((supplier) => supplier.active);
  const lowStockProducts = activeProducts.filter((product) => product.stock <= product.minStock);
  const today = todayIso();
  const finishedSales = state.sales.filter((sale) => sale.status === "Finalizada");
  const filteredSales = state.sales.filter((sale) => {
    const saleDate = sale.createdAt.slice(0, 10);
    const saleTime = sale.createdAt.slice(11, 16);

    return (
      (!app.salesFilters.date || saleDate === app.salesFilters.date) &&
      (!app.salesFilters.startTime || saleTime >= app.salesFilters.startTime) &&
      (!app.salesFilters.endTime || saleTime <= app.salesFilters.endTime)
    );
  });
  const productsSoldByDay = buildProductsSoldByDay(filteredSales);
  const todaySales = finishedSales.filter((sale) => sale.createdAt.slice(0, 10) === today);
  const todayRevenue = todaySales.reduce((total, sale) => total + sale.total, 0);
  const todayProfit = todaySales.reduce((total, sale) => total + sale.grossProfit, 0);
  const overdueAccounts = state.accountsPayable.filter((account) => payableStatus(account) === "Atrasada");
  const pendingAccountsTotal = state.accountsPayable
    .filter((account) => ["Pendente", "Atrasada"].includes(payableStatus(account)))
    .reduce((total, account) => total + account.amount, 0);
  const cartItems = app.cart.map((item) => ({
    ...item,
    subtotal: item.quantity * item.unitPrice,
    grossProfit: item.quantity * (item.unitPrice - item.costPrice),
  }));
  const cartSubtotal = cartItems.reduce((total, item) => total + item.subtotal, 0);
  const discountValue = Math.min(Math.max(numberFromInput(app.discount), 0), cartSubtotal);
  const cartTotal = cartSubtotal - discountValue;
  const hasReceivedValue = app.received.trim().length > 0;
  const receivedValue = numberFromInput(app.received);
  const changeValue = app.paymentMethod === "Dinheiro" && hasReceivedValue ? Math.max(receivedValue - cartTotal, 0) : 0;
  const filteredProducts = state.products.filter((product) => {
    const term = app.productSearch.trim().toLowerCase();
    return (
      !term ||
      product.name.toLowerCase().includes(term) ||
      product.barcode.toLowerCase().includes(term) ||
      getCategoryName(product.categoryId).toLowerCase().includes(term)
    );
  });
  const manualProducts = activeProducts
    .filter((product) => {
      const term = app.manualSearch.trim().toLowerCase();
      return !term || product.name.toLowerCase().includes(term) || product.barcode.includes(term);
    })
    .slice(0, 8);
  const cashExpected = openCash ? calculateCashExpected(state, openCash) : 0;

  return {
    state,
    openCash,
    visibleNav,
    activeProducts,
    activeSuppliers,
    lowStockProducts,
    today,
    filteredSales,
    productsSoldByDay,
    todaySales,
    todayRevenue,
    todayProfit,
    overdueAccounts,
    pendingAccountsTotal,
    cartItems,
    cartSubtotal,
    discountValue,
    cartTotal,
    hasReceivedValue,
    receivedValue,
    changeValue,
    filteredProducts,
    manualProducts,
    cashExpected,
  };
}

function buildProductsSoldByDay(sales) {
  const days = new Map();

  for (const sale of sales) {
    if (sale.status !== "Finalizada") {
      continue;
    }

    const dayKey = sale.createdAt.slice(0, 10);
    if (!days.has(dayKey)) {
      days.set(dayKey, new Map());
    }

    const products = days.get(dayKey);
    for (const item of sale.items) {
      const current = products.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        quantity: 0,
        total: 0,
      };

      current.quantity += item.quantity;
      current.total += item.subtotal;
      products.set(item.productId, current);
    }
  }

  return Array.from(days.entries())
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([date, products]) => ({
      date,
      products: Array.from(products.values()).sort((left, right) => right.quantity - left.quantity),
    }));
}

export function updateState(recipe, change = { entity: "app_state" }) {
  const current = app.state;
  const next = recipe(current);

  if (next === current) {
    return false;
  }

  const prepared = prepareStateForSave(next, current.meta.persistenceMode, change);
  app.state = prepared;
  void savePersistedState(prepared).catch(() => notify("error", "Falha ao salvar na base local."));
  requestRender();
  return true;
}

export function notify(type, message) {
  app.toast = { type, message };
  window.clearTimeout(toastTimer);
  requestRender();
  toastTimer = window.setTimeout(() => {
    app.toast = null;
    requestRender();
  }, 3200);
}

export function resetDemoData() {
  if (!confirm("Restaurar os dados iniciais do sistema?")) {
    return;
  }

  void resetPersistedState()
    .then((resetState) => {
      app.state = resetState;
      app.cart = [];
      app.productForm = blankProductForm(resetState);
      notify("success", "Dados restaurados.");
    })
    .catch(() => notify("error", "Nao foi possivel restaurar os dados."));
}


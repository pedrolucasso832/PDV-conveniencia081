import { navItems, pdvPaymentShortcuts } from "./constants.js";
import {
  app,
  blankProductForm,
  computeView,
  defaultLoginForm,
  initializeAppState,
  notify,
  requestRender,
  setRenderCallback,
} from "./state.js";
import { dateOnly, hashPassword } from "./utils.js";
import { openCashRegister, registerCashMovement, closeCashRegister } from "./actions/cash.js";
import { addAccount, cancelAccount, deleteAccount, handleAddSupplierForFinance, markAccountPaid } from "./actions/finance.js";
import { addBarcode, addProductToCart, changeCartQuantity, finalizeSale, openPaymentDialog, removeCartItem, selectPaymentMethod } from "./actions/pdv.js";
import { deleteProduct, editProduct, handleAddCategory, handleAddSupplier, saveProduct, toggleProduct } from "./actions/products.js";
import { cancelSale } from "./actions/sales.js";
import { registerStockMovement } from "./actions/stock.js";
import { resetDemoData } from "./state.js";
import { renderCash } from "./views/cash.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderFinance } from "./views/finance.js";
import { renderPdv } from "./views/pdv.js";
import { renderProducts } from "./views/products.js";
import { renderReports } from "./views/reports.js";
import { renderSales } from "./views/sales.js";
import { renderSettings } from "./views/settings.js";
import { renderStock } from "./views/stock.js";
import { attr, escapeHtml, icon, statusBadge } from "./views/shared.js";

const root = document.getElementById("root");

export function initApp() {
  setRenderCallback(render);
  document.addEventListener("submit", handleSubmit);
  document.addEventListener("click", handleClick);
  document.addEventListener("input", handleInput);
  document.addEventListener("change", handleChange);
  window.addEventListener("keydown", handlePdvShortcut);
  render();
  void initializeAppState();
}

async function handleLogin(username, password) {
  const user = app.state.users.find((candidate) => candidate.username === username.trim() && candidate.active);

  if (!user) {
    notify("error", "Usuario ou senha invalidos.");
    return;
  }

  const passwordHash = await hashPassword(user.username, password);

  if (passwordHash !== user.passwordHash) {
    notify("error", "Usuario ou senha invalidos.");
    return;
  }

  app.currentUser = user;
  const firstModule = navItems.find((item) => item.roles.includes(user.role) || user.role === "Administrador");
  app.activeModule = firstModule?.key ?? "pdv";
  notify("success", `Bem-vindo, ${user.name}.`);
}

function handleLogout() {
  app.currentUser = null;
  app.cart = [];
  app.activeModule = "dashboard";
  app.paymentDialogOpen = false;
  app.loginForm = defaultLoginForm();
  requestRender();
}

function handleSubmit(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) {
    return;
  }

  event.preventDefault();

  switch (form.dataset.form) {
    case "login": {
      const data = new FormData(form);
      app.loginForm = {
        username: String(data.get("username") ?? app.loginForm.username),
        password: String(data.get("password") ?? app.loginForm.password),
      };
      void handleLogin(app.loginForm.username, app.loginForm.password);
      break;
    }
    case "product":
      saveProduct(event);
      break;
    case "stock":
      registerStockMovement(event);
      break;
    case "barcode":
      addBarcode(event);
      break;
    case "cash-movement":
      registerCashMovement(event);
      break;
    case "account":
      addAccount(event);
      break;
  }
}

function handleClick(event) {
  const trigger = event.target.closest("[data-action]");
  if (!trigger) {
    return;
  }

  const action = trigger.dataset.action;
  const id = trigger.dataset.id ?? "";

  switch (action) {
    case "nav":
      app.activeModule = trigger.dataset.module ?? app.activeModule;
      app.paymentDialogOpen = false;
      requestRender();
      break;
    case "logout":
      handleLogout();
      break;
    case "add-category":
      handleAddCategory();
      break;
    case "add-supplier":
      handleAddSupplier();
      break;
    case "add-supplier-finance":
      handleAddSupplierForFinance();
      break;
    case "edit-product": {
      const product = app.state.products.find((item) => item.id === id);
      if (product) editProduct(product);
      break;
    }
    case "toggle-product": {
      const product = app.state.products.find((item) => item.id === id);
      if (product) toggleProduct(product);
      break;
    }
    case "delete-product": {
      const product = app.state.products.find((item) => item.id === id);
      if (product) deleteProduct(product);
      break;
    }
    case "reset-product-form":
      app.productForm = blankProductForm(app.state);
      requestRender();
      break;
    case "add-product-cart": {
      const product = app.state.products.find((item) => item.id === id);
      if (product) addProductToCart(product);
      break;
    }
    case "remove-cart-item":
      removeCartItem(id);
      break;
    case "open-payment":
      openPaymentDialog();
      break;
    case "close-payment":
      app.paymentDialogOpen = false;
      requestRender();
      break;
    case "select-payment":
      selectPaymentMethod(trigger.dataset.method ?? "Dinheiro");
      requestRender({ ref: app.paymentMethod === "Dinheiro" ? "receivedInput" : "" });
      break;
    case "payment-exact": {
      const view = computeView();
      app.received = view.cartTotal.toFixed(2).replace(".", ",");
      requestRender({ bind: "received" });
      break;
    }
    case "finalize-sale":
      finalizeSale();
      break;
    case "clear-cart":
      app.cart = [];
      requestRender();
      break;
    case "open-cash":
      openCashRegister();
      break;
    case "close-cash":
      closeCashRegister();
      break;
    case "mark-account-paid":
      markAccountPaid(id);
      break;
    case "cancel-account":
      cancelAccount(id);
      break;
    case "delete-account":
      deleteAccount(id);
      break;
    case "cancel-sale": {
      const sale = app.state.sales.find((item) => item.id === id);
      if (sale) cancelSale(sale);
      break;
    }
    case "reset-data":
      resetDemoData();
      break;
    case "clear-sales-filters":
      app.salesFilters = { date: "", startTime: "", endTime: "" };
      requestRender();
      break;
  }
}

function handleInput(event) {
  const field = event.target;
  if (!field?.dataset?.bind || field.type === "checkbox") {
    return;
  }

  applyBoundChange(field.dataset.bind, field.value);

  if (field.dataset.render === "input") {
    requestRender(focusHintFrom(field));
  }
}

function handleChange(event) {
  const field = event.target;

  if (field?.dataset?.cartQuantity) {
    changeCartQuantity(field.dataset.cartQuantity, Number(field.value));
    return;
  }

  if (!field?.dataset?.bind) {
    return;
  }

  const value = field.type === "checkbox" ? field.checked : field.value;
  applyBoundChange(field.dataset.bind, value);

  if (field.dataset.render === "change") {
    requestRender(focusHintFrom(field));
  }
}

function handlePdvShortcut(event) {
  if (!app.currentUser || app.activeModule !== "pdv") {
    return;
  }

  const view = computeView();
  const paymentShortcut = pdvPaymentShortcuts.find((shortcut) => shortcut.key === event.key);

  if (event.key === "F2") {
    event.preventDefault();
    focusByRef("barcode");
    return;
  }

  if (event.key === "F3") {
    event.preventDefault();
    focusByRef("manualSearch");
    return;
  }

  if (paymentShortcut) {
    event.preventDefault();
    openPaymentDialog(paymentShortcut.method);
    return;
  }

  if (event.key === "F8") {
    event.preventDefault();
    app.received = view.cartTotal.toFixed(2).replace(".", ",");
    openPaymentDialog("Dinheiro");
    return;
  }

  if (event.key === "F10") {
    event.preventDefault();
    openPaymentDialog();
    return;
  }

  if (app.paymentDialogOpen && event.key === "Enter") {
    event.preventDefault();
    finalizeSale();
    return;
  }

  if (app.paymentDialogOpen && event.key === "Escape") {
    event.preventDefault();
    app.paymentDialogOpen = false;
    requestRender();
  }
}

function applyBoundChange(path, value) {
  if (path === "accountForm.category") {
    app.accountForm = {
      ...app.accountForm,
      category: value,
      customCategory: "",
      fixedExpenseType: value === "Despesa fixa" ? app.accountForm.fixedExpenseType : "Energia",
      customFixedExpenseType: "",
      supplierId: value === "Fornecedor" ? app.state.suppliers.find((supplier) => supplier.active)?.id ?? "" : "",
    };
    return;
  }

  if (path === "accountForm.fixedExpenseType") {
    app.accountForm = {
      ...app.accountForm,
      fixedExpenseType: value,
      customFixedExpenseType: "",
    };
    return;
  }

  setPath(app, path, value);
}

function setPath(target, path, value) {
  const parts = path.split(".");
  let current = target;
  for (const part of parts.slice(0, -1)) {
    current = current[part];
  }
  current[parts.at(-1)] = value;
}

function focusHintFrom(field) {
  return {
    bind: field.dataset.bind ?? "",
    ref: field.dataset.ref ?? "",
    start: typeof field.selectionStart === "number" ? field.selectionStart : null,
    end: typeof field.selectionEnd === "number" ? field.selectionEnd : null,
  };
}

function focusByRef(ref) {
  root.querySelector(`[data-ref="${ref}"]`)?.focus();
}

export function render(focusHint = null) {
  if (!root) {
    return;
  }

  if (!app.storageReady) {
    root.innerHTML = renderLoadingScreen();
  } else if (!app.currentUser) {
    root.innerHTML = renderLoginScreen();
  } else {
    root.innerHTML = renderAppShell(computeView());
  }

  restoreFocus(focusHint);
}

function restoreFocus(focusHint) {
  window.requestAnimationFrame(() => {
    let target = null;

    if (focusHint?.bind) {
      target = root.querySelector(`[data-bind="${focusHint.bind}"]`);
    }

    if (!target && focusHint?.ref) {
      target = root.querySelector(`[data-ref="${focusHint.ref}"]`);
    }

    if (!target && app.currentUser && app.activeModule === "pdv") {
      target = app.paymentDialogOpen
        ? root.querySelector('[data-ref="receivedInput"]')
        : root.querySelector('[data-ref="barcode"]');
    }

    if (!target) {
      return;
    }

    target.focus();

    if (typeof focusHint?.start === "number" && typeof target.setSelectionRange === "function") {
      target.setSelectionRange(focusHint.start, focusHint.end ?? focusHint.start);
    }
  });
}

function renderLoadingScreen() {
  return `
    <main class="login-screen">
      <section class="login-panel loading-panel">
        <div class="login-brand">
          <div class="brand-mark large">081</div>
          <div>
            <p class="eyebrow">Sistema FDV</p>
            <h1>Abrindo base local</h1>
          </div>
        </div>
        <div class="loading-line"></div>
      </section>
    </main>
  `;
}

function renderLoginScreen() {
  return `
    <main class="login-screen">
      ${app.toast ? `<div class="toast login-toast ${attr(app.toast.type)}">${escapeHtml(app.toast.message)}</div>` : ""}
      <section class="login-panel">
        <div class="login-brand">
          <div class="brand-mark large">081</div>
          <div>
            <p class="eyebrow">Sistema FDV</p>
            <h1>Conveniencia 081</h1>
          </div>
        </div>
        <form class="login-form" data-form="login">
          <label>
            Usuario
            <input name="username" data-bind="loginForm.username" value="${attr(app.loginForm.username)}" autocomplete="username" />
          </label>
          <label>
            Senha
            <input name="password" data-bind="loginForm.password" type="password" value="${attr(app.loginForm.password)}" autocomplete="current-password" />
          </label>
          <button class="primary-button wide" type="submit">
            ${icon("shield", 18)}
            Entrar
          </button>
        </form>
        <div class="credential-grid">
          <span>admin / admin081</span>
          <span>caixa / caixa081</span>
          <span>estoque / estoque081</span>
          <span>financeiro / financeiro081</span>
        </div>
      </section>
    </main>
  `;
}

function renderAppShell(view) {
  const moduleTitle = navItems.find((item) => item.key === app.activeModule)?.label ?? "PDV";

  return `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">081</div>
          <div>
            <strong>PDV Conveniencia</strong>
            <span>PDV e gestao local</span>
          </div>
        </div>

        <nav class="nav-list">
          ${view.visibleNav
            .map(
              (item) => `
                <button class="${app.activeModule === item.key ? "nav-item active" : "nav-item"}" data-action="nav" data-module="${attr(item.key)}" type="button">
                  ${icon(item.icon, 18)}
                  <span>${escapeHtml(item.label)}</span>
                </button>
              `,
            )
            .join("")}
        </nav>

        <div class="operator-panel">
          <div class="operator-avatar">${icon("shield", 18)}</div>
          <div>
            <strong>${escapeHtml(app.currentUser.name)}</strong>
            <span>${escapeHtml(app.currentUser.role)}</span>
          </div>
        </div>

        <button class="ghost-button sidebar-exit" type="button" data-action="logout">
          ${icon("logout", 17)}
          Sair
        </button>
      </aside>

      <main class="workspace">
        <header class="topbar">
          <div>
            <p class="eyebrow">PDV Conveniencia 081</p>
            <h1>${escapeHtml(moduleTitle)}</h1>
          </div>
          <div class="topbar-status">
            ${statusBadge(view.openCash ? "Caixa aberto" : "Caixa fechado", view.openCash ? "success" : "danger")}
            <span>${dateOnly(view.today)}</span>
          </div>
        </header>

        ${app.toast ? `<div class="toast ${attr(app.toast.type)}">${escapeHtml(app.toast.message)}</div>` : ""}
        ${renderActiveModule(view)}
      </main>
    </div>
  `;
}

function renderActiveModule(view) {
  switch (app.activeModule) {
    case "dashboard":
      return renderDashboard(view);
    case "products":
      return renderProducts(view);
    case "stock":
      return renderStock(view);
    case "pdv":
      return renderPdv(view);
    case "cash":
      return renderCash(view);
    case "sales":
      return renderSales(view);
    case "finance":
      return renderFinance(view);
    case "reports":
      return renderReports(view);
    case "settings":
      return renderSettings(view);
    default:
      return renderDashboard(view);
  }
}


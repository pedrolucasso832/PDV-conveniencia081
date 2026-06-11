import { app, computeView, notify, requestRender, updateState } from "../state.js";
import { nowIso, numberFromInput, saleCode, uid } from "../utils.js";

export function addProductToCart(product) {
  if (product.status !== "Ativo") {
    notify("error", "Produto inativo.");
    return;
  }

  const currentQuantity = app.cart.find((item) => item.productId === product.id)?.quantity ?? 0;

  if (currentQuantity + 1 > product.stock) {
    notify("error", "Estoque insuficiente.");
    return;
  }

  const existing = app.cart.find((item) => item.productId === product.id);

  if (existing) {
    app.cart = app.cart.map((item) =>
      item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  } else {
    app.cart = [
      ...app.cart,
      {
        productId: product.id,
        productName: product.name,
        barcode: product.barcode,
        quantity: 1,
        unitPrice: product.salePrice,
        costPrice: product.costPrice,
        subtotal: product.salePrice,
        grossProfit: product.salePrice - product.costPrice,
      },
    ];
  }

  requestRender();
}

export function addBarcode(event) {
  event.preventDefault();
  const code = app.barcodeInput.trim();
  const product = app.state.products.find((item) => item.status === "Ativo" && item.barcode === code);

  if (!product) {
    notify("error", "Produto nao localizado.");
    return;
  }

  addProductToCart(product);
  app.barcodeInput = "";
  requestRender({ ref: "barcode" });
}

export function changeCartQuantity(productId, quantity) {
  const product = app.state.products.find((item) => item.id === productId);
  const nextQuantity = Math.max(1, quantity);

  if (!product) {
    return;
  }

  if (nextQuantity > product.stock) {
    notify("error", "Quantidade acima do estoque disponivel.");
    return;
  }

  app.cart = app.cart.map((item) => (item.productId === productId ? { ...item, quantity: nextQuantity } : item));
  requestRender();
}

export function removeCartItem(productId) {
  app.cart = app.cart.filter((item) => item.productId !== productId);
  requestRender();
}

export function selectPaymentMethod(method) {
  app.paymentMethod = method;
  if (method !== "Dinheiro") {
    app.received = "";
  }
}

export function openPaymentDialog(method) {
  const view = computeView();

  if (!view.openCash) {
    notify("error", "Abra o caixa antes de vender.");
    app.activeModule = "cash";
    requestRender();
    return;
  }

  if (!view.cartItems.length) {
    notify("error", "Adicione produtos ao carrinho.");
    return;
  }

  if (method) {
    selectPaymentMethod(method);
  }

  app.paymentDialogOpen = true;
  requestRender({ ref: app.paymentMethod === "Dinheiro" ? "receivedInput" : "" });
}

export function finalizeSale() {
  if (!app.currentUser) {
    return;
  }

  const view = computeView();
  const session = view.openCash;

  if (!session) {
    notify("error", "Abra o caixa antes de vender.");
    app.activeModule = "cash";
    requestRender();
    return;
  }

  if (!view.cartItems.length) {
    notify("error", "Adicione produtos ao carrinho.");
    return;
  }

  if (app.paymentMethod === "Dinheiro" && !view.hasReceivedValue) {
    notify("error", "Informe o valor recebido em dinheiro.");
    return;
  }

  if (app.paymentMethod === "Dinheiro" && view.receivedValue < view.cartTotal) {
    notify("error", "Valor recebido menor que o total.");
    return;
  }

  const invalidItem = view.cartItems.find((item) => {
    const product = app.state.products.find((candidate) => candidate.id === item.productId);
    return !product || product.stock < item.quantity || product.status !== "Ativo";
  });

  if (invalidItem) {
    notify("error", `Estoque indisponivel para ${invalidItem.productName}.`);
    return;
  }

  const saleItems = view.cartItems.map((item) => ({
    ...item,
    subtotal: item.quantity * item.unitPrice,
    grossProfit: item.quantity * (item.unitPrice - item.costPrice),
  }));
  const grossProfit = saleItems.reduce((total, item) => total + item.grossProfit, 0) - view.discountValue;
  const sale = {
    id: uid("sale"),
    code: saleCode(app.state.sales),
    createdAt: nowIso(),
    operatorId: app.currentUser.id,
    operatorName: app.currentUser.name,
    items: saleItems,
    subtotal: view.cartSubtotal,
    discount: view.discountValue,
    total: view.cartTotal,
    grossProfit,
    paymentMethod: app.paymentMethod,
    received: app.paymentMethod === "Dinheiro" ? view.receivedValue : view.cartTotal,
    change: view.changeValue,
    status: "Finalizada",
    cashSessionId: session.id,
  };

  updateState((current) => ({
    ...current,
    products: current.products.map((product) => {
      const item = saleItems.find((saleItem) => saleItem.productId === product.id);
      return item ? { ...product, stock: product.stock - item.quantity } : product;
    }),
    sales: [sale, ...current.sales],
    stockMovements: [
      ...saleItems.map((item) => {
        const product = current.products.find((candidate) => candidate.id === item.productId);
        return {
          id: uid("mov"),
          productId: item.productId,
          productName: item.productName,
          type: "Venda",
          quantity: item.quantity,
          previousStock: product.stock,
          currentStock: product.stock - item.quantity,
          createdAt: sale.createdAt,
          userId: app.currentUser.id,
          note: sale.code,
        };
      }),
      ...current.stockMovements,
    ],
    cashMovements:
      app.paymentMethod === "Dinheiro"
        ? [
            {
              id: uid("cash"),
              cashSessionId: session.id,
              type: "Venda dinheiro",
              amount: sale.total,
              createdAt: sale.createdAt,
              userId: app.currentUser.id,
              note: sale.code,
            },
            ...current.cashMovements,
          ]
        : current.cashMovements,
  }));

  app.cart = [];
  app.discount = "0";
  app.received = "";
  app.paymentMethod = "Dinheiro";
  app.paymentDialogOpen = false;
  notify("success", `${sale.code} finalizada.`);
}


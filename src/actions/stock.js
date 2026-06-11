import { app, notify, updateState } from "../state.js";
import { nowIso, numberFromInput, uid } from "../utils.js";

export function registerStockMovement(event) {
  event.preventDefault();

  if (!app.currentUser) {
    return;
  }

  const quantity = numberFromInput(app.stockForm.quantity);
  const product = app.state.products.find((item) => item.id === app.stockForm.productId);

  if (!product || quantity < 0) {
    notify("error", "Informe produto e quantidade.");
    return;
  }

  let currentStock = product.stock;

  if (app.stockForm.type === "Entrada" || app.stockForm.type === "Devolucao") {
    currentStock = product.stock + quantity;
  }

  if (app.stockForm.type === "Saida" || app.stockForm.type === "Perda") {
    if (quantity <= 0 || product.stock < quantity) {
      notify("error", "Estoque insuficiente para a movimentacao.");
      return;
    }
    currentStock = product.stock - quantity;
  }

  if (app.stockForm.type === "Ajuste") {
    currentStock = Math.max(0, quantity);
  }

  updateState((current) => ({
    ...current,
    products: current.products.map((item) => (item.id === product.id ? { ...item, stock: currentStock } : item)),
    stockMovements: [
      {
        id: uid("mov"),
        productId: product.id,
        productName: product.name,
        type: app.stockForm.type,
        quantity: app.stockForm.type === "Ajuste" ? Math.abs(currentStock - product.stock) : quantity,
        previousStock: product.stock,
        currentStock,
        createdAt: nowIso(),
        userId: app.currentUser.id,
        note: app.stockForm.note.trim(),
      },
      ...current.stockMovements,
    ],
  }));

  app.stockForm = { productId: "", type: "Entrada", quantity: "1", note: "" };
  notify("success", "Movimentacao registrada.");
}


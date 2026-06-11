import { app, notify, updateState } from "../state.js";
import { nowIso, uid } from "../utils.js";

export function cancelSale(sale) {
  if (!app.currentUser || sale.status === "Cancelada") {
    return;
  }

  updateState((current) => ({
    ...current,
    sales: current.sales.map((item) => (item.id === sale.id ? { ...item, status: "Cancelada" } : item)),
    products: current.products.map((product) => {
      const saleItem = sale.items.find((item) => item.productId === product.id);
      return saleItem ? { ...product, stock: product.stock + saleItem.quantity } : product;
    }),
    stockMovements: [
      ...sale.items.map((item) => {
        const product = current.products.find((candidate) => candidate.id === item.productId);
        return {
          id: uid("mov"),
          productId: item.productId,
          productName: item.productName,
          type: "Devolucao",
          quantity: item.quantity,
          previousStock: product.stock,
          currentStock: product.stock + item.quantity,
          createdAt: nowIso(),
          userId: app.currentUser.id,
          note: `Cancelamento ${sale.code}`,
        };
      }),
      ...current.stockMovements,
    ],
    cashMovements:
      sale.paymentMethod === "Dinheiro" &&
      current.cashSessions.some((session) => session.id === sale.cashSessionId && session.status === "Aberto")
        ? [
            {
              id: uid("cash"),
              cashSessionId: sale.cashSessionId,
              type: "Sangria",
              amount: sale.total,
              createdAt: nowIso(),
              userId: app.currentUser.id,
              note: `Cancelamento ${sale.code}`,
            },
            ...current.cashMovements,
          ]
        : current.cashMovements,
  }));
  notify("success", `${sale.code} cancelada.`);
}


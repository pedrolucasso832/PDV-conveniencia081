import { paymentMethods } from "../constants.js";
import { money } from "../utils.js";
import { emptyState, escapeHtml, panel, statCard } from "./shared.js";

export function renderReports(view) {
  const finishedSales = view.state.sales.filter((sale) => sale.status === "Finalizada");
  const revenue = finishedSales.reduce((total, sale) => total + sale.total, 0);
  const grossProfit = finishedSales.reduce((total, sale) => total + sale.grossProfit, 0);
  const paidExpenses = view.state.accountsPayable
    .filter((account) => account.status === "Paga")
    .reduce((total, account) => total + account.amount, 0);
  const netProfit = grossProfit - paidExpenses;
  const byPayment = paymentMethods.map((method) => ({
    method,
    total: finishedSales.filter((sale) => sale.paymentMethod === method).reduce((sum, sale) => sum + sale.total, 0),
  }));
  const topProducts = view.state.products
    .map((product) => {
      const sold = finishedSales.reduce((total, sale) => {
        const item = sale.items.find((saleItem) => saleItem.productId === product.id);
        return total + (item?.quantity ?? 0);
      }, 0);
      return { product, sold };
    })
    .filter((item) => item.sold > 0)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 8);
  const maxPayment = Math.max(...byPayment.map((item) => item.total), 1);

  const paymentRows = byPayment
    .map(
      (item) => `
        <div class="bar-row">
          <span>${escapeHtml(item.method)}</span>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${(item.total / maxPayment) * 100}%"></div>
          </div>
          <strong>${money(item.total)}</strong>
        </div>
      `,
    )
    .join("");

  const topProductRows = topProducts
    .map(
      ({ product, sold }) => `
        <tr>
          <td>${escapeHtml(product.name)}</td>
          <td>${sold}</td>
        </tr>
      `,
    )
    .join("");

  const lowStockRows = view.lowStockProducts
    .map(
      (product) => `
        <tr>
          <td>${escapeHtml(product.name)}</td>
          <td>${product.stock}</td>
          <td>${product.minStock}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      <div class="stats-grid">
        ${statCard("banknote", "Faturamento bruto", money(revenue), "green")}
        ${statCard("chart", "Lucro bruto", money(grossProfit), "blue")}
        ${statCard("dollar", "Despesas pagas", money(paidExpenses), "amber")}
        ${statCard("file", "Lucro liquido est.", money(netProfit), netProfit >= 0 ? "green" : "red")}
      </div>

      <div class="two-column">
        ${panel("Vendas por pagamento", `<div class="bar-list">${paymentRows}</div>`)}
        ${panel(
          "Produtos mais vendidos",
          `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Qtd.</th>
                </tr>
              </thead>
              <tbody>${topProductRows}</tbody>
            </table>
            ${!topProducts.length ? emptyState("Sem vendas finalizadas.") : ""}
          `,
        )}
      </div>

      ${panel(
        "Produtos com estoque baixo",
        `
          <table class="data-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Estoque</th>
                <th>Minimo</th>
              </tr>
            </thead>
            <tbody>${lowStockRows}</tbody>
          </table>
          ${!view.lowStockProducts.length ? emptyState("Nenhum produto em estoque baixo.") : ""}
        `,
      )}
    </section>
  `;
}


import { dateTime, money } from "../utils.js";
import { attr, emptyState, escapeHtml, icon, panel, statCard } from "./shared.js";

export function renderDashboard(view) {
  const salesRows = view.state.sales
    .slice(0, 6)
    .map(
      (sale) => `
        <tr>
          <td>${escapeHtml(sale.code)}</td>
          <td>${dateTime(sale.createdAt)}</td>
          <td>${escapeHtml(sale.paymentMethod)}</td>
          <td>${money(sale.total)}</td>
        </tr>
      `,
    )
    .join("");

  const lowStockAlerts = view.lowStockProducts
    .slice(0, 5)
    .map(
      (product) => `
        <button class="alert-row" type="button" data-action="edit-product" data-id="${attr(product.id)}">
          ${icon("alert", 16)}
          <span>${escapeHtml(product.name)}</span>
          <strong>${product.stock} un.</strong>
        </button>
      `,
    )
    .join("");

  const overdueAlerts = view.overdueAccounts
    .slice(0, 5)
    .map(
      (account) => `
        <button class="alert-row danger" type="button" data-action="nav" data-module="finance">
          ${icon("dollar", 16)}
          <span>${escapeHtml(account.description)}</span>
          <strong>${money(account.amount)}</strong>
        </button>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      <div class="stats-grid">
        ${statCard("banknote", "Vendas hoje", money(view.todayRevenue), "green")}
        ${statCard("receipt", "Qtd. vendas", String(view.todaySales.length), "blue")}
        ${statCard("chart", "Lucro bruto", money(view.todayProfit), "amber")}
        ${statCard("alert", "Estoque baixo", String(view.lowStockProducts.length), "red")}
      </div>

      <div class="two-column">
        ${panel(
          "Ultimas vendas",
          `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Codigo</th>
                  <th>Data</th>
                  <th>Pagamento</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>${salesRows}</tbody>
            </table>
            ${!view.state.sales.length ? emptyState("Nenhuma venda registrada.") : ""}
          `,
          { label: "Ver vendas", action: "nav", module: "sales" },
        )}

        ${panel(
          "Alertas",
          `
            <div class="alert-list">
              ${lowStockAlerts}
              ${overdueAlerts}
              ${!view.lowStockProducts.length && !view.overdueAccounts.length ? emptyState("Nenhum alerta pendente.") : ""}
            </div>
          `,
        )}
      </div>
    </section>
  `;
}


import { app } from "../state.js";
import { dateOnly, dateTime, money } from "../utils.js";
import { attr, emptyState, escapeHtml, icon, panel, statusBadge } from "./shared.js";

export function renderSales(view) {
  const saleRows = view.filteredSales
    .map(
      (sale) => {
        const products = sale.items
          .map((item) => `${item.quantity}x ${item.productName}`)
          .join(", ");

        return `
        <tr>
          <td>${escapeHtml(sale.code)}</td>
          <td>${dateTime(sale.createdAt)}</td>
          <td>${escapeHtml(sale.operatorName)}</td>
          <td>${escapeHtml(sale.paymentMethod)}</td>
          <td>
            <strong>${sale.items.reduce((total, item) => total + item.quantity, 0)} itens</strong>
            <small>${escapeHtml(products)}</small>
          </td>
          <td>${money(sale.total)}</td>
          <td>${statusBadge(sale.status, sale.status === "Finalizada" ? "success" : "danger")}</td>
          <td>
            <button class="icon-button" type="button" data-action="cancel-sale" data-id="${attr(sale.id)}" title="Cancelar venda" ${sale.status === "Cancelada" ? "disabled" : ""}>
              ${icon("reset", 16)}
            </button>
          </td>
        </tr>
      `;
      },
    )
    .join("");
  const soldByDay = view.productsSoldByDay
    .map(
      (day) => `
        <section class="sold-day">
          <header>
            <strong>${dateOnly(day.date)}</strong>
            <span>${day.products.reduce((total, item) => total + item.quantity, 0)} itens vendidos</span>
          </header>
          <div class="sold-products">
            ${day.products
              .map(
                (item) => `
                  <div class="sold-product">
                    <span>${escapeHtml(item.productName)}</span>
                    <strong>${item.quantity} un. - ${money(item.total)}</strong>
                  </div>
                `,
              )
              .join("")}
          </div>
        </section>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      ${panel(
        "Filtrar vendas",
        `
          <div class="filter-grid">
            <label>
              Data
              <input type="date" data-bind="salesFilters.date" data-render="change" value="${attr(app.salesFilters.date)}" />
            </label>
            <label>
              Horario inicial
              <input type="time" data-bind="salesFilters.startTime" data-render="change" value="${attr(app.salesFilters.startTime)}" />
            </label>
            <label>
              Horario final
              <input type="time" data-bind="salesFilters.endTime" data-render="change" value="${attr(app.salesFilters.endTime)}" />
            </label>
            <button class="ghost-button filter-action" type="button" data-action="clear-sales-filters">
              ${icon("reset", 17)}
              Limpar filtros
            </button>
          </div>
          <div class="filter-summary">
            <span>${view.filteredSales.length} venda${view.filteredSales.length === 1 ? "" : "s"} encontrada${view.filteredSales.length === 1 ? "" : "s"}</span>
          </div>
        `,
      )}

      ${panel(
        "Produtos vendidos por dia",
        `
          <div class="sold-day-list">
            ${soldByDay}
            ${!view.productsSoldByDay.length ? emptyState("Nenhum produto vendido no filtro selecionado.") : ""}
          </div>
        `,
      )}

      ${panel(
        "Vendas realizadas",
        `
          <div class="table-scroll sales-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Codigo</th>
                  <th>Data</th>
                  <th>Operador</th>
                  <th>Pagamento</th>
                  <th>Produtos</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>${saleRows}</tbody>
            </table>
          </div>
          ${!view.filteredSales.length ? emptyState("Nenhuma venda encontrada.") : ""}
        `,
      )}
    </section>
  `;
}


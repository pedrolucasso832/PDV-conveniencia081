import { stockTypes } from "../constants.js";
import { app } from "../state.js";
import { dateTime } from "../utils.js";
import { attr, emptyState, escapeHtml, icon, option, panel, statCard } from "./shared.js";

export function renderStock(view) {
  const movementRows = view.state.stockMovements
    .map(
      (movement) => `
        <tr>
          <td>${dateTime(movement.createdAt)}</td>
          <td>${escapeHtml(movement.productName)}</td>
          <td>${escapeHtml(movement.type)}</td>
          <td>${movement.previousStock}</td>
          <td>${movement.currentStock}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      <div class="stats-grid">
        ${statCard("package", "Produtos ativos", String(view.activeProducts.length), "blue")}
        ${statCard("warehouse", "Itens em estoque", String(view.activeProducts.reduce((total, product) => total + product.stock, 0)), "green")}
        ${statCard("alert", "Estoque baixo", String(view.lowStockProducts.length), "red")}
        ${statCard("file", "Movimentacoes", String(view.state.stockMovements.length), "amber")}
      </div>

      <div class="two-column">
        ${panel(
          "Movimentar estoque",
          `
            <form class="form-grid" data-form="stock">
              <label class="span-2">
                Produto
                <select data-bind="stockForm.productId">
                  ${option("", "Selecione", app.stockForm.productId)}
                  ${view.state.products
                    .map((product) => option(product.id, `${product.name} - ${product.stock} un.`, app.stockForm.productId))
                    .join("")}
                </select>
              </label>
              <label>
                Tipo
                <select data-bind="stockForm.type">
                  ${stockTypes.map((type) => option(type, type, app.stockForm.type)).join("")}
                </select>
              </label>
              <label>
                Quantidade
                <input data-bind="stockForm.quantity" value="${attr(app.stockForm.quantity)}" inputmode="numeric" />
              </label>
              <label class="span-2">
                Observacao
                <input data-bind="stockForm.note" value="${attr(app.stockForm.note)}" />
              </label>
              <button class="primary-button span-2" type="submit">
                ${icon("save", 17)}
                Registrar
              </button>
            </form>
          `,
        )}

        ${panel(
          "Historico recente",
          `
            <div class="table-scroll history-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Produto</th>
                    <th>Tipo</th>
                    <th>Anterior</th>
                    <th>Atual</th>
                  </tr>
                </thead>
                <tbody>${movementRows}</tbody>
              </table>
            </div>
            ${!view.state.stockMovements.length ? emptyState("Nenhuma movimentacao registrada.") : ""}
          `,
        )}
      </div>
    </section>
  `;
}


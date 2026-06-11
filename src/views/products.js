import { app, getCategoryName, getSupplierName } from "../state.js";
import { money } from "../utils.js";
import { attr, emptyState, escapeHtml, icon, option, panel, statusBadge } from "./shared.js";

export function renderProducts(view) {
  const productRows = view.filteredProducts
    .map(
      (product) => `
        <tr>
          <td>
            <strong>${escapeHtml(product.name)}</strong>
            <small>${escapeHtml(getSupplierName(product.supplierId))}</small>
          </td>
          <td>${escapeHtml(product.barcode)}</td>
          <td>${escapeHtml(getCategoryName(product.categoryId))}</td>
          <td><span class="${product.stock <= product.minStock ? "stock-low" : ""}">${product.stock}</span></td>
          <td>${money(product.salePrice)}</td>
          <td>${statusBadge(product.status, product.status === "Ativo" ? "success" : "neutral")}</td>
          <td>
            <div class="table-actions">
              <button class="icon-button" type="button" data-action="edit-product" data-id="${attr(product.id)}" title="Editar">
                ${icon("edit", 16)}
              </button>
              <button class="icon-button" type="button" data-action="toggle-product" data-id="${attr(product.id)}" title="${product.status === "Ativo" ? "Desativar" : "Reativar"}">
                ${icon("archive", 16)}
              </button>
              <button class="icon-button danger" type="button" data-action="delete-product" data-id="${attr(product.id)}" title="Excluir produto">
                ${icon("trash", 16)}
              </button>
            </div>
          </td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      <div class="split-layout product-layout">
        ${panel(
          app.productForm.id ? "Editar produto" : "Novo produto",
          `
            <form class="form-grid" data-form="product">
              <label>
                Produto
                <input data-bind="productForm.name" value="${attr(app.productForm.name)}" />
              </label>
              <label>
                Codigo de barras
                <input data-bind="productForm.barcode" value="${attr(app.productForm.barcode)}" />
              </label>
              <label>
                Categoria
                <select data-bind="productForm.categoryId">
                  ${view.state.categories
                    .filter((category) => category.active)
                    .map((category) => option(category.id, category.name, app.productForm.categoryId))
                    .join("")}
                </select>
              </label>
              <label>
                Fornecedor
                <select data-bind="productForm.supplierId">
                  ${view.state.suppliers
                    .filter((supplier) => supplier.active)
                    .map((supplier) => option(supplier.id, supplier.name, app.productForm.supplierId))
                    .join("")}
                </select>
              </label>
              <label>
                Preco custo
                <input data-bind="productForm.costPrice" value="${attr(app.productForm.costPrice)}" inputmode="decimal" />
              </label>
              <label>
                Preco venda
                <input data-bind="productForm.salePrice" value="${attr(app.productForm.salePrice)}" inputmode="decimal" />
              </label>
              <label>
                Estoque
                <input data-bind="productForm.stock" value="${attr(app.productForm.stock)}" inputmode="numeric" />
              </label>
              <label>
                Estoque minimo
                <input data-bind="productForm.minStock" value="${attr(app.productForm.minStock)}" inputmode="numeric" />
              </label>
              <label class="span-2">
                Validade
                <input data-bind="productForm.expiryDate" type="date" value="${attr(app.productForm.expiryDate)}" />
              </label>
              <div class="button-row span-2">
                <button class="primary-button" type="submit">
                  ${icon("save", 17)}
                  Salvar
                </button>
                ${
                  app.productForm.id
                    ? `
                      <button class="ghost-button" type="button" data-action="reset-product-form">
                        ${icon("x", 17)}
                        Cancelar
                      </button>
                    `
                    : ""
                }
              </div>
            </form>

            <div class="quick-create">
              <div class="inline-form">
                <input placeholder="Nova categoria" data-bind="categoryName" value="${attr(app.categoryName)}" />
                <button class="icon-button" type="button" data-action="add-category" title="Adicionar categoria">
                  ${icon("plus", 17)}
                </button>
              </div>
              <div class="inline-form">
                <input placeholder="Novo fornecedor" data-bind="supplierName" value="${attr(app.supplierName)}" />
                <button class="icon-button" type="button" data-action="add-supplier" title="Adicionar fornecedor">
                  ${icon("plus", 17)}
                </button>
              </div>
            </div>
          `,
        )}

        ${panel(
          "Produtos cadastrados",
          `
            <div class="search-bar">
              ${icon("search", 17)}
              <input placeholder="Buscar por nome, codigo ou categoria" data-bind="productSearch" data-render="input" value="${attr(app.productSearch)}" />
            </div>
            <div class="table-scroll products-scroll">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Codigo</th>
                    <th>Categoria</th>
                    <th>Estoque</th>
                    <th>Venda</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>${productRows}</tbody>
              </table>
            </div>
            ${!view.filteredProducts.length ? emptyState("Nenhum produto encontrado.") : ""}
          `,
        )}
      </div>
    </section>
  `;
}


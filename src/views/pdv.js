import { paymentMethods, pdvPaymentShortcuts } from "../constants.js";
import { app } from "../state.js";
import { money } from "../utils.js";
import { attr, emptyState, escapeHtml, icon, panel } from "./shared.js";

export function renderPdv(view) {
  const productPickRows = view.manualProducts
    .map(
      (product) => `
        <button class="pick-item" type="button" data-action="add-product-cart" data-id="${attr(product.id)}">
          <span>
            <strong>${escapeHtml(product.name)}</strong>
            <small>${escapeHtml(product.barcode)}</small>
          </span>
          <span>
            <strong>${money(product.salePrice)}</strong>
            <small>${product.stock} un.</small>
          </span>
        </button>
      `,
    )
    .join("");

  const cartRows = view.cartItems
    .map(
      (item) => `
        <tr>
          <td>
            <strong>${escapeHtml(item.productName)}</strong>
            <small>${escapeHtml(item.barcode)}</small>
          </td>
          <td>
            <input class="qty-input" data-cart-quantity="${attr(item.productId)}" inputmode="numeric" value="${item.quantity}" />
          </td>
          <td>${money(item.unitPrice)}</td>
          <td>${money(item.subtotal)}</td>
          <td>
            <button class="icon-button danger" type="button" data-action="remove-cart-item" data-id="${attr(item.productId)}">
              ${icon("trash", 16)}
            </button>
          </td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="pdv-grid">
      <div class="pdv-left">
        ${panel(
          "Venda no caixa",
          `
            <form class="barcode-form" data-form="barcode">
              ${icon("barcode", 22)}
              <input data-ref="barcode" data-bind="barcodeInput" placeholder="Codigo de barras" value="${attr(app.barcodeInput)}" />
              <button class="primary-button" type="submit">
                ${icon("plus", 17)}
                Adicionar
              </button>
            </form>

            <div class="search-bar manual-search">
              ${icon("search", 17)}
              <input data-ref="manualSearch" data-bind="manualSearch" data-render="input" placeholder="Buscar produto" value="${attr(app.manualSearch)}" />
            </div>

            <div class="product-picks">${productPickRows}</div>
          `,
        )}

        ${panel(
          "Carrinho",
          `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Qtd.</th>
                  <th>Unit.</th>
                  <th>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>${cartRows}</tbody>
            </table>
            ${!view.cartItems.length ? emptyState("Carrinho vazio.") : ""}
          `,
        )}
      </div>

      <aside class="checkout-panel">
        <div class="checkout-total">
          <span>Total</span>
          <strong>${money(view.cartTotal)}</strong>
        </div>
        <div class="checkout-lines">
          <span>Subtotal</span>
          <strong>${money(view.cartSubtotal)}</strong>
          <span>Desconto</span>
          <input data-bind="discount" data-render="input" value="${attr(app.discount)}" inputmode="decimal" />
        </div>
        <div class="shortcut-grid">
          <span><kbd>F2</kbd> Codigo</span>
          <span><kbd>F3</kbd> Busca</span>
          <span><kbd>F4</kbd> Dinheiro</span>
          <span><kbd>F5</kbd> Pix</span>
          <span><kbd>F6</kbd> Credito</span>
          <span><kbd>F7</kbd> Debito</span>
          <span><kbd>F8</kbd> Exato</span>
          <span><kbd>F10</kbd> Finalizar</span>
        </div>
        <button class="checkout-button" type="button" data-action="open-payment">
          ${icon("check", 20)}
          Finalizar venda (F10)
        </button>
        <button class="ghost-button wide" type="button" data-action="clear-cart">
          ${icon("x", 17)}
          Cancelar venda
        </button>
      </aside>

      ${app.paymentDialogOpen ? renderPaymentModal(view) : ""}
    </section>
  `;
}

export function renderPaymentModal(view) {
  const methodButtons = paymentMethods
    .map((method) => {
      const shortcut = pdvPaymentShortcuts.find((item) => item.method === method);
      return `
        <button class="${app.paymentMethod === method ? "payment-method active" : "payment-method"}" type="button" data-action="select-payment" data-method="${attr(method)}">
          <span>${escapeHtml(method)}</span>
          ${shortcut ? `<kbd>${shortcut.key}</kbd>` : ""}
        </button>
      `;
    })
    .join("");

  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="payment-title">
      <section class="payment-modal">
        <div class="payment-modal-header">
          <div>
            <p class="eyebrow">Finalizacao da venda</p>
            <h2 id="payment-title">Escolha o pagamento</h2>
          </div>
          <button class="icon-button" type="button" data-action="close-payment" title="Fechar">
            ${icon("x", 17)}
          </button>
        </div>

        <div class="payment-total">
          <span>Total a cobrar</span>
          <strong>${money(view.cartTotal)}</strong>
        </div>

        <div class="payment-methods">${methodButtons}</div>

        ${
          app.paymentMethod === "Dinheiro"
            ? `
              <div class="payment-cash-grid">
                <label>
                  Valor recebido
                  <input data-ref="receivedInput" data-bind="received" data-render="input" value="${attr(app.received)}" inputmode="decimal" placeholder="0,00" />
                </label>
                <button class="ghost-button payment-exact" type="button" data-action="payment-exact">
                  <kbd>F8</kbd>
                  Valor exato
                </button>
                <div class="payment-change">
                  <span>Troco</span>
                  <strong>${view.hasReceivedValue ? money(view.changeValue) : "-"}</strong>
                </div>
              </div>
            `
            : `
              <div class="payment-note">
                <span>Cobrar no ${escapeHtml(app.paymentMethod.toLowerCase())}</span>
                <strong>${money(view.cartTotal)}</strong>
              </div>
            `
        }

        <div class="payment-shortcuts">
          <span><kbd>Enter</kbd> Confirmar</span>
          <span><kbd>Esc</kbd> Voltar</span>
          <span><kbd>F4</kbd> Dinheiro</span>
          <span><kbd>F5</kbd> Pix</span>
          <span><kbd>F6</kbd> Credito</span>
          <span><kbd>F7</kbd> Debito</span>
        </div>

        <div class="payment-actions">
          <button class="ghost-button" type="button" data-action="close-payment">
            ${icon("x", 17)}
            Voltar
          </button>
          <button class="checkout-button" type="button" data-action="finalize-sale">
            ${icon("check", 20)}
            Confirmar venda
          </button>
        </div>
      </section>
    </div>
  `;
}


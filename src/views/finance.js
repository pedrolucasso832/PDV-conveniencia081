import { expenseCategories, fixedExpenseTypes } from "../constants.js";
import { app } from "../state.js";
import { dateOnly, money, payableStatus } from "../utils.js";
import { attr, escapeHtml, icon, option, panel, statCard, statusBadge } from "./shared.js";

export function renderFinance(view) {
  const accountRows = view.state.accountsPayable
    .map((account) => {
      const status = payableStatus(account);
      const detail = [
        account.category,
        account.expenseType,
        account.supplierName,
        account.installmentsTotal && account.installmentsTotal > 1
          ? `Parcela ${account.installmentNumber}/${account.installmentsTotal}`
          : "",
      ]
        .filter(Boolean)
        .join(" - ");

      return `
        <tr>
          <td>
            <strong>${escapeHtml(account.description)}</strong>
            <small>${escapeHtml(detail)}</small>
          </td>
          <td>${dateOnly(account.dueDate)}</td>
          <td>${money(account.amount)}</td>
          <td>${statusBadge(status, status === "Paga" ? "success" : status === "Atrasada" ? "danger" : "warning")}</td>
          <td>
            <div class="table-actions">
              <button class="icon-button" type="button" data-action="mark-account-paid" data-id="${attr(account.id)}" title="Marcar paga" ${account.status === "Paga" || account.status === "Cancelada" ? "disabled" : ""}>
                ${icon("check", 16)}
              </button>
              <button class="icon-button danger" type="button" data-action="cancel-account" data-id="${attr(account.id)}" title="Cancelar" ${account.status === "Paga" || account.status === "Cancelada" ? "disabled" : ""}>
                ${icon("x", 16)}
              </button>
              <button class="icon-button danger" type="button" data-action="delete-account" data-id="${attr(account.id)}" title="Excluir conta">
                ${icon("trash", 16)}
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  return `
    <section class="module-stack">
      <div class="stats-grid">
        ${statCard("dollar", "Contas em aberto", money(view.pendingAccountsTotal), "amber")}
        ${statCard("alert", "Vencidas", String(view.overdueAccounts.length), "red")}
        ${statCard("check", "Pagas", String(view.state.accountsPayable.filter((account) => account.status === "Paga").length), "green")}
        ${statCard("file", "Total contas", String(view.state.accountsPayable.length), "blue")}
      </div>

      <div class="two-column finance-layout">
        ${panel("Nova conta", renderAccountForm(view))}
        ${panel(
          "Contas",
          `
            <table class="data-table">
              <thead>
                <tr>
                  <th>Descricao</th>
                  <th>Vencimento</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>${accountRows}</tbody>
            </table>
          `,
        )}
      </div>
    </section>
  `;
}

export function renderAccountForm(view) {
  return `
    <form class="form-grid" data-form="account">
      <label class="span-2">
        Descricao
        <input data-bind="accountForm.description" value="${attr(app.accountForm.description)}" />
      </label>
      <label>
        Categoria
        <select data-bind="accountForm.category" data-render="change">
          ${expenseCategories.map((category) => option(category, category, app.accountForm.category)).join("")}
        </select>
      </label>
      ${
        app.accountForm.category === "Outra categoria"
          ? `
            <label>
              Nova categoria
              <input data-bind="accountForm.customCategory" value="${attr(app.accountForm.customCategory)}" placeholder="Ex.: Marketing" />
            </label>
          `
          : ""
      }
      ${
        app.accountForm.category === "Fornecedor"
          ? `
            <div class="form-subsection">
              <label>
                Fornecedor
                <select data-bind="accountForm.supplierId">
                  ${option("", "Selecione", app.accountForm.supplierId)}
                  ${view.activeSuppliers
                    .map((supplier) => option(supplier.id, supplier.name, app.accountForm.supplierId))
                    .join("")}
                </select>
              </label>
              <div class="inline-form">
                <input placeholder="Novo fornecedor" data-bind="supplierName" value="${attr(app.supplierName)}" />
                <button class="icon-button" type="button" data-action="add-supplier-finance" title="Adicionar fornecedor">
                  ${icon("plus", 17)}
                </button>
              </div>
            </div>
          `
          : ""
      }
      ${
        app.accountForm.category === "Despesa fixa"
          ? `
            <label>
              Tipo da despesa
              <select data-bind="accountForm.fixedExpenseType" data-render="change">
                ${fixedExpenseTypes.map((type) => option(type, type, app.accountForm.fixedExpenseType)).join("")}
              </select>
            </label>
          `
          : ""
      }
      ${
        app.accountForm.category === "Despesa fixa" && app.accountForm.fixedExpenseType === "Outro tipo"
          ? `
            <label>
              Novo tipo
              <input data-bind="accountForm.customFixedExpenseType" value="${attr(app.accountForm.customFixedExpenseType)}" placeholder="Ex.: Seguro" />
            </label>
          `
          : ""
      }
      <label>
        Valor
        <input data-bind="accountForm.amount" value="${attr(app.accountForm.amount)}" inputmode="decimal" placeholder="Valor total" />
      </label>
      <label>
        Parcelas
        <input data-bind="accountForm.installments" value="${attr(app.accountForm.installments)}" inputmode="numeric" min="1" />
      </label>
      <label>
        Primeiro vencimento
        <input data-bind="accountForm.dueDate" type="date" value="${attr(app.accountForm.dueDate)}" />
      </label>
      <label class="checkbox-label">
        <input data-bind="accountForm.paidNow" data-render="change" type="checkbox" ${app.accountForm.paidNow ? "checked" : ""} />
        <span>Lancar direto como paga</span>
      </label>
      ${
        app.accountForm.paidNow
          ? `
            <label>
              Forma de pagamento
              <select data-bind="accountForm.paymentMethod">
                ${["Pix", "Dinheiro", "Cartao", "Boleto", "Transferencia", "Outros"]
                  .map((method) => option(method, method, app.accountForm.paymentMethod))
                  .join("")}
              </select>
            </label>
          `
          : ""
      }
      <label>
        Observacao
        <input data-bind="accountForm.note" value="${attr(app.accountForm.note)}" />
      </label>
      <button class="primary-button span-2" type="submit">
        ${icon("save", 17)}
        ${app.accountForm.paidNow ? "Salvar como paga" : "Salvar conta"}
      </button>
    </form>
  `;
}


import { app } from "../state.js";
import { calculateCashExpected, dateTime, money } from "../utils.js";
import { attr, emptyState, icon, option, panel, statCard, statusBadge } from "./shared.js";

export function renderCash(view) {
  const cashRows = view.state.cashSessions
    .map(
      (session) => `
        <tr>
          <td>${dateTime(session.openedAt)}</td>
          <td>${session.closedAt ? dateTime(session.closedAt) : "-"}</td>
          <td>${money(session.initialAmount)}</td>
          <td>${money(session.status === "Aberto" ? calculateCashExpected(view.state, session) : session.expectedAmount)}</td>
          <td>${session.closedAt ? money(session.countedAmount) : "-"}</td>
          <td class="${session.difference < 0 ? "negative" : "positive"}">${session.closedAt ? money(session.difference) : "-"}</td>
          <td>${statusBadge(session.status, session.status === "Aberto" ? "success" : "neutral")}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      <div class="stats-grid">
        ${statCard("door", "Status", view.openCash ? "Aberto" : "Fechado", view.openCash ? "green" : "red")}
        ${statCard("banknote", "Valor esperado", money(view.cashExpected), "blue")}
        ${statCard("handCoins", "Movimentos", String(view.openCash ? view.state.cashMovements.filter((movement) => movement.cashSessionId === view.openCash.id).length : 0), "amber")}
        ${statCard("receipt", "Sessoes", String(view.state.cashSessions.length), "green")}
      </div>

      <div class="three-column">
        ${panel(
          "Abertura",
          `
            <label class="single-label">
              Valor inicial
              <input data-bind="cashOpenAmount" value="${attr(app.cashOpenAmount)}" inputmode="decimal" />
            </label>
            <button class="primary-button wide" type="button" data-action="open-cash" ${view.openCash ? "disabled" : ""}>
              ${icon("door", 17)}
              Abrir caixa
            </button>
          `,
        )}

        ${panel(
          "Sangria e suprimento",
          `
            <form class="form-grid single" data-form="cash-movement">
              <label>
                Tipo
                <select data-bind="cashMovement.type">
                  ${option("Sangria", "Sangria", app.cashMovement.type)}
                  ${option("Suprimento", "Suprimento", app.cashMovement.type)}
                </select>
              </label>
              <label>
                Valor
                <input data-bind="cashMovement.amount" value="${attr(app.cashMovement.amount)}" inputmode="decimal" />
              </label>
              <label>
                Observacao
                <input data-bind="cashMovement.note" value="${attr(app.cashMovement.note)}" />
              </label>
              <button class="primary-button" type="submit" ${!view.openCash ? "disabled" : ""}>
                ${icon("save", 17)}
                Registrar
              </button>
            </form>
          `,
        )}

        ${panel(
          "Fechamento",
          `
            <label class="single-label">
              Valor contado
              <input data-bind="cashCloseAmount" value="${attr(app.cashCloseAmount)}" inputmode="decimal" />
            </label>
            <div class="summary-box">
              <span>Esperado</span>
              <strong>${money(view.cashExpected)}</strong>
            </div>
            <button class="primary-button wide" type="button" data-action="close-cash" ${!view.openCash ? "disabled" : ""}>
              ${icon("check", 17)}
              Fechar caixa
            </button>
          `,
        )}
      </div>

      ${panel(
        "Historico de caixas",
        `
          <div class="table-scroll history-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Abertura</th>
                  <th>Fechamento</th>
                  <th>Inicial</th>
                  <th>Esperado</th>
                  <th>Contado</th>
                  <th>Diferenca</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>${cashRows}</tbody>
            </table>
          </div>
          ${!view.state.cashSessions.length ? emptyState("Nenhum caixa registrado.") : ""}
        `,
      )}
    </section>
  `;
}


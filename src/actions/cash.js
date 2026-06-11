import { app, notify, updateState } from "../state.js";
import { calculateCashExpected, nowIso, numberFromInput, openCashSession, uid } from "../utils.js";

export function openCashRegister() {
  if (!app.currentUser) {
    return;
  }

  if (openCashSession(app.state)) {
    notify("error", "Ja existe caixa aberto.");
    return;
  }

  const initialAmount = numberFromInput(app.cashOpenAmount);

  updateState((current) => ({
    ...current,
    cashSessions: [
      {
        id: uid("cashsession"),
        openedAt: nowIso(),
        closedAt: "",
        openedBy: app.currentUser.id,
        closedBy: "",
        initialAmount,
        countedAmount: 0,
        expectedAmount: initialAmount,
        difference: 0,
        status: "Aberto",
      },
      ...current.cashSessions,
    ],
  }));
  notify("success", "Caixa aberto.");
}

export function registerCashMovement(event) {
  event.preventDefault();
  const openCash = openCashSession(app.state);

  if (!app.currentUser || !openCash) {
    notify("error", "Nenhum caixa aberto.");
    return;
  }

  const amount = numberFromInput(app.cashMovement.amount);

  if (amount <= 0) {
    notify("error", "Informe o valor.");
    return;
  }

  updateState((current) => ({
    ...current,
    cashMovements: [
      {
        id: uid("cash"),
        cashSessionId: openCash.id,
        type: app.cashMovement.type,
        amount,
        createdAt: nowIso(),
        userId: app.currentUser.id,
        note: app.cashMovement.note.trim(),
      },
      ...current.cashMovements,
    ],
  }));
  app.cashMovement = { type: "Sangria", amount: "", note: "" };
  notify("success", "Movimento de caixa registrado.");
}

export function closeCashRegister() {
  const openCash = openCashSession(app.state);

  if (!app.currentUser || !openCash) {
    notify("error", "Nenhum caixa aberto.");
    return;
  }

  const counted = numberFromInput(app.cashCloseAmount);
  const expected = calculateCashExpected(app.state, openCash);

  updateState((current) => ({
    ...current,
    cashSessions: current.cashSessions.map((session) =>
      session.id === openCash.id
        ? {
            ...session,
            closedAt: nowIso(),
            closedBy: app.currentUser.id,
            countedAmount: counted,
            expectedAmount: expected,
            difference: counted - expected,
            status: "Fechado",
          }
        : session,
    ),
  }));
  app.cashCloseAmount = "";
  notify("success", "Caixa fechado.");
}


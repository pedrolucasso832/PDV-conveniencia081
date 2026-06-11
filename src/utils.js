export function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function money(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(value) ? value : 0);
}

export function numberFromInput(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const normalized = String(value).replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function dateTime(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export function dateOnly(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
  }).format(new Date(`${value}T00:00:00`));
}

export function addMonthsIso(value, months) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1 + months, day);
  return date.toISOString().slice(0, 10);
}

export async function hashPassword(username, password) {
  const payload = `fdv081:${username}:${password}`;
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function openCashSession(state) {
  return state.cashSessions.find((session) => session.status === "Aberto");
}

export function calculateCashExpected(state, session) {
  const movementsTotal = state.cashMovements
    .filter((movement) => movement.cashSessionId === session.id)
    .reduce((total, movement) => {
      if (movement.type === "Sangria") {
        return total - movement.amount;
      }

      return total + movement.amount;
    }, 0);

  return session.initialAmount + movementsTotal;
}

export function saleCode(sales) {
  return `VD-${String(sales.length + 1).padStart(5, "0")}`;
}

export function payableStatus(account) {
  if (account.status === "Paga" || account.status === "Cancelada") {
    return account.status;
  }

  return account.dueDate < todayIso() ? "Atrasada" : "Pendente";
}

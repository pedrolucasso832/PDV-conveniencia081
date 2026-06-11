import { initialState, STORAGE_KEY } from "./data.js";
import { nowIso, uid } from "./utils.js";

function mergeState(parsed, meta = {}) {
  return {
    meta: {
      ...initialState.meta,
      ...(parsed.meta ?? {}),
      ...meta,
    },
    syncQueue: parsed.syncQueue ?? [],
    users: parsed.users ?? initialState.users,
    categories: parsed.categories ?? initialState.categories,
    suppliers: parsed.suppliers ?? initialState.suppliers,
    products: parsed.products ?? initialState.products,
    stockMovements: parsed.stockMovements ?? [],
    sales: parsed.sales ?? [],
    cashSessions: parsed.cashSessions ?? [],
    cashMovements: parsed.cashMovements ?? [],
    accountsPayable: parsed.accountsPayable ?? initialState.accountsPayable,
  };
}

export function createSyncEntry(change, state) {
  return {
    id: uid("sync"),
    entity: change.entity,
    entityId: change.entityId ?? "app_state",
    operation: change.operation ?? "snapshot",
    payload: JSON.stringify({
      entity: change.entity,
      entityId: change.entityId ?? "app_state",
      savedAt: state.meta.lastSavedAt,
    }),
    createdAt: nowIso(),
    status: "pending",
  };
}

export function prepareStateForSave(next, mode, change) {
  const withMeta = mergeState(next, {
    persistenceMode: mode,
    lastSavedAt: nowIso(),
  });

  return {
    ...withMeta,
    syncQueue: change ? [createSyncEntry(change, withMeta), ...withMeta.syncQueue].slice(0, 500) : withMeta.syncQueue,
  };
}

export function loadFallbackState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return mergeState(initialState, { persistenceMode: "localStorage" });
    }

    return mergeState(JSON.parse(stored), { persistenceMode: "localStorage" });
  } catch {
    return mergeState(initialState, { persistenceMode: "localStorage" });
  }
}

export async function loadPersistedState() {
  if (window.fdvDesktop?.loadState) {
    return window.fdvDesktop.loadState(initialState);
  }

  return {
    state: loadFallbackState(),
    mode: "localStorage",
  };
}

export async function savePersistedState(state) {
  if (window.fdvDesktop?.saveState) {
    return window.fdvDesktop.saveState(state);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  return state;
}

export async function resetPersistedState() {
  if (window.fdvDesktop?.resetState) {
    const result = await window.fdvDesktop.resetState(initialState);
    return result.state;
  }

  const reset = prepareStateForSave(initialState, "localStorage", {
    entity: "system",
    entityId: "reset",
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
  return reset;
}

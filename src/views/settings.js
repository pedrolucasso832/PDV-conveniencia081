import { app } from "../state.js";
import { escapeHtml, icon, panel, statusBadge } from "./shared.js";

export function renderSettings(view) {
  const userRows = view.state.users
    .map(
      (user) => `
        <tr>
          <td>${escapeHtml(user.name)}</td>
          <td>${escapeHtml(user.username)}</td>
          <td>${escapeHtml(user.role)}</td>
          <td>${statusBadge(user.active ? "Ativo" : "Inativo", user.active ? "success" : "neutral")}</td>
        </tr>
      `,
    )
    .join("");

  return `
    <section class="module-stack">
      ${panel(
        "Usuarios",
        `
          <table class="data-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Usuario</th>
                <th>Perfil</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${userRows}</tbody>
          </table>
        `,
      )}

      ${panel(
        "Dados locais",
        `
          <div class="settings-grid">
            <div>
              <strong>Base local ${view.state.meta.persistenceMode === "sqlite" ? "SQLite" : "temporaria"}</strong>
              <span>${escapeHtml(app.storagePath || "Fallback local do navegador")}</span>
              <span>Dispositivo: ${escapeHtml(view.state.meta.deviceId)}</span>
              <span>Pendencias de sync futuro: ${view.state.syncQueue.filter((entry) => entry.status === "pending").length}</span>
            </div>
            <button class="ghost-button" type="button" data-action="reset-data">
              ${icon("reset", 17)}
              Restaurar dados iniciais
            </button>
          </div>
        `,
      )}
    </section>
  `;
}


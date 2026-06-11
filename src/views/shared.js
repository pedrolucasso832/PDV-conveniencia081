import { icon } from "../icons.js";

export { icon };

export function panel(title, body, action = null) {
  const actionButton = action
    ? `<button class="ghost-button small" type="button" data-action="${attr(action.action)}" ${action.module ? `data-module="${attr(action.module)}"` : ""}>${escapeHtml(action.label)}</button>`
    : "";

  return `
    <section class="panel">
      <div class="panel-header">
        <h2>${escapeHtml(title)}</h2>
        ${actionButton}
      </div>
      ${body}
    </section>
  `;
}

export function statCard(iconName, label, value, tone) {
  return `
    <article class="stat-card ${attr(tone)}">
      <div class="stat-icon">${icon(iconName, 19)}</div>
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </article>
  `;
}

export function statusBadge(text, tone) {
  return `<span class="status-badge ${attr(tone)}">${escapeHtml(text)}</span>`;
}

export function emptyState(text) {
  return `<div class="empty-state">${escapeHtml(text)}</div>`;
}

export function option(value, label, selectedValue) {
  return `<option value="${attr(value)}" ${String(value) === String(selectedValue) ? "selected" : ""}>${escapeHtml(label)}</option>`;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[char];
  });
}

export function attr(value) {
  return escapeHtml(value);
}


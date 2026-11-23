import { formatTime, timeAgo } from '../format.js';

const MAX_ALERTS = 20;

function formatAlertText(alert) {
  if (alert.message) {
    return alert.message;
  }
  const typeLabel = alert.type || 'Alerta';
  const val = alert.value !== undefined ? alert.value : '--';
  const thr = alert.threshold !== undefined ? alert.threshold : '--';
  return `${typeLabel}: valor ${val} (umbral ${thr})`;
}

/**
 * Renders the list of recent alerts.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [alerts]
 */
export function renderAlerts(rootEl, alerts = []) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Alertas recientes';
  rootEl.appendChild(title);

  const items = Array.isArray(alerts) ? alerts.slice(0, MAX_ALERTS) : [];
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Sin alertas recientes.';
    rootEl.appendChild(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'alerts-list';

  for (const alert of items) {
    const li = document.createElement('li');
    li.className = 'alert-item';

    const main = document.createElement('span');
    main.className = 'alert-item-main';
    const prefix = alert.deviceId ? `[${alert.deviceId}] ` : '';
    main.textContent = `${prefix}${formatAlertText(alert)}`;

    const meta = document.createElement('span');
    meta.className = 'alert-item-meta';
    meta.textContent = alert.createdAt
      ? `${formatTime(alert.createdAt)} (${timeAgo(alert.createdAt)})`
      : '--';

    li.append(main, meta);
    list.appendChild(li);
  }

  rootEl.appendChild(list);
}

/**
 * Renders a temporary top banner for a newly received alert.
 *
 * @param {HTMLElement} bannerEl
 * @param {Object|null} alert
 */
export function renderAlertBanner(bannerEl, alert) {
  if (!alert) {
    bannerEl.textContent = '';
    bannerEl.classList.add('hidden');
    return;
  }
  const deviceLabel = alert.deviceId ? `${alert.deviceId}: ` : '';
  bannerEl.textContent = `Nueva alerta - ${deviceLabel}${formatAlertText(alert)}`;
  bannerEl.classList.remove('hidden');
}

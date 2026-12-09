import { formatNumber, formatTime, timeAgo } from '../format.js';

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

function formatStoryAlert(alert) {
  if (alert?.type === 'temp_high') {
    return {
      variant: 'story-calor',
      text: `Tengo calor: ${formatNumber(alert.value, 1)} °C`
    };
  }
  if (alert?.type === 'water_low') {
    return {
      variant: 'story-sed',
      text: `Tengo sed: agua al ${Number(alert.value) * 25} %`
    };
  }
  const hasMessage = typeof alert?.message === 'string' && alert.message.trim().length > 0;
  return {
    variant: 'story-otro',
    text: hasMessage ? alert.message : 'Algo me pasó'
  };
}

/**
 * Renders the plant's alert history as a story timeline.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [alerts]
 */
export function renderStory(rootEl, alerts = []) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Lo que me ha pasado';
  rootEl.appendChild(title);

  const items = Array.isArray(alerts) ? alerts.slice(0, MAX_ALERTS) : [];
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Nada que contar todavía. Todo tranquilo.';
    rootEl.appendChild(empty);
    return;
  }

  const list = document.createElement('ol');
  list.className = 'story-list';

  for (const alert of items) {
    const { variant, text } = formatStoryAlert(alert);

    const li = document.createElement('li');
    li.className = `story-bubble ${variant}`;

    const timeEl = document.createElement('span');
    timeEl.className = 'story-time';
    timeEl.textContent = `${formatTime(alert?.createdAt)} (${timeAgo(alert?.createdAt)})`;

    const textEl = document.createElement('p');
    textEl.className = 'story-text';
    textEl.textContent = text;

    li.append(timeEl, textEl);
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

import {
  formatTemp,
  formatHum,
  waterLabel,
  timeAgo,
  readingStatus
} from '../format.js';

const WATER_SEGMENTS = 5;

function createCard(labelText) {
  const card = document.createElement('article');
  card.className = 'kpi-card';

  const label = document.createElement('div');
  label.className = 'kpi-label';
  label.textContent = labelText;

  card.appendChild(label);
  return card;
}

function activeWaterSegments(nivelAgua) {
  const num = Number(nivelAgua);
  if (nivelAgua === null || nivelAgua === undefined || !Number.isFinite(num)) {
    return 0;
  }
  const clamped = Math.max(0, Math.min(4, num));
  return Math.round((clamped / 4) * WATER_SEGMENTS);
}

/**
 * Renders the 4 KPI summary cards (temperature, humidity, water level, status).
 *
 * @param {HTMLElement} rootEl
 * @param {Object|null} latest
 * @param {Object} [cfg]
 */
export function renderCards(rootEl, latest, cfg = {}) {
  rootEl.textContent = '';

  const tempCard = createCard('Temperatura');
  const tempVal = document.createElement('div');
  tempVal.className = 'kpi-value';
  tempVal.textContent = formatTemp(latest?.temperatura);
  const tempMeta = document.createElement('div');
  tempMeta.className = 'kpi-meta';
  tempMeta.textContent = latest?.receivedAt ? `Actualizado ${timeAgo(latest.receivedAt)}` : 'Sin lecturas';
  tempCard.append(tempVal, tempMeta);

  const humCard = createCard('Humedad');
  const humVal = document.createElement('div');
  humVal.className = 'kpi-value';
  humVal.textContent = formatHum(latest?.humedad);
  const humMeta = document.createElement('div');
  humMeta.className = 'kpi-meta';
  humMeta.textContent = latest?.receivedAt ? `Actualizado ${timeAgo(latest.receivedAt)}` : 'Sin lecturas';
  humCard.append(humVal, humMeta);

  const waterCard = createCard('Nivel de agua');
  const waterRow = document.createElement('div');
  waterRow.className = 'water-row';

  const gauge = document.createElement('div');
  gauge.className = 'water-gauge';
  gauge.setAttribute('aria-label', 'Indicador de nivel de agua');
  const activeCount = activeWaterSegments(latest?.nivelAgua);
  for (let i = 0; i < WATER_SEGMENTS; i += 1) {
    const seg = document.createElement('span');
    seg.className = i < activeCount ? 'water-segment active' : 'water-segment';
    gauge.appendChild(seg);
  }

  const waterVal = document.createElement('div');
  waterVal.className = 'kpi-value';
  waterVal.textContent = waterLabel(latest?.nivelAgua);
  waterRow.append(gauge, waterVal);

  const waterMeta = document.createElement('div');
  waterMeta.className = 'kpi-meta';
  waterMeta.textContent =
    latest?.nivelAgua !== undefined && latest?.nivelAgua !== null
      ? `Nivel ${latest.nivelAgua} de 4`
      : 'Sin lecturas';
  waterCard.append(waterRow, waterMeta);

  const statusCard = createCard('Estado');
  const statusBadge = document.createElement('div');
  if (!latest) {
    statusBadge.className = 'status-badge status-neutral';
    statusBadge.textContent = 'Sin datos';
  } else {
    const status = readingStatus(latest, cfg);
    if (status === 'alerta') {
      statusBadge.className = 'status-badge status-alert';
      statusBadge.textContent = 'Alerta';
    } else {
      statusBadge.className = 'status-badge status-ok';
      statusBadge.textContent = 'Normal';
    }
  }
  const statusMeta = document.createElement('div');
  statusMeta.className = 'kpi-meta';
  statusMeta.textContent =
    typeof cfg?.alertTempMax === 'number' && typeof cfg?.alertWaterMinLevel === 'number'
      ? `Umbral: > ${cfg.alertTempMax} °C o agua <= ${cfg.alertWaterMinLevel}`
      : 'Umbrales de monitoreo';
  statusCard.append(statusBadge, statusMeta);

  rootEl.append(tempCard, humCard, waterCard, statusCard);
}

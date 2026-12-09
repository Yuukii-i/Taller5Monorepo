import { formatNumber } from '../format.js';

const HOURS_COUNT = 24;
const MS_PER_HOUR = 3_600_000;
const MIN_TEMP = 15;
const DEFAULT_MAX_TEMP = 30;
const COLOR_COOL = '#4a90d9';
const COLOR_WARM = '#f0a030';
const COLOR_HOT = '#d64541';

function parseHexColor(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

const COOL_RGB = parseHexColor(COLOR_COOL);
const WARM_RGB = parseHexColor(COLOR_WARM);

/**
 * Maps a temperature in Celsius to a hex color string.
 *
 * @param {*} temp
 * @param {Object} [cfg]
 * @returns {string|null}
 */
export function tempColor(temp, cfg = {}) {
  if (typeof temp !== 'number' || !Number.isFinite(temp)) {
    return null;
  }
  const max = typeof cfg?.alertTempMax === 'number' && Number.isFinite(cfg.alertTempMax)
    ? cfg.alertTempMax
    : DEFAULT_MAX_TEMP;

  if (temp <= MIN_TEMP) {
    return COLOR_COOL;
  }
  if (temp > max) {
    return COLOR_HOT;
  }

  const ratio = max > MIN_TEMP ? (temp - MIN_TEMP) / (max - MIN_TEMP) : 1;
  const r = Math.round(COOL_RGB[0] + (WARM_RGB[0] - COOL_RGB[0]) * ratio);
  const g = Math.round(COOL_RGB[1] + (WARM_RGB[1] - COOL_RGB[1]) * ratio);
  const b = Math.round(COOL_RGB[2] + (WARM_RGB[2] - COOL_RGB[2]) * ratio);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function barHeightPercent(temp) {
  if (typeof temp !== 'number' || !Number.isFinite(temp)) {
    return 10;
  }
  const pct = Math.round((temp / 50) * 100);
  return Math.max(10, Math.min(100, pct));
}

function formatWaterPercent(nivelAguaAvg) {
  if (typeof nivelAguaAvg !== 'number' || !Number.isFinite(nivelAguaAvg)) {
    return '--';
  }
  return `${Math.round(nivelAguaAvg * 25)} %`;
}

function appendDetailLine(container, labelText, valueText) {
  const row = document.createElement('div');
  row.className = 'hour-detail-row';

  const label = document.createElement('span');
  label.className = 'hour-detail-label';
  label.textContent = `${labelText}: `;

  const value = document.createElement('span');
  value.className = 'hour-detail-value';
  value.textContent = valueText;

  row.append(label, value);
  container.appendChild(row);
}

/**
 * Renders the 24-hour day strip panel.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [hourly]
 * @param {Object} [cfg]
 * @param {number} [now]
 */
export function renderDayStrip(rootEl, hourly = [], cfg = {}, now = Date.now()) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Mi día, hora por hora';
  rootEl.appendChild(title);

  const hint = document.createElement('p');
  hint.className = 'panel-hint';
  hint.textContent =
    'Cada barra es una hora; el color va de fresco a caluroso. Toque una hora para ver el detalle.';
  rootEl.appendChild(hint);

  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  const currentHourStart = Math.floor(nowMs / MS_PER_HOUR) * MS_PER_HOUR;

  const byHourMs = new Map();
  if (Array.isArray(hourly)) {
    for (const item of hourly) {
      if (!item || !item.hour) {
        continue;
      }
      const parsed = Date.parse(item.hour);
      if (Number.isFinite(parsed)) {
        byHourMs.set(parsed, item);
      }
    }
  }

  const stripEl = document.createElement('div');
  stripEl.className = 'day-strip';

  const detailEl = document.createElement('div');
  detailEl.className = 'hour-detail';
  detailEl.hidden = true;

  const slots = [];
  const buttons = [];
  let activeIndex = -1;

  function hideDetail() {
    activeIndex = -1;
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', 'false');
    }
    detailEl.textContent = '';
    detailEl.hidden = true;
  }

  function showDetail(index) {
    const slot = slots[index];
    if (!slot) {
      return;
    }
    activeIndex = index;
    buttons.forEach((btn, idx) => {
      btn.setAttribute('aria-pressed', idx === index ? 'true' : 'false');
    });

    detailEl.textContent = '';
    const rangeLabel = `${slot.hh}:00 - ${slot.nextHh}:00`;

    if (!slot.item) {
      const emptyMsg = document.createElement('div');
      emptyMsg.className = 'hour-detail-row';
      emptyMsg.textContent = `${rangeLabel}: sin lecturas`;
      detailEl.appendChild(emptyMsg);
      detailEl.hidden = false;
      return;
    }

    const { item } = slot;
    const rangeEl = document.createElement('div');
    rangeEl.className = 'hour-detail-row hour-detail-range';
    rangeEl.textContent = rangeLabel;
    detailEl.appendChild(rangeEl);

    const tAvg = formatNumber(item.temperatura?.avg, 1);
    const tMin = formatNumber(item.temperatura?.min, 1);
    const tMax = formatNumber(item.temperatura?.max, 1);
    appendDetailLine(detailEl, 'Temperatura', `${tAvg} °C (mín ${tMin} / máx ${tMax})`);

    const hAvg = formatNumber(item.humedad?.avg, 1);
    const hMin = formatNumber(item.humedad?.min, 1);
    const hMax = formatNumber(item.humedad?.max, 1);
    appendDetailLine(detailEl, 'Humedad', `${hAvg} % (${hMin} / ${hMax})`);

    appendDetailLine(detailEl, 'Agua promedio', formatWaterPercent(item.nivelAguaAvg));
    appendDetailLine(
      detailEl,
      'Lecturas',
      item.count !== undefined && item.count !== null ? String(item.count) : '--'
    );

    detailEl.hidden = false;
  }

  for (let i = 0; i < HOURS_COUNT; i += 1) {
    const slotStartMs = currentHourStart - (HOURS_COUNT - 1 - i) * MS_PER_HOUR;
    const slotDate = new Date(slotStartMs);
    const localHour = slotDate.getHours();
    const hh = String(localHour).padStart(2, '0');
    const nextHh = String((localHour + 1) % 24).padStart(2, '0');
    const item = byHourMs.get(slotStartMs) || null;

    slots.push({ hh, nextHh, item });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hour-slot';
    btn.setAttribute('aria-pressed', 'false');

    if (localHour < 7 || localHour >= 20) {
      btn.classList.add('hour-night');
    }

    if (item) {
      const avgNum = item.temperatura?.avg;
      const color = tempColor(avgNum, cfg);
      const bar = document.createElement('span');
      bar.className = 'hour-bar';
      bar.style.height = `${barHeightPercent(avgNum)}%`;
      if (color) {
        bar.style.backgroundColor = color;
      }
      btn.appendChild(bar);

      const avgText = formatNumber(avgNum, 1);
      const countText = item.count !== undefined && item.count !== null ? item.count : 0;
      btn.setAttribute(
        'aria-label',
        `${hh}:00, temperatura promedio ${avgText} °C, ${countText} lecturas`
      );
    } else {
      btn.classList.add('hour-empty');
      btn.setAttribute('aria-label', `${hh}:00, sin lecturas`);
    }

    const label = document.createElement('span');
    label.className = 'hour-label';
    label.textContent = hh;
    btn.appendChild(label);

    btn.addEventListener('click', () => {
      if (activeIndex === i) {
        hideDetail();
      } else {
        showDetail(i);
      }
    });

    buttons.push(btn);
    stripEl.appendChild(btn);
  }

  rootEl.append(stripEl, detailEl);
}

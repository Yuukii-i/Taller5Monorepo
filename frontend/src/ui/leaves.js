import {
  formatTemp,
  formatHum,
  waterLabel,
  formatTime,
  readingStatus
} from '../format.js';

const MAX_LEAVES = 10;

function appendDetailLine(container, labelText, valueText) {
  const row = document.createElement('div');
  row.className = 'leaf-detail-row';

  const label = document.createElement('span');
  label.className = 'leaf-detail-label';
  label.textContent = `${labelText}: `;

  const value = document.createElement('span');
  value.className = 'leaf-detail-value';
  value.textContent = valueText;

  row.append(label, value);
  container.appendChild(row);
}

/**
 * Renders the 10 most recent readings as interactive leaves.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [readings]
 * @param {Object} [cfg]
 */
export function renderLeaves(rootEl, readings = [], cfg = {}) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Mis últimas 10 lecturas';
  rootEl.appendChild(title);

  const items = Array.isArray(readings) ? readings.slice(0, MAX_LEAVES) : [];
  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Todavía no tengo lecturas.';
    rootEl.appendChild(empty);
    return;
  }

  const hint = document.createElement('p');
  hint.className = 'panel-hint';
  hint.textContent = 'Toque una hoja para ver el detalle.';
  rootEl.appendChild(hint);

  const rowEl = document.createElement('div');
  rowEl.className = 'leaf-row';

  const detailEl = document.createElement('div');
  detailEl.className = 'leaf-detail';
  detailEl.hidden = true;

  const buttons = [];
  let activeIndex = -1;
  let ignoreNextFocus = false;

  function showDetail(index) {
    const reading = items[index];
    if (!reading) {
      return;
    }
    activeIndex = index;
    buttons.forEach((btn, idx) => {
      btn.setAttribute('aria-pressed', idx === index ? 'true' : 'false');
    });

    detailEl.textContent = '';
    appendDetailLine(detailEl, 'Hora', formatTime(reading.receivedAt));
    appendDetailLine(detailEl, 'Temperatura', formatTemp(reading.temperatura));
    appendDetailLine(detailEl, 'Humedad', formatHum(reading.humedad));
    appendDetailLine(detailEl, 'Agua', waterLabel(reading.nivelAgua));
    detailEl.hidden = false;
  }

  function hideDetail() {
    activeIndex = -1;
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
    });
    detailEl.textContent = '';
    detailEl.hidden = true;
  }

  items.forEach((reading, index) => {
    const status = readingStatus(reading, cfg);
    const timeStr = formatTime(reading.receivedAt);
    const tempStr = formatTemp(reading.temperatura);
    const humStr = formatHum(reading.humedad);
    const waterStr = waterLabel(reading.nivelAgua);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = status === 'alerta' ? 'leaf leaf-alerta' : 'leaf leaf-ok';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', `${timeStr}: ${tempStr}, ${humStr}, agua ${waterStr}`);

    const timeSpan = document.createElement('span');
    timeSpan.className = 'leaf-time';
    timeSpan.textContent = timeStr;
    btn.appendChild(timeSpan);

    btn.addEventListener('mousedown', () => {
      ignoreNextFocus = true;
    });

    btn.addEventListener('focus', () => {
      if (ignoreNextFocus) {
        ignoreNextFocus = false;
        return;
      }
      showDetail(index);
    });

    btn.addEventListener('mouseenter', () => {
      showDetail(index);
    });

    btn.addEventListener('click', () => {
      ignoreNextFocus = false;
      if (activeIndex === index) {
        hideDetail();
      } else {
        showDetail(index);
      }
    });

    buttons.push(btn);
    rowEl.appendChild(btn);
  });

  rootEl.append(rowEl, detailEl);
}

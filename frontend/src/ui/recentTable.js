import {
  formatTemp,
  formatHum,
  waterLabel,
  formatTime,
  readingStatus
} from '../format.js';

const MAX_ROWS = 10;

/**
 * Renders the table of the 10 most recent readings.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [readings]
 * @param {Object} [cfg]
 */
export function renderRecentTable(rootEl, readings = [], cfg = {}) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Últimas 10 lecturas';
  rootEl.appendChild(title);

  const rows = Array.isArray(readings) ? readings.slice(0, MAX_ROWS) : [];
  if (rows.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Sin lecturas recientes.';
    rootEl.appendChild(empty);
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'table-scroll';

  const table = document.createElement('table');
  table.className = 'data-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const heading of ['Hora', 'Temperatura', 'Humedad', 'Nivel de agua', 'Estado']) {
    const th = document.createElement('th');
    th.textContent = heading;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);

  const tbody = document.createElement('tbody');
  for (const reading of rows) {
    const tr = document.createElement('tr');

    const timeTd = document.createElement('td');
    timeTd.textContent = formatTime(reading.receivedAt);

    const tempTd = document.createElement('td');
    tempTd.textContent = formatTemp(reading.temperatura);

    const humTd = document.createElement('td');
    humTd.textContent = formatHum(reading.humedad);

    const waterTd = document.createElement('td');
    waterTd.textContent = waterLabel(reading.nivelAgua);

    const statusTd = document.createElement('td');
    const statusSpan = document.createElement('span');
    const status = readingStatus(reading, cfg);
    statusSpan.className = status === 'alerta' ? 'cell-status status-alert' : 'cell-status status-ok';
    statusSpan.textContent = status === 'alerta' ? 'Alerta' : 'Normal';
    statusTd.appendChild(statusSpan);

    tr.append(timeTd, tempTd, humTd, waterTd, statusTd);
    tbody.appendChild(tr);
  }

  table.append(thead, tbody);
  wrapper.appendChild(table);
  rootEl.appendChild(wrapper);
}

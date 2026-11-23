import { formatNumber, formatTime } from '../format.js';

function formatHourLabel(hour) {
  if (!hour) {
    return '--';
  }
  const time = formatTime(hour);
  if (time !== '--') {
    return time.slice(0, 5);
  }
  return String(hour);
}

function formatRange(metric, unit) {
  if (!metric) {
    return '--';
  }
  const avg = formatNumber(metric.avg, 1);
  const min = formatNumber(metric.min, 1);
  const max = formatNumber(metric.max, 1);
  return `${avg} ${unit} (${min} / ${max})`;
}

/**
 * Renders the hourly averages table for the last 24 hours.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [hourly]
 */
export function renderHourlyTable(rootEl, hourly = []) {
  rootEl.textContent = '';

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Promedio por hora (últimas 24 h)';
  rootEl.appendChild(title);

  const rows = Array.isArray(hourly) ? hourly : [];
  if (rows.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Sin promedios por hora disponibles.';
    rootEl.appendChild(empty);
    return;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'table-scroll';

  const table = document.createElement('table');
  table.className = 'data-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const heading of ['Hora', 'Lecturas', 'Temp. prom. (mín/máx)', 'Hum. prom. (mín/máx)', 'Agua prom.']) {
    const th = document.createElement('th');
    th.textContent = heading;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);

  const tbody = document.createElement('tbody');
  for (const entry of rows) {
    const tr = document.createElement('tr');

    const hourTd = document.createElement('td');
    hourTd.textContent = formatHourLabel(entry.hour);

    const countTd = document.createElement('td');
    countTd.textContent = entry.count !== undefined && entry.count !== null ? String(entry.count) : '--';

    const tempTd = document.createElement('td');
    tempTd.textContent = formatRange(entry.temperatura, '°C');

    const humTd = document.createElement('td');
    humTd.textContent = formatRange(entry.humedad, '%');

    const waterTd = document.createElement('td');
    const waterAvg = formatNumber(entry.nivelAguaAvg, 2);
    waterTd.textContent = waterAvg === '--' ? '--' : `${waterAvg} / 4`;

    tr.append(hourTd, countTd, tempTd, humTd, waterTd);
    tbody.appendChild(tr);
  }

  table.append(thead, tbody);
  wrapper.appendChild(table);
  rootEl.appendChild(wrapper);
}

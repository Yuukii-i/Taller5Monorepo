import Chart from 'chart.js/auto';
import { formatTime } from '../format.js';

const chartInstances = new WeakMap();

/**
 * Renders or updates the temperature and humidity line chart without recreating the Chart instance.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [readings]
 */
export function renderChart(rootEl, readings = []) {
  let titleEl = rootEl.querySelector('.panel-title');
  let containerEl = rootEl.querySelector('.chart-container');
  let canvasEl = rootEl.querySelector('canvas');
  let emptyEl = rootEl.querySelector('.empty-state');

  if (!titleEl || !containerEl || !canvasEl || !emptyEl) {
    rootEl.textContent = '';

    titleEl = document.createElement('h2');
    titleEl.className = 'panel-title';
    titleEl.textContent = 'Tendencia reciente (temperatura y humedad)';

    emptyEl = document.createElement('p');
    emptyEl.className = 'empty-state hidden';
    emptyEl.textContent = 'Sin lecturas suficientes para graficar.';

    containerEl = document.createElement('div');
    containerEl.className = 'chart-container';

    canvasEl = document.createElement('canvas');
    containerEl.appendChild(canvasEl);

    rootEl.append(titleEl, emptyEl, containerEl);
  }

  if (!Array.isArray(readings) || readings.length === 0) {
    emptyEl.classList.remove('hidden');
    containerEl.classList.add('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  containerEl.classList.remove('hidden');

  const labels = readings.map((r) => formatTime(r.receivedAt));
  const temps = readings.map((r) => (typeof r.temperatura === 'number' ? r.temperatura : null));
  const hums = readings.map((r) => (typeof r.humedad === 'number' ? r.humedad : null));

  const existing = chartInstances.get(rootEl);
  if (existing) {
    existing.data.labels = labels;
    existing.data.datasets[0].data = temps;
    existing.data.datasets[1].data = hums;
    existing.update('none');
    return;
  }

  const ctx = canvasEl.getContext('2d');
  const instance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Temperatura (°C)',
          data: temps,
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.12)',
          tension: 0.25,
          pointRadius: 2
        },
        {
          label: 'Humedad (%)',
          data: hums,
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.12)',
          tension: 0.25,
          pointRadius: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }
        }
      }
    }
  });

  chartInstances.set(rootEl, instance);
}

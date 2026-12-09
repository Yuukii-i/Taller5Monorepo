import Chart from 'chart.js/auto';
import { formatTime } from '../format.js';

const chartInstances = new WeakMap();

export const heatZonePlugin = {
  id: 'heatZone',
  beforeDatasetsDraw(chart, _args, opts) {
    const threshold = opts?.threshold;
    if (typeof threshold !== 'number' || !Number.isFinite(threshold)) {
      return;
    }

    const yScale = chart?.scales?.y;
    const chartArea = chart?.chartArea;
    if (!yScale || !chartArea) {
      return;
    }

    const yPix = yScale.getPixelForValue(threshold);
    if (!Number.isFinite(yPix) || yPix <= chartArea.top) {
      return;
    }

    const { ctx } = chart;
    const fillBottom = Math.min(yPix, chartArea.bottom);
    const width = chartArea.right - chartArea.left;
    const height = fillBottom - chartArea.top;

    ctx.save();
    ctx.fillStyle = 'rgba(214, 69, 65, 0.12)';
    ctx.fillRect(chartArea.left, chartArea.top, width, height);

    if (yPix <= chartArea.bottom) {
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(214, 69, 65, 0.6)';
      ctx.lineWidth = 1;
      ctx.moveTo(chartArea.left, yPix);
      ctx.lineTo(chartArea.right, yPix);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = '12px sans-serif';
      ctx.fillStyle = 'rgba(214, 69, 65, 0.6)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Zona de calor', chartArea.left + 6, Math.max(chartArea.top + 14, yPix - 4));
    }
    ctx.restore();
  }
};

/**
 * Renders or updates the temperature and humidity line chart without recreating the Chart instance.
 *
 * @param {HTMLElement} rootEl
 * @param {Array<Object>} [readings]
 * @param {Object} [cfg]
 */
export function renderChart(rootEl, readings = [], cfg = {}) {
  const threshold = cfg?.alertTempMax ?? 30;

  let titleEl = rootEl.querySelector('.panel-title');
  let hintEl = rootEl.querySelector('.panel-hint');
  let containerEl = rootEl.querySelector('.chart-container');
  let canvasEl = rootEl.querySelector('canvas');
  let emptyEl = rootEl.querySelector('.empty-state');

  if (!titleEl || !hintEl || !containerEl || !canvasEl || !emptyEl) {
    rootEl.textContent = '';

    titleEl = document.createElement('h2');
    titleEl.className = 'panel-title';
    titleEl.textContent = 'Cómo me he sentido';

    hintEl = document.createElement('p');
    hintEl.className = 'panel-hint';

    emptyEl = document.createElement('p');
    emptyEl.className = 'empty-state hidden';
    emptyEl.textContent = 'Sin lecturas suficientes para graficar.';

    containerEl = document.createElement('div');
    containerEl.className = 'chart-container';

    canvasEl = document.createElement('canvas');
    containerEl.appendChild(canvasEl);

    rootEl.append(titleEl, hintEl, emptyEl, containerEl);
  }

  hintEl.textContent = `La franja roja marca la zona de calor (más de ${threshold} °C).`;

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
    if (existing.options?.plugins?.heatZone) {
      existing.options.plugins.heatZone.threshold = threshold;
    }
    if (existing.options?.scales?.y) {
      existing.options.scales.y.suggestedMax = threshold + 5;
    }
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
          yAxisID: 'y',
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220, 38, 38, 0.12)',
          tension: 0.25,
          pointRadius: 2
        },
        {
          label: 'Humedad (%)',
          data: hums,
          yAxisID: 'y1',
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
      plugins: {
        heatZone: { threshold }
      },
      scales: {
        x: {
          ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }
        },
        y: {
          position: 'left',
          title: { display: true, text: '°C' },
          suggestedMin: 0,
          suggestedMax: threshold + 5
        },
        y1: {
          position: 'right',
          min: 0,
          max: 100,
          title: { display: true, text: '%' },
          grid: { drawOnChartArea: false }
        }
      }
    },
    plugins: [heatZonePlugin]
  });

  chartInstances.set(rootEl, instance);
}

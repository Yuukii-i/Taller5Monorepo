import { describe, it, expect, vi, beforeEach } from 'vitest';

const chartMocks = vi.hoisted(() => {
  const instances = [];
  const ChartMock = vi.fn(function MockChart(ctx, config) {
    this.ctx = ctx;
    this.config = config;
    this.data = config.data;
    this.update = vi.fn();
    instances.push(this);
  });
  return { ChartMock, instances };
});

vi.mock('chart.js/auto', () => ({
  default: chartMocks.ChartMock
}));

import { renderChart } from '../../src/ui/chart.js';

describe('renderChart', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
    chartMocks.ChartMock.mockClear();
    chartMocks.instances.length = 0;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ id: 'mock-ctx' }));
  });

  it('shows empty state and does not instantiate Chart when readings are empty', () => {
    renderChart(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe(
      'Tendencia reciente (temperatura y humedad)'
    );
    expect(rootEl.querySelector('.empty-state').classList.contains('hidden')).toBe(false);
    expect(rootEl.querySelector('.chart-container').classList.contains('hidden')).toBe(true);
    expect(chartMocks.ChartMock).not.toHaveBeenCalled();
  });

  it('creates Chart once and reuses the same instance on subsequent updates', () => {
    const initial = [
      { temperatura: 22.5, humedad: 55, receivedAt: '2026-01-01T10:00:00.000Z' },
      { temperatura: 23.0, humedad: 56, receivedAt: '2026-01-01T10:01:00.000Z' }
    ];

    renderChart(rootEl, initial);

    expect(rootEl.querySelector('.empty-state').classList.contains('hidden')).toBe(true);
    expect(rootEl.querySelector('.chart-container').classList.contains('hidden')).toBe(false);
    expect(chartMocks.ChartMock).toHaveBeenCalledTimes(1);

    const instance = chartMocks.instances[0];
    expect(instance.data.datasets[0].data).toEqual([22.5, 23.0]);
    expect(instance.data.datasets[1].data).toEqual([55, 56]);
    expect(instance.update).not.toHaveBeenCalled();

    const updated = [
      ...initial,
      { temperatura: 24.2, humedad: 58, receivedAt: '2026-01-01T10:02:00.000Z' }
    ];

    renderChart(rootEl, updated);

    expect(chartMocks.ChartMock).toHaveBeenCalledTimes(1);
    expect(instance.data.labels).toHaveLength(3);
    expect(instance.data.datasets[0].data).toEqual([22.5, 23.0, 24.2]);
    expect(instance.data.datasets[1].data).toEqual([55, 56, 58]);
    expect(instance.update).toHaveBeenCalledTimes(1);
    expect(instance.update).toHaveBeenCalledWith('none');
  });
});

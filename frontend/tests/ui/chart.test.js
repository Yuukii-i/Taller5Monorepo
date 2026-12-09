import { describe, it, expect, vi, beforeEach } from 'vitest';

const chartMocks = vi.hoisted(() => {
  const instances = [];
  const ChartMock = vi.fn(function MockChart(ctx, config) {
    this.ctx = ctx;
    this.config = config;
    this.data = config.data;
    this.options = config.options;
    this.update = vi.fn();
    instances.push(this);
  });
  return { ChartMock, instances };
});

vi.mock('chart.js/auto', () => ({
  default: chartMocks.ChartMock
}));

import { renderChart, heatZonePlugin } from '../../src/ui/chart.js';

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

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Cómo me he sentido');
    expect(rootEl.querySelector('.panel-hint').textContent).toContain('30 °C');
    expect(rootEl.querySelector('.empty-state').classList.contains('hidden')).toBe(false);
    expect(rootEl.querySelector('.chart-container').classList.contains('hidden')).toBe(true);
    expect(chartMocks.ChartMock).not.toHaveBeenCalled();

    renderChart(rootEl, [], { alertTempMax: 28 });
    expect(rootEl.querySelector('.panel-hint').textContent).toContain('28 °C');
  });

  it('creates Chart once with heatZone plugin and dual y axes, and reuses instance on updates', () => {
    const initial = [
      { temperatura: 22.5, humedad: 55, receivedAt: '2026-01-01T10:00:00.000Z' },
      { temperatura: 23.0, humedad: 56, receivedAt: '2026-01-01T10:01:00.000Z' }
    ];

    renderChart(rootEl, initial, { alertTempMax: 30 });

    expect(rootEl.querySelector('.empty-state').classList.contains('hidden')).toBe(true);
    expect(rootEl.querySelector('.chart-container').classList.contains('hidden')).toBe(false);
    expect(chartMocks.ChartMock).toHaveBeenCalledTimes(1);

    const instance = chartMocks.instances[0];
    expect(instance.data.datasets[0].data).toEqual([22.5, 23.0]);
    expect(instance.data.datasets[1].data).toEqual([55, 56]);
    expect(instance.data.datasets[0].yAxisID).toBe('y');
    expect(instance.data.datasets[1].yAxisID).toBe('y1');
    expect(instance.config.plugins).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'heatZone' })])
    );
    expect(instance.options.plugins.heatZone.threshold).toBe(30);
    expect(instance.options.scales.y.suggestedMax).toBe(35);
    expect(instance.options.scales.y1.min).toBe(0);
    expect(instance.options.scales.y1.max).toBe(100);
    expect(instance.update).not.toHaveBeenCalled();

    const updated = [
      ...initial,
      { temperatura: 24.2, humedad: 58, receivedAt: '2026-01-01T10:02:00.000Z' }
    ];

    renderChart(rootEl, updated, { alertTempMax: 25 });

    expect(chartMocks.ChartMock).toHaveBeenCalledTimes(1);
    expect(instance.data.labels).toHaveLength(3);
    expect(instance.data.datasets[0].data).toEqual([22.5, 23.0, 24.2]);
    expect(instance.data.datasets[1].data).toEqual([55, 56, 58]);
    expect(instance.options.plugins.heatZone.threshold).toBe(25);
    expect(instance.options.scales.y.suggestedMax).toBe(30);
    expect(rootEl.querySelector('.panel-hint').textContent).toContain('25 °C');
    expect(instance.update).toHaveBeenCalledTimes(1);
    expect(instance.update).toHaveBeenCalledWith('none');
  });
});

describe('heatZonePlugin', () => {
  function makeFakeChart(pixelY) {
    return {
      ctx: {
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        stroke: vi.fn(),
        fillText: vi.fn(),
        save: vi.fn(),
        restore: vi.fn(),
        setLineDash: vi.fn()
      },
      scales: {
        y: {
          getPixelForValue: vi.fn(() => pixelY)
        }
      },
      chartArea: { top: 10, bottom: 300, left: 40, right: 500 }
    };
  }

  it('draws shaded heat zone, dashed line and label when threshold is inside chartArea', () => {
    const chart = makeFakeChart(100);

    heatZonePlugin.beforeDatasetsDraw(chart, {}, { threshold: 30 });

    expect(chart.scales.y.getPixelForValue).toHaveBeenCalledWith(30);
    expect(chart.ctx.save).toHaveBeenCalledTimes(1);
    expect(chart.ctx.fillRect).toHaveBeenCalledWith(40, 10, 460, 90);
    expect(chart.ctx.fillText).toHaveBeenCalledWith(
      expect.stringContaining('Zona de calor'),
      expect.any(Number),
      expect.any(Number)
    );
    expect(chart.ctx.restore).toHaveBeenCalledTimes(1);
  });

  it('does not draw when threshold is above chartArea', () => {
    const chart = makeFakeChart(5);

    heatZonePlugin.beforeDatasetsDraw(chart, {}, { threshold: 30 });

    expect(chart.ctx.fillRect).not.toHaveBeenCalled();
  });

  it('does nothing when threshold option is missing or not finite', () => {
    const chart = makeFakeChart(100);

    heatZonePlugin.beforeDatasetsDraw(chart, {}, {});

    expect(chart.ctx.fillRect).not.toHaveBeenCalled();
    expect(chart.ctx.fillText).not.toHaveBeenCalled();
  });
});

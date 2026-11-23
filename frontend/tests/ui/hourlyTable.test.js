import { describe, it, expect, beforeEach } from 'vitest';
import { renderHourlyTable } from '../../src/ui/hourlyTable.js';

describe('renderHourlyTable', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
  });

  it('renders empty state when hourly data is empty', () => {
    renderHourlyTable(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Promedio por hora (últimas 24 h)');
    expect(rootEl.querySelector('.empty-state').textContent).toBe(
      'Sin promedios por hora disponibles.'
    );
    expect(rootEl.querySelector('table')).toBeNull();
  });

  it('renders hourly rows with formatted averages and fallbacks for missing fields', () => {
    renderHourlyTable(rootEl, [
      {
        hour: '2026-01-01T14:00:00.000Z',
        count: 12,
        temperatura: { avg: 23.45, min: 21.0, max: 25.5 },
        humedad: { avg: 58.2, min: 50.0, max: 65.0 },
        nivelAguaAvg: 2.5
      },
      {
        hour: '15:00',
        count: null,
        temperatura: null,
        humedad: null,
        nivelAguaAvg: null
      }
    ]);

    const rows = rootEl.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);

    const firstCells = [...rows[0].querySelectorAll('td')].map((td) => td.textContent);
    expect(firstCells[0]).toMatch(/^\d{2}:\d{2}$/);
    expect(firstCells[1]).toBe('12');
    expect(firstCells[2]).toBe('23.4 °C (21.0 / 25.5)');
    expect(firstCells[3]).toBe('58.2 % (50.0 / 65.0)');
    expect(firstCells[4]).toBe('2.50 / 4');

    const secondCells = [...rows[1].querySelectorAll('td')].map((td) => td.textContent);
    expect(secondCells).toEqual(['15:00', '--', '--', '--', '--']);
  });
});

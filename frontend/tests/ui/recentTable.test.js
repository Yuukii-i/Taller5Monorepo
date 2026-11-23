import { describe, it, expect, beforeEach } from 'vitest';
import { renderRecentTable } from '../../src/ui/recentTable.js';

describe('renderRecentTable', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
  });

  it('renders empty state when readings array is empty', () => {
    renderRecentTable(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Últimas 10 lecturas');
    expect(rootEl.querySelector('.empty-state').textContent).toBe('Sin lecturas recientes.');
    expect(rootEl.querySelector('table')).toBeNull();
  });

  it('renders at most 10 rows with formatted values and status classes', () => {
    const readings = Array.from({ length: 15 }, (_, idx) => ({
      deviceId: 'esp32_1',
      temperatura: idx === 0 ? 35 : 22 + idx * 0.1,
      humedad: 50 + idx,
      nivelAgua: idx === 1 ? 0 : 3,
      receivedAt: `2026-01-01T12:00:${String(idx).padStart(2, '0')}.000Z`
    }));

    renderRecentTable(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });

    const rows = rootEl.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(10);

    const firstRowCells = [...rows[0].querySelectorAll('td')].map((td) => td.textContent);
    expect(firstRowCells[1]).toBe('35.00 °C');
    expect(firstRowCells[2]).toBe('50.00 %');
    expect(firstRowCells[3]).toBe('75 %');
    expect(firstRowCells[4]).toBe('Alerta');
    expect(rows[0].querySelector('.cell-status').classList.contains('status-alert')).toBe(true);

    expect(rows[1].querySelector('.cell-status').classList.contains('status-alert')).toBe(true);
    expect(rows[2].querySelector('.cell-status').textContent).toBe('Normal');
    expect(rows[2].querySelector('.cell-status').classList.contains('status-ok')).toBe(true);
  });
});

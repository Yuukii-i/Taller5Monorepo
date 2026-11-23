import { describe, it, expect, beforeEach } from 'vitest';
import { renderCards } from '../../src/ui/cards.js';

describe('renderCards', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
  });

  it('renders empty state when latest is null', () => {
    renderCards(rootEl, null, { alertTempMax: 30, alertWaterMinLevel: 1 });

    const values = [...rootEl.querySelectorAll('.kpi-value')].map((el) => el.textContent);
    expect(values).toEqual(['--', '--', '--']);

    const metas = [...rootEl.querySelectorAll('.kpi-meta')].map((el) => el.textContent);
    expect(metas.slice(0, 3)).toEqual(['Sin lecturas', 'Sin lecturas', 'Sin lecturas']);

    const badge = rootEl.querySelector('.status-badge');
    expect(badge.textContent).toBe('Sin datos');
    expect(badge.classList.contains('status-neutral')).toBe(true);
    expect(badge.classList.contains('status-ok')).toBe(false);
    expect(rootEl.querySelectorAll('.water-segment.active')).toHaveLength(0);
  });

  it('renders formatted values and green status-ok when within thresholds', () => {
    const nowIso = new Date().toISOString();
    renderCards(
      rootEl,
      {
        deviceId: 'esp32_1',
        temperatura: 24.5,
        humedad: 60,
        nivelAgua: 3,
        receivedAt: nowIso
      },
      { alertTempMax: 30, alertWaterMinLevel: 1 }
    );

    const values = [...rootEl.querySelectorAll('.kpi-value')].map((el) => el.textContent);
    expect(values).toEqual(['24.50 °C', '60.00 %', '75 %']);

    const badge = rootEl.querySelector('.status-badge');
    expect(badge.textContent).toBe('Normal');
    expect(badge.classList.contains('status-ok')).toBe(true);
    expect(badge.classList.contains('status-alert')).toBe(false);
  });

  it('renders red status-alert when temperature exceeds max or water is at/below min', () => {
    const nowIso = new Date().toISOString();
    renderCards(
      rootEl,
      {
        deviceId: 'esp32_1',
        temperatura: 32,
        humedad: 55,
        nivelAgua: 3,
        receivedAt: nowIso
      },
      { alertTempMax: 30, alertWaterMinLevel: 1 }
    );

    let badge = rootEl.querySelector('.status-badge');
    expect(badge.textContent).toBe('Alerta');
    expect(badge.classList.contains('status-alert')).toBe(true);
    expect(badge.classList.contains('status-ok')).toBe(false);

    renderCards(
      rootEl,
      {
        deviceId: 'esp32_1',
        temperatura: 22,
        humedad: 55,
        nivelAgua: 1,
        receivedAt: nowIso
      },
      { alertTempMax: 30, alertWaterMinLevel: 1 }
    );

    badge = rootEl.querySelector('.status-badge');
    expect(badge.textContent).toBe('Alerta');
    expect(badge.classList.contains('status-alert')).toBe(true);
  });

  it('renders 5 gauge segments with active count matching nivelAgua 0 to 4', () => {
    const expectedActive = [
      [0, 0],
      [1, 1],
      [2, 3],
      [3, 4],
      [4, 5]
    ];

    for (const [level, activeCount] of expectedActive) {
      renderCards(rootEl, {
        temperatura: 20,
        humedad: 50,
        nivelAgua: level,
        receivedAt: new Date().toISOString()
      });
      expect(rootEl.querySelectorAll('.water-segment')).toHaveLength(5);
      expect(rootEl.querySelectorAll('.water-segment.active')).toHaveLength(activeCount);
    }
  });
});

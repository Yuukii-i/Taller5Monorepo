import { describe, it, expect, beforeEach } from 'vitest';
import { renderLeaves } from '../../src/ui/leaves.js';
import { formatTime } from '../../src/format.js';

describe('renderLeaves', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
  });

  it('renders empty state when readings array is empty', () => {
    renderLeaves(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Mis últimas 10 lecturas');
    expect(rootEl.querySelector('.empty-state').textContent).toBe('Todavía no tengo lecturas.');
    expect(rootEl.querySelector('.leaf-row')).toBeNull();
    expect(rootEl.querySelector('.leaf')).toBeNull();
  });

  it('renders at most 10 leaf buttons with status classes and aria-label', () => {
    const readings = Array.from({ length: 12 }, (_, idx) => ({
      deviceId: 'esp32_1',
      temperatura: idx === 0 ? 35.2 : 22 + idx * 0.1,
      humedad: 50 + idx,
      nivelAgua: 3,
      receivedAt: `2026-01-01T12:00:${String(idx).padStart(2, '0')}.000Z`
    }));

    renderLeaves(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });

    const buttons = rootEl.querySelectorAll('button.leaf');
    expect(buttons).toHaveLength(10);
    expect(buttons[0].classList.contains('leaf-alerta')).toBe(true);
    expect(buttons[1].classList.contains('leaf-ok')).toBe(true);
    expect(buttons[0].getAttribute('aria-label')).toContain('35.20 °C');
  });

  it('toggles leaf detail on click and updates aria-pressed', () => {
    const iso = '2026-01-01T12:00:05.000Z';
    const readings = [
      {
        deviceId: 'esp32_1',
        temperatura: 24.5,
        humedad: 60,
        nivelAgua: 2,
        receivedAt: iso
      }
    ];

    renderLeaves(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });

    const btn = rootEl.querySelector('button.leaf');
    const detail = rootEl.querySelector('.leaf-detail');
    expect(detail.hidden).toBe(true);
    expect(btn.getAttribute('aria-pressed')).toBe('false');

    btn.click();

    expect(detail.hidden).toBe(false);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(detail.textContent).toContain(formatTime(iso));
    expect(detail.textContent).toContain('24.50 °C');
    expect(detail.textContent).toContain('60.00 %');
    expect(detail.textContent).toContain('50 %');

    btn.click();

    expect(detail.hidden).toBe(true);
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });

  it('escapes untrusted values without inserting HTML elements', () => {
    const readings = [
      {
        deviceId: 'esp32_1',
        temperatura: '<img src=x>',
        humedad: 55,
        nivelAgua: 3,
        receivedAt: '<img src=y>'
      }
    ];

    renderLeaves(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });
    rootEl.querySelector('button.leaf').click();

    expect(rootEl.querySelector('img')).toBeNull();
  });

  it('does not duplicate the title on re-render', () => {
    const readings = [
      {
        deviceId: 'esp32_1',
        temperatura: 22,
        humedad: 50,
        nivelAgua: 3,
        receivedAt: '2026-01-01T12:00:00.000Z'
      }
    ];

    renderLeaves(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });
    renderLeaves(rootEl, readings, { alertTempMax: 30, alertWaterMinLevel: 1 });

    expect(rootEl.querySelectorAll('.panel-title')).toHaveLength(1);
  });
});

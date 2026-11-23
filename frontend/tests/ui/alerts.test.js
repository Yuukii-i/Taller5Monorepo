import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderAlerts, renderAlertBanner } from '../../src/ui/alerts.js';

describe('alerts UI', () => {
  let rootEl;
  let bannerEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    bannerEl = document.createElement('div');
    bannerEl.className = 'alert-banner hidden';
    document.body.append(bannerEl, rootEl);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders empty state when there are no alerts', () => {
    renderAlerts(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Alertas recientes');
    expect(rootEl.querySelector('.empty-state').textContent).toBe('Sin alertas recientes.');
    expect(rootEl.querySelector('ul')).toBeNull();
  });

  it('renders alert items and escapes HTML in deviceId and message as plain text', () => {
    const maliciousId = '<img src=x onerror=alert(1)>';
    renderAlerts(rootEl, [
      {
        deviceId: maliciousId,
        message: '<b>Temperatura alta</b>',
        createdAt: new Date().toISOString()
      },
      {
        deviceId: 'esp32_1',
        type: 'water',
        value: 0,
        threshold: 1,
        createdAt: null
      }
    ]);

    const items = rootEl.querySelectorAll('.alert-item');
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('.alert-item-main').textContent).toBe(
      `${maliciousId} `.replace(/^/, '[').replace(/ $/, '] ') + '<b>Temperatura alta</b>'
    );
    expect(rootEl.querySelectorAll('img')).toHaveLength(0);
    expect(rootEl.querySelectorAll('b')).toHaveLength(0);

    expect(items[1].querySelector('.alert-item-main').textContent).toBe(
      '[esp32_1] water: valor 0 (umbral 1)'
    );
    expect(items[1].querySelector('.alert-item-meta').textContent).toBe('--');
  });

  it('shows alert banner with plain text deviceId and auto-hides after 10s with fake timers', () => {
    vi.useFakeTimers();
    const maliciousId = '<img src=x onerror=alert(1)>';

    renderAlertBanner(bannerEl, {
      deviceId: maliciousId,
      message: 'Nivel bajo'
    });
    const timer = setTimeout(() => renderAlertBanner(bannerEl, null), 10_000);

    expect(bannerEl.classList.contains('hidden')).toBe(false);
    expect(bannerEl.textContent).toBe(`Nueva alerta - ${maliciousId}: Nivel bajo`);
    expect(bannerEl.querySelectorAll('img')).toHaveLength(0);

    vi.advanceTimersByTime(9999);
    expect(bannerEl.classList.contains('hidden')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(bannerEl.classList.contains('hidden')).toBe(true);
    expect(bannerEl.textContent).toBe('');

    clearTimeout(timer);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderStory, renderAlertBanner } from '../../src/ui/alerts.js';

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
    renderStory(rootEl, []);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Lo que me ha pasado');
    expect(rootEl.querySelector('.empty-state').textContent).toBe(
      'Nada que contar todavía. Todo tranquilo.'
    );
    expect(rootEl.querySelector('ol.story-list')).toBeNull();
  });

  it('renders temp_high, water_low, and unknown alerts with story classes and preserves order', () => {
    const now = new Date().toISOString();
    renderStory(rootEl, [
      { type: 'temp_high', value: 35.2, createdAt: now },
      { type: 'water_low', value: 1, createdAt: now },
      { type: 'sensor_error', message: 'Lectura extraña', createdAt: now },
      { type: 'unknown', createdAt: now }
    ]);

    const list = rootEl.querySelector('ol.story-list');
    expect(list).not.toBeNull();

    const bubbles = list.querySelectorAll('li.story-bubble');
    expect(bubbles).toHaveLength(4);

    expect(bubbles[0].classList.contains('story-calor')).toBe(true);
    expect(bubbles[0].querySelector('.story-text').textContent).toBe('Tengo calor: 35.2 °C');
    expect(bubbles[0].querySelector('.story-time').textContent).not.toBe('');

    expect(bubbles[1].classList.contains('story-sed')).toBe(true);
    expect(bubbles[1].querySelector('.story-text').textContent).toBe('Tengo sed: agua al 25 %');

    expect(bubbles[2].classList.contains('story-otro')).toBe(true);
    expect(bubbles[2].querySelector('.story-text').textContent).toBe('Lectura extraña');

    expect(bubbles[3].classList.contains('story-otro')).toBe(true);
    expect(bubbles[3].querySelector('.story-text').textContent).toBe('Algo me pasó');
  });

  it('renders malicious message as plain text without creating HTML elements', () => {
    const payload = '<img src=x onerror=1>';
    renderStory(rootEl, [
      {
        type: 'unknown',
        message: payload,
        createdAt: new Date().toISOString()
      }
    ]);

    expect(rootEl.querySelector('.story-text').textContent).toBe(payload);
    expect(rootEl.querySelectorAll('img')).toHaveLength(0);
  });

  it('caps rendered story bubbles at 20 when given 25 alerts', () => {
    const now = new Date().toISOString();
    const alerts = Array.from({ length: 25 }, (_, i) => ({
      type: 'temp_high',
      value: 30 + i * 0.1,
      createdAt: now
    }));

    renderStory(rootEl, alerts);

    const bubbles = rootEl.querySelectorAll('li.story-bubble');
    expect(bubbles).toHaveLength(20);
    expect(bubbles[0].querySelector('.story-text').textContent).toBe('Tengo calor: 30.0 °C');
    expect(bubbles[19].querySelector('.story-text').textContent).toBe('Tengo calor: 31.9 °C');
  });

  it('does not duplicate the title on re-render', () => {
    const now = new Date().toISOString();
    renderStory(rootEl, [{ type: 'water_low', value: 1, createdAt: now }]);
    renderStory(rootEl, [{ type: 'temp_high', value: 35.2, createdAt: now }]);

    expect(rootEl.querySelectorAll('.panel-title')).toHaveLength(1);
    expect(rootEl.querySelectorAll('li.story-bubble')).toHaveLength(1);
    expect(rootEl.querySelector('.story-text').textContent).toBe('Tengo calor: 35.2 °C');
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

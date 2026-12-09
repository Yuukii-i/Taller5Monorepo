import { describe, it, expect, beforeEach } from 'vitest';
import { createPlantPanel } from '../../src/ui/plantPanel.js';

const DEFAULT_CFG = {
  alertTempMax: 30,
  alertWaterMinLevel: 1,
  onlineTtlSeconds: 30
};

describe('createPlantPanel', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('div');
    document.body.appendChild(rootEl);
  });

  it('renders hot reading speech and formatted temperature', () => {
    const now = Date.parse('2026-06-01T12:00:10.000Z');
    const panel = createPlantPanel(rootEl);

    panel.update({
      latest: {
        temperatura: '35.20',
        humedad: 50,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:05.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now
    });

    expect(rootEl.querySelector('.plant-speech').textContent).toBe('Tengo calor: 35.2 °C');
    expect(rootEl.querySelector('.value-temp').textContent).toBe('35.20 °C');
    expect(rootEl.classList.contains('mood-calor')).toBe(true);
  });

  it('renders empty state when latest is null and sets mood-dormida', () => {
    const panel = createPlantPanel(rootEl);

    panel.update({
      latest: null,
      cfg: DEFAULT_CFG,
      online: null,
      now: Date.parse('2026-06-01T12:00:10.000Z')
    });

    expect(rootEl.querySelector('.plant-updated').textContent).toBe('Sin lecturas');
    const svg = rootEl.querySelector('svg');
    expect(svg.classList.contains('mood-dormida')).toBe(true);
    expect(rootEl.classList.contains('mood-dormida')).toBe(true);
    expect(svg.classList.contains('breath')).toBe(false);
  });

  it('triggers breath only when receivedAt changes', () => {
    const now = Date.parse('2026-06-01T12:00:10.000Z');
    const panel = createPlantPanel(rootEl);
    const svg = rootEl.querySelector('svg');

    panel.update({
      latest: {
        temperatura: 24,
        humedad: 55,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:05.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now
    });
    expect(svg.classList.contains('breath')).toBe(true);

    svg.dispatchEvent(new Event('animationend'));
    expect(svg.classList.contains('breath')).toBe(false);

    panel.update({
      latest: {
        temperatura: 24,
        humedad: 55,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:05.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now: now + 1000
    });
    expect(svg.classList.contains('breath')).toBe(false);

    panel.update({
      latest: {
        temperatura: 25,
        humedad: 55,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:08.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now: now + 2000
    });
    expect(svg.classList.contains('breath')).toBe(true);
  });

  it('builds DOM once and keeps a single SVG across multiple updates', () => {
    const now = Date.parse('2026-06-01T12:00:10.000Z');
    const panel = createPlantPanel(rootEl);

    panel.update({
      latest: {
        temperatura: 22,
        humedad: 60,
        nivelAgua: 2,
        receivedAt: '2026-06-01T12:00:01.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now
    });
    panel.update({
      latest: {
        temperatura: 23,
        humedad: 62,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:06.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now: now + 1000
    });

    expect(rootEl.querySelectorAll('svg')).toHaveLength(1);
    expect(rootEl.querySelectorAll('.plant-speech')).toHaveLength(1);
    expect(rootEl.querySelectorAll('.plant-values')).toHaveLength(1);
  });

  it('escapes HTML-like temperatura without creating img elements', () => {
    const now = Date.parse('2026-06-01T12:00:10.000Z');
    const panel = createPlantPanel(rootEl);

    panel.update({
      latest: {
        temperatura: '<img src=x>',
        humedad: 50,
        nivelAgua: 3,
        receivedAt: '2026-06-01T12:00:05.000Z'
      },
      cfg: DEFAULT_CFG,
      online: true,
      now
    });

    expect(rootEl.querySelectorAll('img')).toHaveLength(0);
    expect(rootEl.querySelector('.value-temp').textContent).toBe('--');
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import { renderDayStrip, tempColor } from '../../src/ui/dayStrip.js';

const MS_PER_HOUR = 3_600_000;

describe('tempColor', () => {
  it('returns cool, warm, hot and null values as specified', () => {
    expect(tempColor(10)).toBe('#4a90d9');
    expect(tempColor(15)).toBe('#4a90d9');
    expect(tempColor(30, { alertTempMax: 30 })).toBe('#f0a030');
    expect(tempColor(31, { alertTempMax: 30 })).toBe('#d64541');
    expect(tempColor(null)).toBeNull();
    expect(tempColor(undefined)).toBeNull();
    expect(tempColor('22')).toBeNull();
  });

  it('interpolates linearly between 15 and alertTempMax', () => {
    const mid = tempColor(22.5, { alertTempMax: 30 });
    expect(mid).toMatch(/^#[0-9a-f]{6}$/);
    expect(mid).not.toBe('#4a90d9');
    expect(mid).not.toBe('#f0a030');
  });
});

describe('renderDayStrip', () => {
  let rootEl;
  const fixedNow = Date.UTC(2026, 5, 15, 14, 25, 0);
  const currentHourStart = Math.floor(fixedNow / MS_PER_HOUR) * MS_PER_HOUR;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('section');
    document.body.appendChild(rootEl);
  });

  it('renders 24 empty slots when hourly data is empty', () => {
    renderDayStrip(rootEl, [], {}, fixedNow);

    expect(rootEl.querySelector('.panel-title').textContent).toBe('Mi día, hora por hora');
    const slots = rootEl.querySelectorAll('button.hour-slot');
    expect(slots).toHaveLength(24);
    for (const slot of slots) {
      expect(slot.classList.contains('hour-empty')).toBe(true);
    }
  });

  it('places an item for the current hour only in the last slot with background color', () => {
    const item = {
      hour: new Date(currentHourStart).toISOString(),
      count: 12,
      temperatura: { avg: 24.5, min: 22.0, max: 27.0 },
      humedad: { avg: 60.0, min: 55.0, max: 65.0 },
      nivelAguaAvg: 3
    };

    renderDayStrip(rootEl, [item], { alertTempMax: 30 }, fixedNow);

    const slots = rootEl.querySelectorAll('button.hour-slot');
    expect(slots).toHaveLength(24);
    for (let i = 0; i < 23; i += 1) {
      expect(slots[i].classList.contains('hour-empty')).toBe(true);
    }
    const last = slots[23];
    expect(last.classList.contains('hour-empty')).toBe(false);
    const bar = last.querySelector('.hour-bar');
    expect(bar).not.toBeNull();
    expect(bar.style.backgroundColor).not.toBe('');
  });

  it('places an item from 23 hours ago in the first slot', () => {
    const item = {
      hour: new Date(currentHourStart - 23 * MS_PER_HOUR).toISOString(),
      count: 4,
      temperatura: { avg: 18.0, min: 17.0, max: 19.0 },
      humedad: { avg: 70.0, min: 68.0, max: 72.0 },
      nivelAguaAvg: 2
    };

    renderDayStrip(rootEl, [item], { alertTempMax: 30 }, fixedNow);

    const slots = rootEl.querySelectorAll('button.hour-slot');
    expect(slots[0].classList.contains('hour-empty')).toBe(false);
    expect(slots[0].querySelector('.hour-bar').style.backgroundColor).not.toBe('');
    expect(slots[23].classList.contains('hour-empty')).toBe(true);
  });

  it('ignores an item from 25 hours ago', () => {
    const item = {
      hour: new Date(currentHourStart - 25 * MS_PER_HOUR).toISOString(),
      count: 9,
      temperatura: { avg: 20.0, min: 19.0, max: 21.0 },
      humedad: { avg: 50.0, min: 48.0, max: 52.0 },
      nivelAguaAvg: 4
    };

    renderDayStrip(rootEl, [item], { alertTempMax: 30 }, fixedNow);

    const slots = rootEl.querySelectorAll('button.hour-slot');
    for (const slot of slots) {
      expect(slot.classList.contains('hour-empty')).toBe(true);
    }
  });

  it('shows detail with count and min/max on click and hides on second click', () => {
    const item = {
      hour: new Date(currentHourStart).toISOString(),
      count: 15,
      temperatura: { avg: 26.4, min: 24.1, max: 28.9 },
      humedad: { avg: 58.2, min: 52.0, max: 64.5 },
      nivelAguaAvg: 3
    };

    renderDayStrip(rootEl, [item], { alertTempMax: 30 }, fixedNow);

    const last = rootEl.querySelectorAll('button.hour-slot')[23];
    const detail = rootEl.querySelector('.hour-detail');
    expect(detail.hidden).toBe(true);

    last.click();
    expect(detail.hidden).toBe(false);
    expect(last.getAttribute('aria-pressed')).toBe('true');
    expect(detail.textContent).toContain('15');
    expect(detail.textContent).toContain('24.1');
    expect(detail.textContent).toContain('28.9');
    expect(detail.textContent).toContain('52.0');
    expect(detail.textContent).toContain('64.5');
    expect(detail.textContent).toContain('75 %');

    last.click();
    expect(detail.hidden).toBe(true);
    expect(last.getAttribute('aria-pressed')).toBe('false');
  });

  it('shows sin lecturas when clicking an empty slot', () => {
    renderDayStrip(rootEl, [], {}, fixedNow);

    const first = rootEl.querySelectorAll('button.hour-slot')[0];
    const detail = rootEl.querySelector('.hour-detail');
    first.click();

    expect(detail.hidden).toBe(false);
    expect(detail.textContent).toContain('sin lecturas');
  });

  it('does not duplicate title or slots on re-render', () => {
    renderDayStrip(rootEl, [], {}, fixedNow);
    renderDayStrip(rootEl, [], {}, fixedNow);

    expect(rootEl.querySelectorAll('.panel-title')).toHaveLength(1);
    expect(rootEl.querySelectorAll('.day-strip')).toHaveLength(1);
    expect(rootEl.querySelectorAll('button.hour-slot')).toHaveLength(24);
  });
});

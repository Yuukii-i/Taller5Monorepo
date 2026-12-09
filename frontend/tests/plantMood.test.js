import { describe, it, expect } from 'vitest';
import { MOODS, plantMood } from '../src/plantMood.js';

describe('plantMood', () => {
  const cfg = { alertTempMax: 30, alertWaterMinLevel: 1, onlineTtlSeconds: 30 };
  const baseMs = Date.UTC(2026, 10, 23, 12, 0, 0);
  const receivedAt = new Date(baseMs).toISOString();
  const freshNow = baseMs + 5_000;

  it('returns normal when temperature and water are within range', () => {
    const res = plantMood(
      { temperatura: 22, nivelAgua: 3, receivedAt },
      cfg,
      true,
      freshNow
    );
    expect(res).toEqual({ mood: 'normal', speech: 'Estoy bien, gracias' });
  });

  it('handles string temperature values and formats calor speech', () => {
    const res = plantMood(
      { temperatura: '35.20', nivelAgua: 3, receivedAt },
      cfg,
      true,
      freshNow
    );
    expect(res).toEqual({ mood: 'calor', speech: 'Tengo calor: 35.2 °C' });
  });

  it('treats temperature strictly greater than alertTempMax', () => {
    const res = plantMood(
      { temperatura: 30, nivelAgua: 3, receivedAt },
      cfg,
      true,
      freshNow
    );
    expect(res.mood).toBe('normal');
  });

  it('returns sed when water level is at or below alertWaterMinLevel', () => {
    expect(
      plantMood({ temperatura: 22, nivelAgua: 1, receivedAt }, cfg, true, freshNow)
    ).toEqual({ mood: 'sed', speech: 'Tengo sed: agua al 25 %' });

    expect(
      plantMood({ temperatura: 22, nivelAgua: 0, receivedAt }, cfg, true, freshNow)
    ).toEqual({ mood: 'sed', speech: 'Tengo sed: agua al 0 %' });

    expect(
      plantMood({ temperatura: 22, nivelAgua: '1', receivedAt }, cfg, true, freshNow)
    ).toEqual({ mood: 'sed', speech: 'Tengo sed: agua al 25 %' });
  });

  it('returns ambos when both hot and thirsty', () => {
    const res = plantMood(
      { temperatura: 35, nivelAgua: 0, receivedAt },
      cfg,
      true,
      freshNow
    );
    expect(res).toEqual({ mood: 'ambos', speech: 'Calor y sed: necesito ayuda' });
  });

  it('returns dormida without age when latest is null', () => {
    expect(plantMood(null, cfg, true, freshNow)).toEqual({
      mood: 'dormida',
      speech: 'Zzz... sin señal'
    });
  });

  it('returns dormida when online is false, but not when online is null', () => {
    expect(
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, false, freshNow).mood
    ).toBe('dormida');

    expect(
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, null, freshNow).mood
    ).toBe('normal');
  });

  it('detects stale readings and formats elapsed time in seconds or minutes', () => {
    expect(
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, true, baseMs + 31_000)
    ).toEqual({ mood: 'dormida', speech: 'Zzz... sin señal hace 31 s' });

    expect(
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, true, baseMs + 125_000)
    ).toEqual({ mood: 'dormida', speech: 'Zzz... sin señal hace 2 min' });

    expect(
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, true, baseMs + 30_000).mood
    ).toBe('normal');
  });

  it('ignores null or empty sensor values', () => {
    expect(
      plantMood({ temperatura: null, nivelAgua: 3, receivedAt }, cfg, true, freshNow).mood
    ).toBe('normal');

    expect(
      plantMood({ temperatura: '', nivelAgua: 3, receivedAt }, cfg, true, freshNow).mood
    ).toBe('normal');
  });

  it('falls back to default thresholds when cfg is null', () => {
    expect(
      plantMood({ temperatura: 31, nivelAgua: 3, receivedAt }, null, true, freshNow).mood
    ).toBe('calor');
  });

  it('exports frozen MOODS with all 5 mood identifiers', () => {
    expect(MOODS).toEqual(['normal', 'calor', 'sed', 'ambos', 'dormida']);
    expect(Object.isFrozen(MOODS)).toBe(true);

    const samples = [
      plantMood({ temperatura: 22, nivelAgua: 3, receivedAt }, cfg, true, freshNow),
      plantMood({ temperatura: 35, nivelAgua: 3, receivedAt }, cfg, true, freshNow),
      plantMood({ temperatura: 22, nivelAgua: 1, receivedAt }, cfg, true, freshNow),
      plantMood({ temperatura: 35, nivelAgua: 0, receivedAt }, cfg, true, freshNow),
      plantMood(null, cfg, true, freshNow)
    ];
    for (const sample of samples) {
      expect(MOODS).toContain(sample.mood);
    }
  });
});

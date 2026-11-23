import { describe, it, expect } from 'vitest';
import {
  formatNumber,
  formatTemp,
  formatHum,
  waterLabel,
  formatTime,
  timeAgo,
  readingStatus
} from '../src/format.js';

describe('format helpers', () => {
  it('formats numbers with dot decimal and handles invalid values', () => {
    expect(formatNumber(24.5)).toBe('24.50');
    expect(formatNumber(24.567, 1)).toBe('24.6');
    expect(formatNumber(null)).toBe('--');
    expect(formatNumber(undefined)).toBe('--');
    expect(formatNumber(NaN)).toBe('--');
  });

  it('formats temperature, humidity, and water level', () => {
    expect(formatTemp(24.5)).toBe('24.50 °C');
    expect(formatTemp(null)).toBe('--');
    expect(formatHum(60)).toBe('60.00 %');
    expect(formatHum(undefined)).toBe('--');
    expect(waterLabel(0)).toBe('0 %');
    expect(waterLabel(2)).toBe('50 %');
    expect(waterLabel(4)).toBe('100 %');
    expect(waterLabel(null)).toBe('--');
  });

  it('formats local time HH:MM:SS and relative timeAgo', () => {
    const sample = new Date(2026, 10, 23, 9, 5, 7);
    expect(formatTime(sample.toISOString())).toBe('09:05:07');
    expect(formatTime('invalid')).toBe('--');

    const now = Date.UTC(2026, 10, 23, 12, 0, 0);
    expect(timeAgo(new Date(now).toISOString(), now)).toBe('ahora');
    expect(timeAgo(new Date(now - 15_000).toISOString(), now)).toBe('hace 15 s');
    expect(timeAgo(new Date(now - 120_000).toISOString(), now)).toBe('hace 2 min');
    expect(timeAgo(new Date(now - 7_200_000).toISOString(), now)).toBe('hace 2 h');
  });

  it('computes readingStatus from thresholds', () => {
    const cfg = { alertTempMax: 30, alertWaterMinLevel: 1 };
    expect(readingStatus({ temperatura: 25, nivelAgua: 2 }, cfg)).toBe('ok');
    expect(readingStatus({ temperatura: 30, nivelAgua: 2 }, cfg)).toBe('ok');
    expect(readingStatus({ temperatura: 30.1, nivelAgua: 2 }, cfg)).toBe('alerta');
    expect(readingStatus({ temperatura: 25, nivelAgua: 1 }, cfg)).toBe('alerta');
    expect(readingStatus({ temperatura: 25, nivelAgua: 0 }, cfg)).toBe('alerta');
  });
});

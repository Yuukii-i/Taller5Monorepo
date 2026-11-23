import { describe, it, expect } from 'vitest';
import { createState, applyReading, applyAlert, setDevice } from '../src/state.js';

describe('state management', () => {
  it('initializes empty state and switches devices cleanly', () => {
    let state = createState();
    state = setDevice(state, 'esp32_1');
    state = applyReading(state, {
      deviceId: 'esp32_1',
      temperatura: 25,
      humedad: 50,
      nivelAgua: 3,
      receivedAt: '2026-11-23T01:00:00.000Z'
    });
    expect(state.latest).not.toBeNull();

    const switched = setDevice(state, 'esp32_2');
    expect(switched.deviceId).toBe('esp32_2');
    expect(switched.latest).toBeNull();
    expect(switched.recent).toEqual([]);
    expect(switched.chart).toEqual([]);
    expect(switched.alerts).toEqual([]);
  });

  it('ignores readings and alerts from other devices and preserves immutability', () => {
    const base = setDevice(createState(), 'esp32_1');
    const sameRef = applyReading(base, {
      deviceId: 'esp32_2',
      temperatura: 28,
      receivedAt: '2026-11-23T01:00:00.000Z'
    });
    expect(sameRef).toBe(base);

    const sameAlertRef = applyAlert(base, {
      deviceId: 'esp32_2',
      type: 'temp_high',
      createdAt: '2026-11-23T01:00:00.000Z'
    });
    expect(sameAlertRef).toBe(base);
  });

  it('maintains recent (newest-first, unique, max 10) and chart (oldest-first, max 50)', () => {
    let state = setDevice(createState(), 'esp32_1');
    for (let i = 1; i <= 55; i += 1) {
      state = applyReading(state, {
        deviceId: 'esp32_1',
        temperatura: 20 + i,
        receivedAt: `2026-11-23T01:00:${String(i).padStart(2, '0')}.000Z`
      });
    }

    // Duplicate receivedAt should not create duplicate entry
    state = applyReading(state, {
      deviceId: 'esp32_1',
      temperatura: 99,
      receivedAt: '2026-11-23T01:00:55.000Z'
    });

    expect(state.recent).toHaveLength(10);
    expect(state.recent[0].temperatura).toBe(99);
    expect(state.recent[9].receivedAt).toBe('2026-11-23T01:00:46.000Z');

    expect(state.chart).toHaveLength(50);
    expect(state.chart[0].receivedAt).toBe('2026-11-23T01:00:06.000Z');
    expect(state.chart[49].receivedAt).toBe('2026-11-23T01:00:55.000Z');
  });

  it('maintains alerts newest-first with max 20', () => {
    let state = setDevice(createState(), 'esp32_1');
    for (let i = 1; i <= 25; i += 1) {
      state = applyAlert(state, {
        deviceId: 'esp32_1',
        type: 'temp_high',
        value: 30 + i,
        createdAt: `2026-11-23T01:00:${String(i).padStart(2, '0')}.000Z`
      });
    }

    expect(state.alerts).toHaveLength(20);
    expect(state.alerts[0].value).toBe(55);
    expect(state.alerts[19].value).toBe(36);
  });
});

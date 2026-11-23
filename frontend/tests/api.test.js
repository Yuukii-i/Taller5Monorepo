import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApi } from '../src/api.js';

describe('createApi', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fetches devices, recent, hourly, alerts, and public config with base prefix', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, data: [] })
    }));
    const api = createApi({ fetchImpl, base: '/api' });

    await api.getDevices();
    await api.getRecent('esp32_1', 10);
    await api.getHourly('esp32_1', 24);
    await api.getAlerts('esp32_1', 20);
    await api.getPublicConfig();

    expect(fetchImpl.mock.calls.map((c) => c[0])).toEqual([
      '/api/devices',
      '/api/readings/recent?deviceId=esp32_1&limit=10',
      '/api/stats/hourly?deviceId=esp32_1&hours=24',
      '/api/alerts?deviceId=esp32_1&limit=20',
      '/api/config/public'
    ]);
  });

  it('returns null on 404 for getLatest', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 404,
      json: async () => ({ ok: false })
    }));
    const api = createApi({ fetchImpl });

    const res = await api.getLatest('esp32_1');
    expect(res).toBeNull();
  });

  it('throws an Error with status on non-ok response', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => ({ ok: false })
    }));
    const api = createApi({ fetchImpl });

    await expect(api.getDevices()).rejects.toMatchObject({
      message: 'HTTP 500',
      status: 500
    });
  });

  it('aborts request after 8 s timeout', async () => {
    vi.useFakeTimers();
    const fetchImpl = vi.fn((_url, { signal }) => {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new Error('Aborted'));
        });
      });
    });
    const api = createApi({ fetchImpl });

    const promise = api.getPublicConfig();
    const expectation = expect(promise).rejects.toThrow('Aborted');
    await vi.advanceTimersByTimeAsync(8000);
    await expectation;
  });
});

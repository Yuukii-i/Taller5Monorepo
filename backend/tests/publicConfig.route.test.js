import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /config/public', () => {
  it('returns 200 with public configuration thresholds and TTL', async () => {
    const publicConfig = {
      alertTempMax: 30,
      alertWaterMinLevel: 1,
      onlineTtlSeconds: 30
    };
    const app = createApp({ publicConfig });

    const res = await request(app).get('/config/public');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      data: publicConfig
    });
  });

  it('returns 500 when publicConfig dependency is missing', async () => {
    const app = createApp({});

    const res = await request(app).get('/config/public');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      ok: false,
      error: 'internal_error'
    });
  });
});

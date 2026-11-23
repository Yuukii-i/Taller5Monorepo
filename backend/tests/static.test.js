import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('static frontend serving', () => {
  const tempDirs = [];

  function makeTempDir() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'taller5-static-'));
    tempDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    while (tempDirs.length > 0) {
      fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
    }
  });

  it('serves index.html with no-cache and /assets/* with immutable cache headers', async () => {
    const staticDir = makeTempDir();
    fs.writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><html><body>Panel</body></html>');
    fs.mkdirSync(path.join(staticDir, 'assets'));
    fs.writeFileSync(path.join(staticDir, 'assets', 'app.js'), 'console.log("ok");');

    const ingestService = {
      ingest: vi.fn().mockResolvedValue({
        reading: {
          deviceId: 'esp32_1',
          temperatura: 24.5,
          humedad: 60,
          nivelAgua: 3,
          receivedAt: new Date().toISOString()
        },
        alerts: []
      })
    };

    const app = createApp({ ingestService, staticDir });

    const indexRes = await request(app).get('/');
    expect(indexRes.status).toBe(200);
    expect(indexRes.headers['content-type']).toMatch(/html/);
    expect(indexRes.headers['cache-control']).toBe('no-cache');
    expect(indexRes.text).toContain('Panel');

    const assetRes = await request(app).get('/assets/app.js');
    expect(assetRes.status).toBe(200);
    expect(assetRes.headers['cache-control']).toBe('public, max-age=31536000, immutable');

    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['content-type']).toMatch(/json/);
    expect(healthRes.body.status).toBe('ok');

    const ingestRes = await request(app)
      .post('/sensor-data')
      .send({ deviceId: 'esp32_1', temperatura: 24.5, humedad: 60, nivelAgua: 3 });
    expect(ingestRes.status).toBe(201);
    expect(ingestRes.body.ok).toBe(true);
    expect(ingestService.ingest).toHaveBeenCalledTimes(1);

    const notFoundRes = await request(app).get('/ruta-inexistente');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.headers['content-type']).toMatch(/json/);
    expect(notFoundRes.body).toEqual({ ok: false, error: 'not_found' });
  });

  it('returns JSON 404 for GET / when staticDir is missing or lacks index.html', async () => {
    const missingDir = path.join(os.tmpdir(), `taller5-missing-${Date.now()}`);
    const appMissing = createApp({ staticDir: missingDir });
    const resMissing = await request(appMissing).get('/');
    expect(resMissing.status).toBe(404);
    expect(resMissing.body).toEqual({ ok: false, error: 'not_found' });

    const emptyDir = makeTempDir();
    const appEmpty = createApp({ staticDir: emptyDir });
    const resEmpty = await request(appEmpty).get('/');
    expect(resEmpty.status).toBe(404);
    expect(resEmpty.body).toEqual({ ok: false, error: 'not_found' });
  });
});

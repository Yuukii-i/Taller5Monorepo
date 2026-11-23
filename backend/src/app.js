import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { lenientJsonBody } from './middleware/lenientJson.js';
import { createSensorDataRouter } from './routes/sensorData.js';
import { createQueryRouter } from './routes/queries.js';
import { createAlertsRouter } from './routes/alerts.js';
import { createPublicConfigRouter } from './routes/publicConfig.js';

export function createApp({
  ingestService,
  readingsRepo,
  liveState,
  health,
  alertsRepo,
  liveHub,
  publicConfig,
  onlineTtlSeconds,
  staticDir
} = {}) {
  const app = express();

  app.post('/sensor-data', lenientJsonBody());

  // Error middleware for malformed JSON or payload errors
  app.use((err, req, res, next) => {
    if (
      err &&
      (err.status === 413 || err.statusCode === 413 || err.type === 'entity.too.large')
    ) {
      return res.status(413).json({
        ok: false,
        errors: [{ field: 'body', message: 'payload too large' }]
      });
    }
    if (
      err &&
      (err.type === 'entity.parse.failed' ||
        (err instanceof SyntaxError && (err.status === 400 || err.statusCode === 400)))
    ) {
      return res.status(400).json({
        ok: false,
        errors: [{ field: 'body', message: 'invalid JSON' }]
      });
    }
    next(err);
  });

  app.use(createQueryRouter({ readingsRepo, liveState, health, liveHub, onlineTtlSeconds }));
  app.use(createSensorDataRouter({ ingestService }));
  app.use(createAlertsRouter({ alertsRepo }));
  app.use(createPublicConfigRouter({ publicConfig }));

  if (staticDir && fs.existsSync(staticDir)) {
    const resolvedStaticDir = path.resolve(staticDir);
    const indexPath = path.join(resolvedStaticDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      app.use(
        express.static(resolvedStaticDir, {
          setHeaders(res, filePath) {
            const rel = path.relative(resolvedStaticDir, filePath);
            if (rel === 'index.html') {
              res.setHeader('Cache-Control', 'no-cache');
            } else if (rel.split(path.sep)[0] === 'assets') {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
          }
        })
      );
    }
  }

  app.use((req, res) => {
    res.status(404).json({ ok: false, error: 'not_found' });
  });

  return app;
}

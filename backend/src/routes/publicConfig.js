import { Router } from 'express';

/**
 * Creates the router exposing public dashboard configuration.
 *
 * @param {Object} dependencies
 * @param {Object} dependencies.publicConfig
 * @returns {Router}
 */
export function createPublicConfigRouter({ publicConfig } = {}) {
  const router = Router();

  router.get('/config/public', (req, res) => {
    if (
      !publicConfig ||
      publicConfig.alertTempMax === undefined ||
      publicConfig.alertWaterMinLevel === undefined ||
      publicConfig.onlineTtlSeconds === undefined
    ) {
      return res.status(500).json({ ok: false, error: 'internal_error' });
    }

    return res.status(200).json({
      ok: true,
      data: {
        alertTempMax: publicConfig.alertTempMax,
        alertWaterMinLevel: publicConfig.alertWaterMinLevel,
        onlineTtlSeconds: publicConfig.onlineTtlSeconds
      }
    });
  });

  return router;
}

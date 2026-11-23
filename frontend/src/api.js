const REQUEST_TIMEOUT_MS = 8000;

/**
 * Creates a REST API client for the monitoring backend.
 *
 * @param {Object} [options]
 * @param {Function} [options.fetchImpl=fetch]
 * @param {string} [options.base='']
 * @returns {Object}
 */
export function createApi({ fetchImpl = fetch, base = '' } = {}) {
  async function requestJson(path, { allow404 = false } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetchImpl(`${base}${path}`, { signal: controller.signal });
      if (allow404 && res.status === 404) {
        return null;
      }
      if (!res.ok) {
        const err = new Error(`HTTP ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function buildQuery(params) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value));
      }
    }
    const qs = search.toString();
    return qs ? `?${qs}` : '';
  }

  return {
    getDevices() {
      return requestJson('/devices');
    },
    getLatest(id) {
      return requestJson(`/readings/latest${buildQuery({ deviceId: id })}`, { allow404: true });
    },
    getRecent(id, limit) {
      return requestJson(`/readings/recent${buildQuery({ deviceId: id, limit })}`);
    },
    getHourly(id, hours) {
      return requestJson(`/stats/hourly${buildQuery({ deviceId: id, hours })}`);
    },
    getAlerts(id, limit) {
      return requestJson(`/alerts${buildQuery({ deviceId: id, limit })}`);
    },
    getPublicConfig() {
      return requestJson('/config/public');
    }
  };
}

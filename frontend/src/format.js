/**
 * Formats a numeric value using dot decimal separator.
 *
 * @param {*} value
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === '') {
    return '--';
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '--';
  }
  return num.toFixed(decimals);
}

export function formatTemp(value) {
  const num = formatNumber(value, 2);
  return num === '--' ? '--' : `${num} °C`;
}

export function formatHum(value) {
  const num = formatNumber(value, 2);
  return num === '--' ? '--' : `${num} %`;
}

export function waterLabel(nivel) {
  if (nivel === null || nivel === undefined || nivel === '') {
    return '--';
  }
  const num = Number(nivel);
  if (!Number.isFinite(num)) {
    return '--';
  }
  const clamped = Math.max(0, Math.min(4, num));
  return `${Math.round((clamped / 4) * 100)} %`;
}

export function formatTime(iso) {
  if (!iso) {
    return '--';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function timeAgo(iso, now = Date.now()) {
  if (!iso) {
    return '--';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '--';
  }
  const diffSec = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (diffSec < 1) {
    return 'ahora';
  }
  if (diffSec < 60) {
    return `hace ${diffSec} s`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `hace ${diffMin} min`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `hace ${diffHours} h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `hace ${diffDays} d`;
}

export function readingStatus(reading, cfg) {
  if (!reading || !cfg) {
    return 'ok';
  }
  const tempAlert =
    typeof cfg.alertTempMax === 'number' &&
    typeof reading.temperatura === 'number' &&
    reading.temperatura > cfg.alertTempMax;
  const waterAlert =
    typeof cfg.alertWaterMinLevel === 'number' &&
    typeof reading.nivelAgua === 'number' &&
    reading.nivelAgua <= cfg.alertWaterMinLevel;

  return tempAlert || waterAlert ? 'alerta' : 'ok';
}

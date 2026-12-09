import { formatNumber } from './format.js';

export const MOODS = Object.freeze(['normal', 'calor', 'sed', 'ambos', 'dormida']);

const DEFAULT_CFG = {
  alertTempMax: 30,
  alertWaterMinLevel: 1,
  onlineTtlSeconds: 30
};

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function formatSleepSpeech(ageMs) {
  const seconds = Math.max(0, Math.floor(ageMs / 1000));
  const age = seconds < 60 ? `${seconds} s` : `${Math.floor(seconds / 60)} min`;
  return `Zzz... sin señal hace ${age}`;
}

/**
 * Computes the plant mood and speech line from the latest sensor reading.
 *
 * @param {object|null|undefined} latest
 * @param {object|null|undefined} cfg
 * @param {boolean|null|undefined} online
 * @param {number} [now=Date.now()]
 * @returns {{ mood: string, speech: string }}
 */
export function plantMood(latest, cfg, online, now = Date.now()) {
  if (!latest) {
    return { mood: 'dormida', speech: 'Zzz... sin señal' };
  }

  const alertTempMax = toFiniteNumber(cfg?.alertTempMax) ?? DEFAULT_CFG.alertTempMax;
  const alertWaterMinLevel = toFiniteNumber(cfg?.alertWaterMinLevel) ?? DEFAULT_CFG.alertWaterMinLevel;
  const onlineTtlSeconds = toFiniteNumber(cfg?.onlineTtlSeconds) ?? DEFAULT_CFG.onlineTtlSeconds;

  const receivedMs = latest.receivedAt ? Date.parse(latest.receivedAt) : NaN;
  if (!Number.isFinite(receivedMs)) {
    return { mood: 'dormida', speech: 'Zzz... sin señal' };
  }

  const ageMs = now - receivedMs;
  if (online === false || ageMs > onlineTtlSeconds * 1000) {
    return { mood: 'dormida', speech: formatSleepSpeech(ageMs) };
  }

  const temp = toFiniteNumber(latest.temperatura);
  const water = toFiniteNumber(latest.nivelAgua);

  const hot = temp !== null && temp > alertTempMax;
  const thirsty = water !== null && water <= alertWaterMinLevel;

  if (hot && thirsty) {
    return { mood: 'ambos', speech: 'Calor y sed: necesito ayuda' };
  }
  if (hot) {
    return { mood: 'calor', speech: `Tengo calor: ${formatNumber(temp, 1)} °C` };
  }
  if (thirsty) {
    return { mood: 'sed', speech: `Tengo sed: agua al ${water * 25} %` };
  }

  return { mood: 'normal', speech: 'Estoy bien, gracias' };
}

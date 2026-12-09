import './styles.css';
import { createApi } from './api.js';
import { createState, setDevice, applyReading, applyAlert } from './state.js';
import { createLiveFeed } from './live.js';
import { renderHeader } from './ui/header.js';
import { createPlantPanel } from './ui/plantPanel.js';
import { renderChart } from './ui/chart.js';
import { renderLeaves } from './ui/leaves.js';
import { renderDayStrip } from './ui/dayStrip.js';
import { renderStory, renderAlertBanner } from './ui/alerts.js';

const DEFAULT_CONFIG = {
  alertTempMax: 30,
  alertWaterMinLevel: 1,
  onlineTtlSeconds: 30
};

const HOURLY_REFRESH_MS = 60_000;
const DEVICES_REFRESH_MS = 10_000;
const ALERT_BANNER_MS = 10_000;

function pickPreferredDevice(devices) {
  if (!Array.isArray(devices) || devices.length === 0) {
    return null;
  }
  const preferred = devices.find((d) => d.deviceId === 'esp32_1');
  return preferred ? preferred.deviceId : devices[0].deviceId;
}

function buildLiveUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/live`;
}

function startDashboard() {
  const api = createApi();
  let state = createState();
  let cfg = { ...DEFAULT_CONFIG };
  let devices = [];
  let connectionStatus = 'conectando';
  let bannerTimer = null;

  const headerEl = document.getElementById('dashboard-header');
  const bannerEl = document.getElementById('alert-banner');
  const errorEl = document.getElementById('error-notice');
  const emptyDeviceEl = document.getElementById('empty-device-notice');
  const plantPanel = createPlantPanel(document.getElementById('plant-panel'));
  const chartEl = document.getElementById('chart-section');
  const recentEl = document.getElementById('recent-section');
  const hourlyEl = document.getElementById('hourly-section');
  const alertsEl = document.getElementById('alerts-section');

  function showError(message) {
    if (!message) {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
      return;
    }
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }

  function showBanner(alert) {
    if (bannerTimer !== null) {
      clearTimeout(bannerTimer);
      bannerTimer = null;
    }
    renderAlertBanner(bannerEl, alert);
    if (alert) {
      bannerTimer = setTimeout(() => {
        bannerTimer = null;
        renderAlertBanner(bannerEl, null);
      }, ALERT_BANNER_MS);
    }
  }

  function currentOnline() {
    const active = devices.find((d) => d.deviceId === state.deviceId);
    return active ? Boolean(active.online) : null;
  }

  function renderHeaderSection() {
    renderHeader(
      headerEl,
      {
        devices,
        selectedDeviceId: state.deviceId,
        connectionStatus,
        online: currentOnline()
      },
      { onDeviceChange: handleDeviceChange }
    );
  }

  function renderDataSections() {
    if (!state.deviceId) {
      emptyDeviceEl.textContent = 'Esperando datos del dispositivo';
      emptyDeviceEl.classList.remove('hidden');
    } else {
      emptyDeviceEl.classList.add('hidden');
    }

    plantPanel.update({ latest: state.latest, cfg, online: currentOnline() });
    renderChart(chartEl, state.chart, cfg);
    renderLeaves(recentEl, state.recent, cfg);
    renderDayStrip(hourlyEl, state.hourly, cfg);
    renderStory(alertsEl, state.alerts);
  }

  function renderAll() {
    renderHeaderSection();
    renderDataSections();
  }

  function applySnapshot(targetId, { latestRes, recentRes, alertsRes }) {
    if (state.deviceId !== targetId) {
      return;
    }
    const recentList = Array.isArray(recentRes?.data) ? [...recentRes.data].reverse() : [];
    for (const reading of recentList) {
      state = applyReading(state, reading);
    }
    if (latestRes?.data) {
      state = applyReading(state, latestRes.data);
    }
    const alertList = Array.isArray(alertsRes?.data) ? [...alertsRes.data].reverse() : [];
    for (const alert of alertList) {
      state = applyAlert(state, alert);
    }
  }

  async function syncSnapshot(targetId) {
    if (!targetId) {
      return;
    }
    const [latestRes, recentRes, alertsRes] = await Promise.all([
      api.getLatest(targetId),
      api.getRecent(targetId, 50),
      api.getAlerts(targetId, 20)
    ]);
    applySnapshot(targetId, { latestRes, recentRes, alertsRes });
    renderDataSections();
  }

  async function refreshHourly(targetId) {
    if (!targetId) {
      return;
    }
    try {
      const hourlyRes = await api.getHourly(targetId, 24);
      if (state.deviceId !== targetId) {
        return;
      }
      state = {
        ...state,
        hourly: Array.isArray(hourlyRes?.data) ? hourlyRes.data : []
      };
      renderDayStrip(hourlyEl, state.hourly, cfg);
    } catch {
      showError('No se pudo actualizar el promedio por hora.');
    }
  }

  async function loadDeviceInitial(targetId) {
    if (!targetId) {
      renderAll();
      return;
    }
    showError('');
    try {
      const [latestRes, recentRes, hourlyRes, alertsRes] = await Promise.all([
        api.getLatest(targetId),
        api.getRecent(targetId, 50),
        api.getHourly(targetId, 24),
        api.getAlerts(targetId, 20)
      ]);
      if (state.deviceId !== targetId) {
        return;
      }
      applySnapshot(targetId, { latestRes, recentRes, alertsRes });
      state = {
        ...state,
        hourly: Array.isArray(hourlyRes?.data) ? hourlyRes.data : []
      };
    } catch {
      showError('Error al cargar los datos iniciales del dispositivo.');
    }
    renderAll();
  }

  async function handleDeviceChange(nextId) {
    if (!nextId || nextId === state.deviceId) {
      return;
    }
    state = setDevice(state, nextId);
    showBanner(null);
    renderAll();
    await loadDeviceInitial(nextId);
  }

  async function refreshDevices() {
    try {
      const res = await api.getDevices();
      devices = Array.isArray(res?.devices) ? res.devices : [];
      if (!state.deviceId && devices.length > 0) {
        const picked = pickPreferredDevice(devices);
        state = setDevice(state, picked);
        await loadDeviceInitial(picked);
        return;
      }
      renderHeaderSection();
      plantPanel.update({ latest: state.latest, cfg, online: currentOnline() });
    } catch {
      // Keep current device list if refresh fails
    }
  }

  async function init() {
    renderAll();

    const [cfgResult, devicesResult] = await Promise.allSettled([
      api.getPublicConfig(),
      api.getDevices()
    ]);

    if (cfgResult.status === 'fulfilled' && cfgResult.value?.data) {
      cfg = { ...DEFAULT_CONFIG, ...cfgResult.value.data };
    } else {
      showError('No se pudo cargar la configuración pública; usando valores predeterminados.');
    }

    if (devicesResult.status === 'fulfilled') {
      devices = Array.isArray(devicesResult.value?.devices) ? devicesResult.value.devices : [];
    } else {
      showError('No se pudo obtener la lista de dispositivos.');
    }

    const initialId = pickPreferredDevice(devices);
    state = setDevice(state, initialId);
    await loadDeviceInitial(initialId);

    createLiveFeed({
      url: buildLiveUrl(),
      onStatus(status) {
        connectionStatus = status;
        renderHeaderSection();
      },
      onMessage(msg) {
        if (!msg || typeof msg !== 'object') {
          return;
        }
        if (msg.type === 'reading' && msg.data) {
          state = applyReading(state, msg.data);
          plantPanel.update({ latest: state.latest, cfg, online: currentOnline() });
          renderChart(chartEl, state.chart, cfg);
          renderLeaves(recentEl, state.recent, cfg);
        } else if (msg.type === 'alert' && msg.data) {
          state = applyAlert(state, msg.data);
          renderStory(alertsEl, state.alerts);
          if (state.deviceId === null || msg.data.deviceId === state.deviceId) {
            showBanner(msg.data);
            plantPanel.update({ latest: state.latest, cfg, online: currentOnline() });
          }
        }
      },
      async poll() {
        if (!state.deviceId) {
          await refreshDevices();
          return;
        }
        await syncSnapshot(state.deviceId);
        showError('');
      },
      onReconnect() {
        if (!state.deviceId) {
          return;
        }
        syncSnapshot(state.deviceId).catch(() => {
          showError('No se pudo resincronizar tras la reconexión.');
        });
      }
    });

    setInterval(() => {
      if (state.deviceId) {
        refreshHourly(state.deviceId);
      }
    }, HOURLY_REFRESH_MS);

    setInterval(() => {
      refreshDevices();
    }, DEVICES_REFRESH_MS);

    setInterval(() => {
      plantPanel.update({ latest: state.latest, cfg, online: currentOnline() });
    }, 1000);
  }

  init();
}

startDashboard();

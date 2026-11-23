const MAX_RECENT = 10;
const MAX_CHART = 50;
const MAX_ALERTS = 20;

export function createState() {
  return {
    deviceId: null,
    latest: null,
    recent: [],
    chart: [],
    hourly: [],
    alerts: []
  };
}

export function setDevice(state, id) {
  return {
    ...createState(),
    deviceId: id ?? null
  };
}

export function applyReading(state, reading) {
  if (!reading) {
    return state;
  }
  if (state.deviceId !== null && reading.deviceId !== state.deviceId) {
    return state;
  }

  const recent = [
    reading,
    ...state.recent.filter((item) => item.receivedAt !== reading.receivedAt)
  ].slice(0, MAX_RECENT);

  const withoutDuplicate = state.chart.filter(
    (item) => item.receivedAt !== reading.receivedAt
  );
  const chart = [...withoutDuplicate, reading].slice(-MAX_CHART);

  return {
    ...state,
    latest: reading,
    recent,
    chart
  };
}

export function applyAlert(state, alert) {
  if (!alert) {
    return state;
  }
  if (state.deviceId !== null && alert.deviceId !== state.deviceId) {
    return state;
  }

  const key = (a) => `${a.createdAt ?? ''}|${a.type ?? ''}|${a.deviceId ?? ''}`;
  const targetKey = key(alert);
  const alerts = [
    alert,
    ...state.alerts.filter((item) => key(item) !== targetKey)
  ].slice(0, MAX_ALERTS);

  return {
    ...state,
    alerts
  };
}

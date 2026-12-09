const CONNECTION_LABELS = {
  conectando: 'Conectando...',
  en_vivo: 'En vivo',
  consultando: 'Consultando',
  sin_conexion: 'Sin conexión'
};

/**
 * Renders the dashboard header with device selector, connection indicator, and online badge.
 *
 * @param {HTMLElement} rootEl
 * @param {Object} data
 * @param {Array<{deviceId: string, online?: boolean}>} [data.devices]
 * @param {string|null} [data.selectedDeviceId]
 * @param {string} [data.connectionStatus]
 * @param {boolean|null} [data.online]
 * @param {Object} [options]
 * @param {Function} [options.onDeviceChange]
 */
export function renderHeader(rootEl, data = {}, options = {}) {
  const {
    devices = [],
    selectedDeviceId = null,
    connectionStatus = 'conectando',
    online = null
  } = data;

  let titleEl = rootEl.querySelector('.header-title');
  let subtitleEl = rootEl.querySelector('.header-subtitle');
  let selectEl = rootEl.querySelector('.device-select');
  let connEl = rootEl.querySelector('.connection-pill');
  let onlineEl = rootEl.querySelector('.online-pill');

  rootEl.classList.add('wood-header');

  if (!titleEl || !subtitleEl || !selectEl || !connEl || !onlineEl) {
    rootEl.textContent = '';

    const brandEl = document.createElement('div');
    brandEl.className = 'header-brand';

    titleEl = document.createElement('h1');
    titleEl.className = 'header-title';
    titleEl.textContent = 'Maceta viva';

    subtitleEl = document.createElement('p');
    subtitleEl.className = 'header-subtitle';
    subtitleEl.textContent = 'Monitoreo IoT - Taller 5';

    brandEl.append(titleEl, subtitleEl);

    const controlsEl = document.createElement('div');
    controlsEl.className = 'header-controls';

    const woodLabelEl = document.createElement('div');
    woodLabelEl.className = 'wood-label';

    const labelEl = document.createElement('label');
    labelEl.className = 'device-label';
    labelEl.setAttribute('for', 'device-selector');
    labelEl.textContent = 'Dispositivo:';

    selectEl = document.createElement('select');
    selectEl.id = 'device-selector';
    selectEl.className = 'device-select';
    selectEl.addEventListener('change', (event) => {
      rootEl._onDeviceChange?.(event.target.value);
    });

    woodLabelEl.append(labelEl, selectEl);

    connEl = document.createElement('span');
    connEl.className = 'pill connection-pill';

    onlineEl = document.createElement('span');
    onlineEl.className = 'pill online-pill';

    controlsEl.append(woodLabelEl, connEl, onlineEl);
    rootEl.append(brandEl, controlsEl);
  }

  rootEl._onDeviceChange = options.onDeviceChange;

  selectEl.textContent = '';
  if (devices.length === 0) {
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = 'Sin dispositivos';
    selectEl.appendChild(emptyOpt);
    selectEl.disabled = true;
  } else {
    selectEl.disabled = false;
    for (const dev of devices) {
      const opt = document.createElement('option');
      opt.value = dev.deviceId;
      opt.textContent = dev.deviceId;
      if (dev.deviceId === selectedDeviceId) {
        opt.selected = true;
      }
      selectEl.appendChild(opt);
    }
  }

  const statusKey = CONNECTION_LABELS[connectionStatus] ? connectionStatus : 'conectando';
  connEl.className = `pill connection-pill conn-${statusKey}`;
  connEl.textContent = CONNECTION_LABELS[statusKey];

  if (online === true) {
    onlineEl.className = 'pill online-pill badge-online';
    onlineEl.textContent = 'En línea';
  } else if (online === false) {
    onlineEl.className = 'pill online-pill badge-offline';
    onlineEl.textContent = 'Fuera de línea';
  } else {
    onlineEl.className = 'pill online-pill badge-offline';
    onlineEl.textContent = 'Sin estado';
  }
}

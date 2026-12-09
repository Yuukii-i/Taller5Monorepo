import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHeader } from '../../src/ui/header.js';

describe('renderHeader', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('header');
    document.body.appendChild(rootEl);
  });

  it('renders empty device state and default connection/online badges', () => {
    renderHeader(rootEl, { devices: [] });

    expect(rootEl.classList.contains('wood-header')).toBe(true);
    expect(rootEl.querySelector('.header-title').textContent).toBe('Maceta viva');
    expect(rootEl.querySelector('.header-subtitle').textContent).toBe('Monitoreo IoT - Taller 5');
    expect(rootEl.querySelector('.wood-label')).not.toBeNull();
    const select = rootEl.querySelector('.device-select');
    expect(select.disabled).toBe(true);
    expect(select.options).toHaveLength(1);
    expect(select.options[0].textContent).toBe('Sin dispositivos');

    const conn = rootEl.querySelector('.connection-pill');
    expect(conn.textContent).toBe('Conectando...');
    expect(conn.classList.contains('conn-conectando')).toBe(true);

    const online = rootEl.querySelector('.online-pill');
    expect(online.textContent).toBe('Sin estado');
    expect(online.classList.contains('badge-offline')).toBe(true);
  });

  it('populates devices, marks selected device, and updates status badges', () => {
    renderHeader(rootEl, {
      devices: [
        { deviceId: 'esp32_1', online: true },
        { deviceId: 'esp32_2', online: false }
      ],
      selectedDeviceId: 'esp32_2',
      connectionStatus: 'en_vivo',
      online: true
    });

    const select = rootEl.querySelector('.device-select');
    expect(select.disabled).toBe(false);
    expect(select.options).toHaveLength(2);
    expect(select.value).toBe('esp32_2');
    expect(select.options[1].selected).toBe(true);

    const conn = rootEl.querySelector('.connection-pill');
    expect(conn.textContent).toBe('En vivo');
    expect(conn.classList.contains('conn-en_vivo')).toBe(true);

    const online = rootEl.querySelector('.online-pill');
    expect(online.textContent).toBe('En línea');
    expect(online.classList.contains('badge-online')).toBe(true);

    renderHeader(rootEl, {
      devices: [{ deviceId: 'esp32_1', online: false }],
      selectedDeviceId: 'esp32_1',
      connectionStatus: 'sin_conexion',
      online: false
    });
    expect(conn.textContent).toBe('Sin conexión');
    expect(conn.classList.contains('conn-sin_conexion')).toBe(true);
    expect(online.textContent).toBe('Fuera de línea');
    expect(online.classList.contains('badge-offline')).toBe(true);
  });

  it('calls onDeviceChange when selection changes', () => {
    const onDeviceChange = vi.fn();
    renderHeader(
      rootEl,
      {
        devices: [{ deviceId: 'esp32_1' }, { deviceId: 'esp32_2' }],
        selectedDeviceId: 'esp32_1'
      },
      { onDeviceChange }
    );

    const select = rootEl.querySelector('.device-select');
    select.value = 'esp32_2';
    select.dispatchEvent(new Event('change'));

    expect(onDeviceChange).toHaveBeenCalledTimes(1);
    expect(onDeviceChange).toHaveBeenCalledWith('esp32_2');
  });

  it('renders HTML-like deviceId as plain text without creating elements', () => {
    const maliciousId = '<img src=x onerror=alert(1)>';
    renderHeader(rootEl, {
      devices: [{ deviceId: maliciousId, online: true }],
      selectedDeviceId: maliciousId
    });

    const select = rootEl.querySelector('.device-select');
    expect(select.options[0].textContent).toBe(maliciousId);
    expect(rootEl.querySelectorAll('img')).toHaveLength(0);
  });
});

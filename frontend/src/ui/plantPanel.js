import { formatTemp, formatHum, waterLabel, timeAgo } from '../format.js';
import { plantMood } from '../plantMood.js';
import { createPlant } from './plant.js';

function createValueItem(labelText, valueClass) {
  const item = document.createElement('div');
  item.className = 'plant-value-item';

  const label = document.createElement('span');
  label.className = 'plant-value-label';
  label.textContent = labelText;

  const value = document.createElement('span');
  value.className = `plant-value-number ${valueClass}`;
  value.textContent = '--';

  item.append(label, value);
  return { item, value };
}

/**
 * Creates the plant status panel with SVG plant, speech bubble, sensor values, and timestamp.
 *
 * @param {HTMLElement} rootEl
 * @returns {{ update: (params?: { latest?: Object|null, cfg?: Object|null, online?: boolean|null, now?: number }) => void }}
 */
export function createPlantPanel(rootEl) {
  rootEl.textContent = '';
  rootEl.classList.add('plant-panel');

  const stageEl = document.createElement('div');
  stageEl.className = 'plant-stage';
  const plant = createPlant(stageEl);

  const speechEl = document.createElement('div');
  speechEl.className = 'plant-speech';

  const valuesEl = document.createElement('div');
  valuesEl.className = 'plant-values';

  const tempItem = createValueItem('Temperatura', 'value-temp');
  const humItem = createValueItem('Humedad', 'value-hum');
  const waterItem = createValueItem('Agua', 'value-water');
  valuesEl.append(tempItem.item, humItem.item, waterItem.item);

  const updatedEl = document.createElement('div');
  updatedEl.className = 'plant-updated';
  updatedEl.textContent = 'Sin lecturas';

  rootEl.append(stageEl, speechEl, valuesEl, updatedEl);

  let lastReceivedAt = null;

  function update({ latest = null, cfg = null, online = null, now = Date.now() } = {}) {
    const { mood, speech } = plantMood(latest, cfg, online, now);

    for (const cls of [...rootEl.classList]) {
      if (cls.startsWith('mood-')) {
        rootEl.classList.remove(cls);
      }
    }
    rootEl.classList.add(`mood-${mood}`);

    speechEl.textContent = speech;
    tempItem.value.textContent = formatTemp(latest?.temperatura);
    humItem.value.textContent = formatHum(latest?.humedad);
    waterItem.value.textContent = waterLabel(latest?.nivelAgua);
    updatedEl.textContent = latest ? `Última lectura ${timeAgo(latest.receivedAt, now)}` : 'Sin lecturas';

    plant.update({
      mood,
      temperatura: latest?.temperatura ?? null,
      humedad: latest?.humedad ?? null,
      nivelAgua: latest?.nivelAgua ?? null
    });

    const currentReceivedAt = latest?.receivedAt ?? null;
    if (currentReceivedAt !== null && currentReceivedAt !== lastReceivedAt) {
      plant.breathe();
    }
    lastReceivedAt = currentReceivedAt;
  }

  return { update };
}

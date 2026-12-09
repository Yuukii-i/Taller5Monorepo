import { MOODS } from '../plantMood.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VALID_MOODS = new Set(MOODS);

export const WATER_MAX_H = 80;
export const THERMO_MAX_H = 58;

const WATER_BOTTOM_Y = 228;
const THERMO_BOTTOM_Y = 170;

let clipIdCounter = 0;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function setBarHeight(rect, bottomY, height) {
  rect.setAttribute('y', String(bottomY - height));
  rect.setAttribute('height', String(height));
}

/**
 * Creates the interactive plant SVG component inside rootEl.
 *
 * @param {HTMLElement} rootEl
 * @returns {{ svg: SVGSVGElement, update: (view?: Object) => void, breathe: () => void }}
 */
export function createPlant(rootEl) {
  clipIdCounter += 1;
  const clipId = `pot-inner-clip-${clipIdCounter}`;

  const svg = svgEl('svg', {
    viewBox: '0 0 200 260',
    role: 'img',
    class: 'plant',
    'aria-label': 'Planta: normal'
  });

  const swayGroup = svgEl('g', { class: 'plant-sway' });

  const stem = svgEl('path', {
    class: 'plant-stem',
    d: 'M100 132 V62',
    stroke: '#3f7d3a',
    'stroke-width': 5,
    'stroke-linecap': 'round',
    fill: 'none'
  });

  const leavesGroup = svgEl('g', { class: 'plant-leaves' });
  const leafPaths = [
    {
      d: 'M100 105 C70 90 55 100 48 82 C70 75 90 82 100 100Z',
      fill: '#5fa35a'
    },
    {
      d: 'M100 88 C130 70 148 80 156 62 C132 56 112 66 100 84Z',
      fill: '#6cb766'
    },
    {
      d: 'M100 72 C78 52 62 56 58 40 C78 36 94 48 100 68Z',
      fill: '#6cb766'
    },
    {
      d: 'M100 66 C116 44 134 46 140 32 C122 30 106 42 100 62Z',
      fill: '#5fa35a'
    }
  ];
  for (const leaf of leafPaths) {
    leavesGroup.appendChild(svgEl('path', leaf));
  }

  const faceGroup = svgEl('g', { class: 'plant-face' });
  faceGroup.appendChild(svgEl('circle', { cx: 92, cy: 86, r: 2.5, fill: '#24421f' }));
  faceGroup.appendChild(svgEl('circle', { cx: 108, cy: 86, r: 2.5, fill: '#24421f' }));
  faceGroup.appendChild(
    svgEl('path', {
      class: 'mouth-happy',
      d: 'M93 94 Q100 100 107 94',
      stroke: '#24421f',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      fill: 'none'
    })
  );
  faceGroup.appendChild(
    svgEl('path', {
      class: 'mouth-sad',
      d: 'M93 98 Q100 92 107 98',
      stroke: '#24421f',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      fill: 'none'
    })
  );
  faceGroup.appendChild(
    svgEl('path', {
      class: 'eyes-closed',
      d: 'M88 86 q4 3 8 0 M104 86 q4 3 8 0',
      stroke: '#24421f',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      fill: 'none'
    })
  );

  const sweat = svgEl('path', {
    class: 'sweat',
    d: 'M124 68 q4 7 0 10 q-4 -3 0 -10z',
    fill: '#3d8bd6'
  });

  swayGroup.append(stem, leavesGroup, faceGroup, sweat);

  const potGroup = svgEl('g', { class: 'pot' });
  const potBody = svgEl('path', {
    d: 'M45 140 H155 L142 238 H58 Z',
    fill: '#c8693d'
  });
  const potRim = svgEl('rect', {
    x: 40,
    y: 130,
    width: 120,
    height: 16,
    rx: 4,
    fill: '#b55a30'
  });

  const clipPath = svgEl('clipPath', { id: clipId });
  clipPath.appendChild(svgEl('path', { d: 'M52 148 H148 L138 228 H62 Z' }));

  const potInner = svgEl('g', { 'clip-path': `url(#${clipId})` });
  const soil = svgEl('rect', {
    x: 40,
    y: 148,
    width: 120,
    height: WATER_MAX_H,
    fill: '#6b4a32'
  });
  const potWater = svgEl('rect', {
    class: 'pot-water',
    x: 40,
    y: WATER_BOTTOM_Y,
    width: 120,
    height: 0,
    fill: 'rgba(70, 130, 200, 0.55)'
  });
  const cracks = svgEl('path', {
    class: 'cracks',
    d: 'M65 160 l8 10 l-4 8 M115 156 l6 12 l6 4',
    stroke: '#5a4030',
    'stroke-width': 2,
    fill: 'none'
  });
  potInner.append(soil, potWater, cracks);
  potGroup.append(potBody, potRim, clipPath, potInner);

  const thermoGroup = svgEl('g', { class: 'thermo' });
  const thermoTube = svgEl('rect', {
    x: 164,
    y: 110,
    width: 10,
    height: 62,
    rx: 5,
    fill: '#ffffff',
    stroke: '#999999',
    'stroke-width': 1.5
  });
  const thermoFill = svgEl('rect', {
    class: 'thermo-fill',
    x: 166,
    y: THERMO_BOTTOM_Y,
    width: 6,
    height: 0,
    rx: 3,
    fill: '#e0533d'
  });
  const thermoBulb = svgEl('circle', {
    class: 'thermo-bulb',
    cx: 169,
    cy: 173,
    r: 7,
    fill: '#e0533d'
  });
  thermoGroup.append(thermoTube, thermoFill, thermoBulb);

  const dropletsGroup = svgEl('g', { class: 'droplets' });
  const dropletCoords = [
    { cx: 36, cy: 48, r: 4, fill: '#5aa9e6' },
    { cx: 30, cy: 76, r: 4, fill: '#5aa9e6' },
    { cx: 162, cy: 46, r: 4, fill: '#5aa9e6' },
    { cx: 168, cy: 72, r: 4, fill: '#5aa9e6' }
  ];
  const dropletCircles = dropletCoords.map((attrs) => {
    const circle = svgEl('circle', attrs);
    dropletsGroup.appendChild(circle);
    return circle;
  });

  const zzz = svgEl('text', {
    class: 'zzz',
    x: 128,
    y: 46,
    'font-size': 16,
    'font-weight': 600,
    fill: '#8894a8'
  });
  zzz.textContent = 'Zzz';

  svg.append(swayGroup, potGroup, thermoGroup, dropletsGroup, zzz);
  rootEl.appendChild(svg);

  svg.addEventListener('animationend', () => {
    svg.classList.remove('breath');
  });

  function update(view = {}) {
    const { mood, temperatura, humedad, nivelAgua } = view || {};

    const safeMood = VALID_MOODS.has(mood) ? mood : 'normal';
    for (const cls of [...svg.classList]) {
      if (cls.startsWith('mood-')) {
        svg.classList.remove(cls);
      }
    }
    svg.classList.add(`mood-${safeMood}`);
    svg.setAttribute('aria-label', `Planta: ${safeMood}`);

    const waterNum = toFiniteNumber(nivelAgua);
    const waterClamped = waterNum === null ? 0 : clamp(waterNum, 0, 4);
    const waterH = WATER_MAX_H * (waterClamped / 4);
    setBarHeight(potWater, WATER_BOTTOM_Y, waterH);

    const tempNum = toFiniteNumber(temperatura);
    const tempClamped = tempNum === null ? 0 : clamp(tempNum, 0, 50);
    const thermoH = THERMO_MAX_H * (tempClamped / 50);
    setBarHeight(thermoFill, THERMO_BOTTOM_Y, thermoH);

    const humNum = toFiniteNumber(humedad);
    const onCount = humNum === null ? 0 : clamp(Math.round(humNum / 25), 0, 4);
    for (let i = 0; i < dropletCircles.length; i += 1) {
      dropletCircles[i].classList.toggle('on', i < onCount);
    }
  }

  function breathe() {
    svg.classList.add('breath');
  }

  return { svg, update, breathe };
}

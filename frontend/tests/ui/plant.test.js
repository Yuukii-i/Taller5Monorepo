import { describe, it, expect, beforeEach } from 'vitest';
import { createPlant, WATER_MAX_H, THERMO_MAX_H } from '../../src/ui/plant.js';

describe('createPlant', () => {
  let rootEl;

  beforeEach(() => {
    document.body.textContent = '';
    rootEl = document.createElement('div');
    document.body.appendChild(rootEl);
  });

  it('creates one SVG in the SVG namespace with role img and all required elements', () => {
    const { svg } = createPlant(rootEl);

    const svgs = rootEl.querySelectorAll('svg');
    expect(svgs).toHaveLength(1);
    expect(svgs[0]).toBe(svg);
    expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.classList.contains('plant')).toBe(true);

    const requiredClasses = [
      'plant-sway',
      'plant-stem',
      'plant-leaves',
      'plant-face',
      'mouth-happy',
      'mouth-sad',
      'eyes-closed',
      'pot',
      'pot-water',
      'cracks',
      'thermo',
      'thermo-fill',
      'droplets',
      'zzz',
      'sweat'
    ];

    for (const cls of requiredClasses) {
      expect(svg.querySelector(`.${cls}`)).not.toBeNull();
    }

    const dropletCircles = svg.querySelectorAll('.droplets circle');
    expect(dropletCircles).toHaveLength(4);
    for (const circle of dropletCircles) {
      const fill = circle.getAttribute('fill');
      expect(fill).toBeTruthy();
      expect(fill.toLowerCase()).not.toBe('#000');
      expect(fill.toLowerCase()).not.toBe('#000000');
      expect(fill.toLowerCase()).not.toBe('black');
    }
    expect(svg.querySelector('.zzz').textContent).toBe('Zzz');
  });

  it('updates mood class and replaces previous mood class, falling back to mood-normal', () => {
    const { svg, update } = createPlant(rootEl);

    update({ mood: 'calor', temperatura: 35, humedad: 40, nivelAgua: 2 });
    expect(svg.classList.contains('mood-calor')).toBe(true);

    update({ mood: 'sed', temperatura: 22, humedad: 40, nivelAgua: 1 });
    expect(svg.classList.contains('mood-sed')).toBe(true);
    expect(svg.classList.contains('mood-calor')).toBe(false);

    update({ mood: 'desconocido', temperatura: 22, humedad: 40, nivelAgua: 2 });
    expect(svg.classList.contains('mood-normal')).toBe(true);
    expect(svg.classList.contains('mood-sed')).toBe(false);
  });

  it('scales pot-water height from fixed bottom across numeric, string, and null levels', () => {
    const { svg, update } = createPlant(rootEl);
    const potWater = svg.querySelector('.pot-water');

    update({ mood: 'normal', temperatura: 20, humedad: 50, nivelAgua: 0 });
    expect(potWater.getAttribute('height')).toBe('0');
    const baseBottom = Number(potWater.getAttribute('y')) + Number(potWater.getAttribute('height'));

    update({ mood: 'normal', temperatura: 20, humedad: 50, nivelAgua: 4 });
    expect(Number(potWater.getAttribute('height'))).toBe(WATER_MAX_H);
    expect(Number(potWater.getAttribute('y')) + Number(potWater.getAttribute('height'))).toBe(
      baseBottom
    );

    update({ mood: 'normal', temperatura: 20, humedad: 50, nivelAgua: 2 });
    expect(Number(potWater.getAttribute('height'))).toBe(WATER_MAX_H / 2);
    expect(Number(potWater.getAttribute('y')) + Number(potWater.getAttribute('height'))).toBe(
      baseBottom
    );

    update({ mood: 'normal', temperatura: 20, humedad: 50, nivelAgua: null });
    expect(potWater.getAttribute('height')).toBe('0');
    expect(Number(potWater.getAttribute('y')) + Number(potWater.getAttribute('height'))).toBe(
      baseBottom
    );

    update({ mood: 'normal', temperatura: 20, humedad: 50, nivelAgua: '3' });
    expect(Number(potWater.getAttribute('height'))).toBe((WATER_MAX_H * 3) / 4);
    expect(Number(potWater.getAttribute('y')) + Number(potWater.getAttribute('height'))).toBe(
      baseBottom
    );
  });

  it('scales thermo-fill height with clamping between 0 and 50 and handles null', () => {
    const { svg, update } = createPlant(rootEl);
    const thermoFill = svg.querySelector('.thermo-fill');

    update({ mood: 'normal', temperatura: 25, humedad: 50, nivelAgua: 2 });
    expect(Number(thermoFill.getAttribute('height'))).toBe(THERMO_MAX_H / 2);

    update({ mood: 'calor', temperatura: 50, humedad: 50, nivelAgua: 2 });
    const maxHeight = Number(thermoFill.getAttribute('height'));
    expect(maxHeight).toBe(THERMO_MAX_H);
    expect(Number(thermoFill.getAttribute('y')) + maxHeight).toBe(170);

    update({ mood: 'calor', temperatura: 60, humedad: 50, nivelAgua: 2 });
    expect(Number(thermoFill.getAttribute('height'))).toBe(maxHeight);

    update({ mood: 'normal', temperatura: -5, humedad: 50, nivelAgua: 2 });
    expect(thermoFill.getAttribute('height')).toBe('0');

    update({ mood: 'normal', temperatura: null, humedad: 50, nivelAgua: 2 });
    expect(thermoFill.getAttribute('height')).toBe('0');
  });

  it('toggles .on on the 4 humidity droplets according to humedad', () => {
    const { svg, update } = createPlant(rootEl);
    const countOn = () => svg.querySelectorAll('.droplets circle.on').length;

    update({ mood: 'normal', temperatura: 22, humedad: 0, nivelAgua: 2 });
    expect(countOn()).toBe(0);

    update({ mood: 'normal', temperatura: 22, humedad: 50, nivelAgua: 2 });
    expect(countOn()).toBe(2);

    update({ mood: 'normal', temperatura: 22, humedad: 100, nivelAgua: 2 });
    expect(countOn()).toBe(4);

    update({ mood: 'normal', temperatura: 22, humedad: 130, nivelAgua: 2 });
    expect(countOn()).toBe(4);

    update({ mood: 'normal', temperatura: 22, humedad: null, nivelAgua: 2 });
    expect(countOn()).toBe(0);
  });

  it('updates aria-label and never duplicates SVG or child elements across updates', () => {
    const { svg, update } = createPlant(rootEl);

    update({ mood: 'calor', temperatura: 33, humedad: 45, nivelAgua: 3 });
    expect(svg.getAttribute('aria-label')).toBe('Planta: calor');
    const initialElementCount = svg.querySelectorAll('*').length;

    update({ mood: 'dormida', temperatura: null, humedad: null, nivelAgua: null });
    expect(svg.getAttribute('aria-label')).toBe('Planta: dormida');
    expect(rootEl.querySelectorAll('svg')).toHaveLength(1);
    expect(svg.querySelectorAll('*')).toHaveLength(initialElementCount);
  });

  it('adds breath class on breathe() and removes it on animationend', () => {
    const { svg, breathe } = createPlant(rootEl);

    breathe();
    expect(svg.classList.contains('breath')).toBe(true);

    breathe();
    expect(svg.classList.contains('breath')).toBe(true);

    svg.dispatchEvent(new Event('animationend'));
    expect(svg.classList.contains('breath')).toBe(false);
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { validateSensorData } from '../src/validation/sensorData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const collectionPath = path.resolve(__dirname, '../../postman/Taller5.postman_collection.json');

function collectRequests(items = []) {
  const requests = [];
  for (const item of items) {
    if (Array.isArray(item.item)) {
      requests.push(...collectRequests(item.item));
    } else if (item.request) {
      requests.push(item);
    }
  }
  return requests;
}

describe('Postman collection', () => {
  const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));

  it('uses Postman v2.1 schema and defines baseUrl variable', () => {
    expect(collection.info?.schema).toContain('v2.1.0');
    const baseUrlVar = collection.variable?.find((v) => v.key === 'baseUrl');
    expect(baseUrlVar?.value).toBe('http://localhost:3000');
  });

  it('uses {{baseUrl}} in every request URL', () => {
    const requests = collectRequests(collection.item);
    expect(requests.length).toBeGreaterThan(0);

    for (const entry of requests) {
      const url = entry.request.url;
      const raw = typeof url === 'string' ? url : url.raw;
      expect(raw.startsWith('{{baseUrl}}')).toBe(true);
      if (typeof url === 'object' && Array.isArray(url.host)) {
        expect(url.host).toContain('{{baseUrl}}');
      }
    }
  });

  it('validates every POST body in "Envío de lecturas" except the invalid one', () => {
    const ingestFolder = collection.item.find((folder) => folder.name === 'Envío de lecturas');
    expect(ingestFolder).toBeDefined();
    expect(ingestFolder.item.length).toBe(5);

    for (const entry of ingestFolder.item) {
      expect(entry.request.method).toBe('POST');
      const body = JSON.parse(entry.request.body.raw);
      const result = validateSensorData(body);

      if (entry.name.toLowerCase().includes('inválida')) {
        expect(result.ok).toBe(false);
      } else {
        expect(result.ok).toBe(true);
      }
    }
  });
});

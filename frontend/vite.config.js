import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/devices': 'http://localhost:3000',
      '/readings': 'http://localhost:3000',
      '/stats': 'http://localhost:3000',
      '/alerts': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
      '/config': 'http://localhost:3000',
      '/sensor-data': 'http://localhost:3000',
      '/live': {
        target: 'http://localhost:3000',
        ws: true
      }
    }
  },
  test: {
    environmentMatchGlobs: [['tests/ui/**', 'jsdom']]
  }
});

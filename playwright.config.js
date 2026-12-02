import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 30000,
  use: { screenshot: 'only-on-failure', channel: 'msedge', headless: true, baseURL: 'http://127.0.0.1:3001', viewport: { width: 1440, height: 1000 } },
  webServer: { command: 'node server.js', env: { PORT: '3001' }, url: 'http://127.0.0.1:3001', reuseExistingServer: false },
});

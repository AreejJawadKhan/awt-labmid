import { defineConfig } from '@playwright/test';

// The Express API must already be running and seeded. This starts the built web app.
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:3000',
    channel: process.env.PW_CHANNEL, // e.g. PW_CHANNEL=chrome to use an installed Chrome
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'npm run start', url: 'http://localhost:3000', reuseExistingServer: true },
});

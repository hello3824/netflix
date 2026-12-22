import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  // usa Chrome già installato: ha i codec per il video e non serve scaricare altro
  use: {
    baseURL: 'http://localhost:4318/', channel: 'chrome', viewport: { width: 1440, height: 810 },
    // oltre alle intercettazioni di e2e/media.ts: nessun nome esterno si risolve, neppure per i preconnect
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] },
  },
  webServer: { command: 'npm run build && npm run preview -- --port 4318 --strictPort', url: 'http://localhost:4318/' },
});

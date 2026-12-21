import { defineConfig, devices } from '@playwright/test';

const port = 4300;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Una referencia visual por sistema operativo: las fuentes se dibujan distinto en cada uno.
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}-{platform}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001, threshold: 0.02 },
  },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // En local se puede usar un navegador instalado (por ejemplo PW_CHANNEL=msedge) en vez
        // de descargar el Chromium de Playwright.
        channel: process.env['PW_CHANNEL'],
        deviceScaleFactor: 1,
      },
    },
  ],
  webServer: {
    command: 'node e2e/serve.mjs',
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env['CI'],
  },
});

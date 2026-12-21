import { expect, test } from '@playwright/test';

// Comprueba la configuración de netlify.toml tal como la sirve e2e/serve.mjs.

test('los archivos con hash se guardan en caché un año; los que anuncian versiones, no', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const assets = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => new URL(entry.name).pathname)
      .filter((path) => /^\/(main|chunk|styles)-[\w-]+\.(js|css)$/.test(path)),
  );
  expect(assets.length).toBeGreaterThan(1);

  for (const path of assets) {
    const response = await request.get(path);
    expect(response.headers()['cache-control'], path).toBe('public, max-age=31536000, immutable');
  }
  for (const path of ['/', '/index.html', '/ngsw.json', '/ngsw-worker.js', '/manifest.webmanifest']) {
    const response = await request.get(path);
    expect(response.headers()['cache-control'] ?? '', path).not.toContain('immutable');
  }
});

test('robots.txt es un archivo de texto que permite indexar el sitio', async ({ request }) => {
  const response = await request.get('/robots.txt');

  expect(response.headers()['content-type']).toContain('text/plain');
  expect(await response.text()).toMatch(/User-agent: \*\s+Allow: \//);
});

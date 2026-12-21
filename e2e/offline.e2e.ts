import { expect, test } from '@playwright/test';

// El service worker solo existe en el build de producción. El servidor de pruebas inyecta en
// index.html lo mismo que Netlify, así que esta prueba falla si el hash de index.html vuelve a
// impedir que la aplicación se guarde para usarla sin conexión.
test('se instala y funciona sin conexión en todas las rutas', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();

  const state = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const expected = (await (await fetch('/ngsw.json')).json()).assetGroups[0].urls.length;
    const cachedFiles = async () => {
      const name = (await caches.keys()).find((key) => key.endsWith(':assets:app:cache'));
      return name ? (await (await caches.open(name)).keys()).length : 0;
    };
    for (let attempt = 0; attempt < 120 && (await cachedFiles()) < expected; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    return { cached: await cachedFiles(), expected, debug: await (await fetch('/ngsw/state')).text() };
  });
  expect(state.debug).toContain('Driver state: NORMAL');
  expect(state.cached).toBe(state.expected);

  await context.setOffline(true);
  for (const [path, title] of [
    ['/', 'Elige un juego'],
    ['/charadas', 'Charadas'],
    ['/impostor', 'Impostor'],
  ]) {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText(title);
  }

  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.locator('input[id^="player-name-"]')).toHaveCount(4);
});

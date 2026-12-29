import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of ['/charadas', '/impostor']) {
    test(`reglas de ${path} en tema ${colorScheme}: diálogo accesible a 320px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 320, height: 480 });
      await page.goto(path);
      const opener = page.getByRole('button', { name: '¿Cómo se juega?' });
      await opener.focus();
      await page.keyboard.press('Enter');

      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('heading')).toBeFocused();
      await expect(dialog.getByRole('heading')).toBeInViewport();
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
}

test('consultar las reglas no interrumpe la partida y se cierran al tocar fuera', async ({ page }) => {
  await page.goto('/charadas');
  await page.getByRole('button', { name: 'Empezar a jugar' }).click();
  await page.getByRole('button', { name: '¿Cómo se juega?' }).click();
  await page.getByRole('dialog').getByRole('listitem').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await page.mouse.click(5, 5);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId('charades-card')).toBeVisible();
});

test('sin menú de compartir, el botón copia el enlace del sitio', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Compartir con el grupo' }).click();
  await expect(page.getByText('Enlace copiado')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL('/', page.url()).href);
});

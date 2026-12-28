import { Page } from '@playwright/test';
import { PAGE_BACKGROUND, expect, test } from './fixtures';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

test('sin elegir tema, sigue el del dispositivo sin recargar', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.locator('h1').waitFor();
  expect(await background(page)).toBe(PAGE_BACKGROUND.dark);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => background(page)).toBe(PAGE_BACKGROUND.light);
});

test('el botón cambia el tema y la elección se conserva en todas las páginas', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Cambiar a tema oscuro' }).click();
  await expect.poll(() => background(page)).toBe(PAGE_BACKGROUND.dark);
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', '#181914');

  await page.goto('/impostor');
  await page.getByRole('button', { name: 'Cambiar a tema claro' }).click();
  await expect.poll(() => background(page)).toBe(PAGE_BACKGROUND.light);
});

test('el tema guardado se aplica antes de que cargue la aplicación', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('tema', 'dark'));
  await page.route('**/main-*.js', (route) => route.abort());
  await page.goto('/');
  expect(await background(page)).toBe(PAGE_BACKGROUND.dark);
});

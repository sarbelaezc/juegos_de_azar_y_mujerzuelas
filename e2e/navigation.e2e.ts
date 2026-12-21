import { expect, test } from '@playwright/test';

// Al cambiar de pantalla, quien usa teclado o lector de pantalla debe quedar en la pantalla nueva
// (WCAG 2.4.3), y cada página debe tener un título propio (WCAG 2.4.2). AXE no revisa esto.

const focusedText = (page: import('@playwright/test').Page) =>
  page.evaluate(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim() ?? '');

test('cada página tiene su propio título', async ({ page }) => {
  for (const [path, title] of [
    ['/', 'Juegos de reunión'],
    ['/charadas', 'Charadas · Juegos de reunión'],
    ['/impostor', 'Impostor · Juegos de reunión'],
  ]) {
    await page.goto(path);
    await page.locator('h1').waitFor();
    await expect(page).toHaveTitle(title);
  }
});

test('al entrar a un juego desde el home, el foco va al título del juego', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Impostor/ }).focus();
  await page.keyboard.press('Enter');

  await expect(page.locator('h1')).toHaveText('Impostor');
  await expect.poll(() => focusedText(page)).toBe('Impostor');
});

test('al volver al home, el foco va al título del home', async ({ page }) => {
  await page.goto('/charadas');
  await page.getByRole('link', { name: /Todos los juegos/ }).focus();
  await page.keyboard.press('Enter');

  await expect.poll(() => focusedText(page)).toBe('Elige un juego');
});

test('la primera carga no mueve el foco', async ({ page }) => {
  await page.goto('/impostor');
  await page.locator('h1').waitFor();

  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

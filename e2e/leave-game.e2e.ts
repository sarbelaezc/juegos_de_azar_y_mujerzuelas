import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const dialog = (page: Page) => page.getByRole('dialog', { name: '¿Salir de la partida?' });

/** Entra a Charadas desde el home, para que haya una página anterior a la cual volver. */
async function startCharadas(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('link', { name: /Charadas/ }).click();
  await page.getByRole('button', { name: 'Empezar a jugar' }).click();
  await expect(page.getByTestId('charades-card')).toBeVisible();
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`salir por el enlace pide confirmación, accesible a 320px (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 320, height: 568 });
    await startCharadas(page);
    const back = page.getByRole('link', { name: /Todos los juegos/ });

    await back.click();
    await expect(dialog(page).getByRole('heading')).toBeFocused();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByTestId('charades-card')).toBeVisible();
    await expect(back).toBeFocused();

    await back.click();
    await dialog(page).getByRole('button', { name: 'Salir' }).click();
    await expect(page.getByRole('heading', { name: 'Elige un juego' })).toBeFocused();
    await expect(dialog(page)).toBeHidden();
  });
}

test('«atrás» también pregunta, y quedarse no rompe el historial', async ({ page }) => {
  await startCharadas(page);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await page.evaluate(() => history.back());
    await dialog(page).getByRole('button', { name: 'Seguir jugando' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(page).toHaveURL(/\/charadas$/);
    await expect(page.getByTestId('charades-card')).toBeVisible();
  }

  await page.evaluate(() => history.back());
  await dialog(page).getByRole('button', { name: 'Salir' }).click();
  await expect(page.getByRole('heading', { name: 'Elige un juego' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test('«adelante» con la pregunta abierta la cierra y sigue la partida', async ({ page }) => {
  await startCharadas(page);
  await page.evaluate(() => history.back());
  await expect(dialog(page)).toBeVisible();

  await page.evaluate(() => history.forward());

  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/\/charadas$/);
  await expect(page.getByTestId('charades-card')).toBeVisible();
});

test('recargar avisa solo con la partida en curso', async ({ page }) => {
  let warnings = 0;
  page.on('dialog', async (prompt) => {
    expect(prompt.type()).toBe('beforeunload');
    warnings += 1;
    await prompt.accept();
  });
  await startCharadas(page);
  await page.reload();
  expect(warnings).toBe(1);

  // Tras recargar está en la configuración: no hay nada que perder.
  await page.getByRole('radio').or(page.getByRole('button', { name: 'Empezar a jugar' })).first().focus();
  await page.reload();
  expect(warnings).toBe(1);
  await page.getByRole('link', { name: /Todos los juegos/ }).click();
  await expect(page.getByRole('heading', { name: 'Elige un juego' })).toBeVisible();
});

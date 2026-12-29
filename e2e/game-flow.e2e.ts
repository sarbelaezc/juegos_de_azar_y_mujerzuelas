import { Page } from '@playwright/test';
import CHARADES from '../src/app/features/charadas/charadas-words.json';
import WORDS from '../src/app/features/impostor/impostor-words.json';
import { expect, test } from './fixtures';
import { dealRoles, enterNames, holdCard } from './screens';

const PLAYERS = ['Ana', 'Beto', 'Cami', 'Diego'];

async function reachReveal(page: Page, players: string[] = PLAYERS): Promise<void> {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/impostor');
  await enterNames(page, players);
  await page.getByRole('button', { name: 'Repartir roles' }).click();
}

/** Lo que alguien puede distinguir sin leer la tarjeta: colores y tamaño. */
function cardLook(page: Page) {
  return page.getByTestId('impostor-card').evaluate((card: HTMLElement) => ({
    background: getComputedStyle(card.querySelector('.flip-card-back')!).backgroundColor,
    titleColor: getComputedStyle(card.querySelector('.flip-card-back h2')!).color,
    height: card.offsetHeight,
    width: card.offsetWidth,
    faceWidth: card.querySelector<HTMLElement>('.flip-card-back')!.offsetWidth,
  }));
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`la tarjeta se ve igual para el impostor y los demás a 320px (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await reachReveal(page);

    const looks: Awaited<ReturnType<typeof cardLook>>[] = [];
    let impostors = 0;
    for (let index = 0; index < PLAYERS.length; index += 1) {
      await holdCard(page, 'impostor-card');
      impostors += await page.getByText('Eres el impostor').count();
      looks.push(await cardLook(page));
      await page.mouse.up();
      await page.getByRole('button', { name: /Siguiente participante|Terminar reparto/ }).click();
    }

    expect(impostors).toBe(1);
    expect(looks).toEqual(Array(PLAYERS.length).fill(looks[0]));
  });
}

// El segundo caso es el texto del navegador al 150% en un teléfono de 360px.
for (const { width, fontSize } of [
  { width: 320, fontSize: 16 },
  { width: 360, fontSize: 24 },
]) {
  test(`ninguna palabra ni pista del banco agranda la tarjeta a ${width}px con letra de ${fontSize}px`, async ({
    page,
  }) => {
    await reachReveal(page);
    await page.setViewportSize({ width, height: 800 });
    await page.evaluate(
      (size) => (document.documentElement.style.fontSize = `${size}px`),
      fontSize,
    );
    const card = page.getByTestId('impostor-card');
    const hiddenHeight = await card.evaluate((element: HTMLElement) => element.offsetHeight);

    // Recorre los turnos hasta tener en pantalla la tarjeta de cada rol y le prueba todo el banco.
    const tallest: Record<string, number> = {};
    for (let index = 0; index < PLAYERS.length; index += 1) {
      await holdCard(page, 'impostor-card');
      const role = (await page.getByTestId('secret-word').count()) ? 'word' : 'impostor';
      tallest[role] = await card.evaluate((element: HTMLElement, bank) => {
        const set = (testId: string, text: string) => {
          const target = element.querySelector(`[data-testid="${testId}"]`);
          if (target) {
            target.textContent = text;
          }
        };
        let height = element.offsetHeight;
        for (const [category, entries] of Object.entries(bank)) {
          for (const { word, hints } of entries) {
            for (const hint of hints) {
              set('secret-word', word);
              set('impostor-category', category);
              set('impostor-hint', hint);
              height = Math.max(height, element.offsetHeight);
            }
          }
        }
        return height;
      }, WORDS);
      await page.mouse.up();
      await page.getByRole('button', { name: /Siguiente participante|Terminar reparto/ }).click();
    }

    expect(tallest).toEqual({ word: hiddenHeight, impostor: hiddenHeight });
  });
}

test('la lista se cierra al pasar al siguiente', async ({ page }) => {
  await reachReveal(page);
  const moveAna = page.locator('button[aria-label="Mover a Ana hacia arriba"]');
  await holdCard(page, 'impostor-card');
  await page.mouse.up();
  await page.getByText('Cambiar orden o jugadores').click();
  await expect(moveAna).toBeVisible();

  await page.getByRole('button', { name: 'Siguiente participante' }).click();

  await expect(moveAna).toBeHidden();
});

test('un doble clic en el botón no salta a nadie', async ({ page }) => {
  await reachReveal(page);
  await holdCard(page, 'impostor-card');
  await page.mouse.up();

  await page.getByRole('button', { name: 'Siguiente participante' }).dblclick();

  await expect(page.getByTestId('current-player-name')).toHaveText('Beto');
  await expect(page.getByRole('button', { name: 'Siguiente participante' })).toBeDisabled();
});

test('con teclado, al pasar el foco va al turno del siguiente sin ocultar la tarjeta', async ({
  page,
}) => {
  await reachReveal(page);
  // Una pantalla baja obliga a desplazarse para llegar al botón.
  await page.setViewportSize({ width: 320, height: 480 });
  const card = page.getByTestId('impostor-card-button');
  const next = page.getByRole('button', { name: 'Siguiente participante' });
  await expect(page.locator('[data-stage-focus]')).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(next).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.keyboard.press('Enter');

  const turn = page.locator(':focus');
  await expect(turn).toHaveText('Jugador 2 de 4: Beto');
  await expect(turn).toBeInViewport({ ratio: 1 });
  await expect(card).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
});

test('un nombre largo no desborda a 320px', async ({ page }) => {
  const longName = 'M'.repeat(30);
  await reachReveal(page, [longName, ...PLAYERS.slice(1)]);

  const name = page.getByRole('heading', { name: longName });
  await expect(name).toBeVisible();
  // El nombre se parte en varias líneas dentro de la tarjeta, sin salirse de ella.
  expect(await name.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByText('Cambiar orden o jugadores').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('las palabras más largas del banco no se parten a 320px', async ({ page }) => {
  await reachReveal(page);

  // Avanza hasta un turno que no sea del impostor para tener la palabra en pantalla.
  await holdCard(page, 'impostor-card');
  if (!(await page.getByTestId('secret-word').count())) {
    await page.mouse.up();
    await page.getByRole('button', { name: 'Siguiente participante' }).click();
    await holdCard(page, 'impostor-card');
  }

  // Una palabra sin espacios solo ocupa más de una línea si se parte a la mitad.
  const words = Object.values(WORDS).flatMap((entries) =>
    entries.flatMap(({ word }) => word.split(' ')),
  );
  // 360px es donde la letra pasa al tamaño mayor.
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const broken = await page.getByTestId('secret-word').evaluate((title: HTMLElement, tokens) => {
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
      return tokens.filter((token) => {
        title.textContent = token;
        return title.offsetHeight > lineHeight * 1.5;
      });
    }, words);

    expect(broken, `a ${width}px`).toEqual([]);
  }
});

test('Charadas con teclado: al pasar de palabra el foco va a la tarjeta, que sigue oculta', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/charadas');
  await page.getByRole('button', { name: 'Empezar a jugar' }).click();
  const card = page.getByTestId('charades-card-button');
  const next = page.getByRole('button', { name: 'Siguiente palabra' });
  await card.press('Space');
  await expect(next).toBeEnabled();
  await next.focus();

  // Una segunda pulsación sin soltar es la repetición automática de una tecla mantenida.
  await page.keyboard.down('Enter');
  await expect(card).toBeFocused();
  await page.keyboard.down('Enter');

  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await expect(next).toBeDisabled();
  await expect(card).toBeInViewport({ ratio: 1 });
  await page.keyboard.up('Enter');
});

test('la tarjeta vibra igual para todos al revelar', async ({ page }) => {
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    Object.assign(window, { vibrations: calls });
    Object.defineProperty(navigator, 'vibrate', { value: (pattern: unknown) => calls.push(pattern) });
  });
  await reachReveal(page);
  for (let index = 0; index < PLAYERS.length; index += 1) {
    await holdCard(page, 'impostor-card');
    await page.mouse.up();
    await page.getByRole('button', { name: /Siguiente participante|Terminar reparto/ }).click();
  }

  const calls = await page.evaluate(() => (window as unknown as { vibrations: unknown[] }).vibrations);
  expect(calls).toEqual(Array(PLAYERS.length).fill(30));
});

for (const { width, height, fontSize } of [
  { width: 320, height: 568, fontSize: 16 },
  { width: 375, height: 800, fontSize: 16 },
  { width: 667, height: 375, fontSize: 16 },
  { width: 320, height: 568, fontSize: 24 },
  { width: 360, height: 740, fontSize: 24 },
]) {
  test(`las palabras de Charadas son grandes y no se parten a ${width}x${height} con letra de ${fontSize}px`, async ({
    page,
  }) => {
    const bank = Object.values(CHARADES).flat();
    const longestToken = (text: string) => Math.max(...text.split(' ').map((word) => word.length));
    const texts = [
      'Sol',
      'Perro',
      ...[...bank].sort((a, b) => longestToken(b) - longestToken(a)).slice(0, 15),
      ...[...bank].sort((a, b) => b.length - a.length).slice(0, 10),
    ];
    await page.setViewportSize({ width, height });
    await page.goto('/charadas');
    await page.evaluate((size) => (document.documentElement.style.fontSize = `${size}px`), fontSize);
    await page.getByRole('button', { name: 'Empezar a jugar' }).click();
    await holdCard(page, 'charades-card');

    // Prueba cada palabra en varios anchos: el ajuste se repite cuando cambia el contenedor.
    const problems = await page.getByTestId('charades-word').evaluate(async (word: HTMLElement, list) => {
      const box = word.parentElement!;
      const found: string[] = [];
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const fullWidth = box.clientWidth;
      for (const text of list) {
        word.textContent = text;
        for (let cut = 0; cut < 6; cut += 1) {
          box.style.width = `${fullWidth - cut - 0.4}px`;
          await frame();
          await frame();
          const size = parseFloat(getComputedStyle(word).fontSize);
          const lines = word.offsetHeight;
          word.style.overflowWrap = 'normal';
          const split = word.offsetHeight !== lines;
          word.style.overflowWrap = '';
          if (split || lines > box.clientHeight) {
            found.push(`${text} (${size}px, -${cut}px)`);
          }
          if (text === 'Sol' && size < 80) {
            found.push(`Sol muy pequeña: ${size}px`);
          }
        }
      }
      return found;
    }, texts);

    expect(problems).toEqual([]);
  });
}

test('al girar el celular, la palabra revelada se vuelve a ajustar', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/charadas');
  await page.getByRole('button', { name: 'Empezar a jugar' }).click();
  await page.getByTestId('charades-card-button').focus();
  await page.keyboard.down('Enter');
  const word = page.getByTestId('charades-word');
  await word.evaluate((element) => (element.textContent = 'Rompecabezas'));

  await page.setViewportSize({ width: 390, height: 844 });

  await expect
    .poll(() => word.evaluate((element: HTMLElement) => element.offsetHeight / parseFloat(getComputedStyle(element).lineHeight)))
    .toBeLessThan(1.5);
});

for (const { outcome, votes, title } of [
  { outcome: 'gana el grupo', votes: 'impostor', title: '¡Encontraron al impostor!' },
  { outcome: 'escapa', votes: 'otro', title: 'El impostor escapó' },
]) {
  test(`resultado cuando ${outcome}: animado, y quieto con movimiento reducido`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/impostor');
    await enterNames(page, PLAYERS);
    const impostor = await dealRoles(page, PLAYERS);
    await page.getByRole('button', { name: 'Iniciar votación' }).click();
    const voted = votes === 'impostor' ? impostor : PLAYERS.find((name) => name !== impostor);
    await page.getByRole('button', { name: `Agregar un voto a ${voted}` }).click();
    await page.getByRole('button', { name: 'Ver resultado' }).click();

    await expect(page.getByRole('heading', { name: title })).toBeFocused();
    const animations = () =>
      page.getByTestId('result-banner').evaluate(
        (banner) =>
          [banner, ...banner.querySelectorAll('*')].filter(
            (element) => getComputedStyle(element).animationName !== 'none',
          ).length,
      );
    expect(await animations()).toBe(0);
    await page.setViewportSize({ width: 600, height: 340 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await animations()).toBeGreaterThan(0);
    // En ningún momento de la animación se ensancha la página.
    const widest = await page.evaluate(() => {
      const running = document.getAnimations();
      return Math.max(
        ...[0, 50, 150, 300, 440].map((time) => {
          running.forEach((animation) => (animation.currentTime = time));
          return document.documentElement.scrollWidth;
        }),
      );
    });
    expect(widest).toBe(600);
  });
}

import { Page } from '@playwright/test';

export interface Screen {
  name: string;
  path: string;
  /** Pasos desde una carga nueva de `path` hasta el estado que se revisa. */
  reach: (page: Page) => Promise<void>;
}

export const WIDTHS = [320, 375, 768, 1280] as const;

/** Abre la ruta, espera a que Angular pinte la pantalla y llega al estado que se revisa. */
export async function openScreen(page: Page, screen: Screen, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(screen.path);
  await page.locator('h1').waitFor();
  await screen.reach(page);
}

async function clickButton(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name }).first().click();
}

/** Mantiene presionada una tarjeta de revelado hasta que termina el giro. */
export async function holdCard(page: Page, testId: string): Promise<void> {
  const card = page.getByTestId(testId);
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  if (!box) {
    throw new Error(`No se encontró la tarjeta ${testId}`);
  }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(700);
}

export async function enterNames(page: Page, names: string[]): Promise<void> {
  await clickButton(page, 'Continuar');
  const inputs = page.locator('input[id^="player-name-"]');
  for (const [index, name] of names.entries()) {
    await inputs.nth(index).fill(name);
  }
  await clickButton(page, 'Revisar participantes');
}

/** Reparte los roles y devuelve quién es el impostor. */
export async function dealRoles(page: Page, players: string[]): Promise<string> {
  let impostor = '';
  await clickButton(page, 'Repartir roles');
  for (const [index, name] of players.entries()) {
    // Presionar antes de que se dibuje el turno contaría para el jugador anterior.
    await page.getByText(`Jugador ${index + 1} de ${players.length}`).waitFor();
    // Con el teclado no hace falta esperar al giro para que se habilite el botón.
    await page.getByTestId('impostor-card-button').focus();
    await page.keyboard.down('Enter');
    await page.getByTestId('secret-word').or(page.getByTestId('impostor-hint')).waitFor();
    if (await page.getByTestId('impostor-hint').count()) {
      impostor = name;
    }
    await page.keyboard.up('Enter');
    await clickButton(page, index === players.length - 1 ? 'Terminar reparto' : 'Siguiente participante');
  }
  return impostor;
}

/** Llega a la votación y devuelve quién es el impostor. */
async function reachVoting(page: Page): Promise<string> {
  const players = ['Ana', 'Beto', 'Cami', 'Diego'];
  await enterNames(page, players);
  const impostor = await dealRoles(page, players);
  await clickButton(page, 'Iniciar votación');
  return impostor;
}

export const SCREENS: readonly Screen[] = [
  { name: 'home', path: '/', reach: async () => undefined },
  { name: 'charadas-setup', path: '/charadas', reach: async () => undefined },
  {
    name: 'charadas-playing-revealed',
    path: '/charadas',
    reach: async (page) => {
      await clickButton(page, 'Empezar a jugar');
      await holdCard(page, 'charades-card');
    },
  },
  { name: 'impostor-count', path: '/impostor', reach: async () => undefined },
  {
    name: 'impostor-names-error',
    path: '/impostor',
    reach: async (page) => {
      await clickButton(page, 'Continuar');
      await clickButton(page, 'Revisar participantes');
    },
  },
  {
    name: 'impostor-players-editing',
    path: '/impostor',
    reach: async (page) => {
      await enterNames(page, ['Ana', 'Beto', 'Cami', 'Maximiliano Alejandro']);
      await page.getByRole('button', { name: 'Editar a Beto' }).click();
    },
  },
  {
    name: 'impostor-reveal-role',
    path: '/impostor',
    reach: async (page) => {
      await enterNames(page, ['Ana', 'Beto', 'Cami', 'Diego']);
      await clickButton(page, 'Repartir roles');
      await holdCard(page, 'impostor-card');
    },
  },
  {
    name: 'impostor-reveal-order',
    path: '/impostor',
    reach: async (page) => {
      await enterNames(page, ['Ana', 'Beto', 'Cami', 'Maximiliano Alejandro']);
      await clickButton(page, 'Repartir roles');
      await page.getByText('Cambiar orden o jugadores').click();
    },
  },
  {
    name: 'impostor-voting',
    path: '/impostor',
    reach: async (page) => {
      await reachVoting(page);
    },
  },
  {
    name: 'impostor-results-revealed',
    path: '/impostor',
    reach: async (page) => {
      await reachVoting(page);
      await page.getByRole('button', { name: 'Agregar un voto a Ana' }).click();
      await clickButton(page, 'Ver resultado');
      await clickButton(page, 'Revelar solución');
    },
  },
  {
    name: 'impostor-results-found',
    path: '/impostor',
    reach: async (page) => {
      const impostor = await reachVoting(page);
      await page.getByRole('button', { name: `Agregar un voto a ${impostor}` }).click();
      await clickButton(page, 'Ver resultado');
    },
  },
];

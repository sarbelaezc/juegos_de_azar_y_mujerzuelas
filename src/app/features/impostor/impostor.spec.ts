import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Impostor } from './impostor';
import IMPOSTOR_WORDS from './impostor-words.json';
import { installFakeWakeLock } from '../../../testing/fake-wake-lock';

beforeEach(() => localStorage.clear());

describe('Impostor page', () => {
  it('should render the Impostor page', async () => {
    await TestBed.configureTestingModule({
      imports: [Impostor],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(Impostor);
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Impostor');
    expect(compiled.querySelector('a[routerLink="/"]')).toBeTruthy();
  });
});

describe('Impostor game', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Impostor>>;
  let compiled: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Impostor],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Impostor);
    await fixture.whenStable();
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
  });

  async function clickButton(text: string): Promise<void> {
    const button = Array.from(compiled.querySelectorAll('button'))
      .find(
        (candidate) =>
          candidate.textContent?.includes(text) || candidate.getAttribute('aria-label') === text,
      );
    expect(button).toBeTruthy();
    button?.click();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function holdRoleCard(): Promise<void> {
    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="impostor-card"]');
    expect(card).toBeTruthy();
    card?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function releaseRoleCard(): Promise<void> {
    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="impostor-card"]');
    card?.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function enterNames(names: string[]): Promise<void> {
    let playerCount = Number(compiled.querySelector('output')?.textContent?.trim());
    while (playerCount > names.length) {
      const decreaseButton = compiled.querySelector<HTMLButtonElement>(
        'button[aria-label="Quitar un jugador"]',
      );
      decreaseButton?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      playerCount -= 1;
    }
    while (playerCount < names.length) {
      const increaseButton = compiled.querySelector<HTMLButtonElement>(
        'button[aria-label="Agregar un jugador"]',
      );
      increaseButton?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      playerCount += 1;
    }
    await clickButton('Continuar');
    const inputs = compiled.querySelectorAll<HTMLInputElement>('input[id^="player-name-"]');
    names.forEach((name, index) => {
      inputs[index].value = name;
      inputs[index].dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();
    fixture.detectChanges();
    await clickButton('Revisar participantes');
  }

  async function dealAllRoles(playerCount: number): Promise<void> {
    for (let index = 0; index < playerCount; index += 1) {
      await holdRoleCard();
      await clickButton(index === playerCount - 1 ? 'Terminar reparto' : 'Siguiente participante');
    }
  }

  async function addVotes(name: string, count: number): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      await clickButton(`Agregar un voto a ${name}`);
    }
  }

  async function reloadPage(): Promise<void> {
    fixture.destroy();
    fixture = TestBed.createComponent(Impostor);
    await fixture.whenStable();
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
  }

  function participantNames(): string[] {
    return Array.from(
      compiled.querySelectorAll('ol[aria-label="Participantes en orden de turno"] li'),
    ).map((item) => item.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  }

  function passButton(): HTMLButtonElement {
    return Array.from(compiled.querySelectorAll('button')).find((button) =>
      /Siguiente participante|Terminar reparto/.test(button.textContent ?? ''),
    )!;
  }

  const currentReviewer = () =>
    compiled.querySelector('[data-testid="current-player-name"]')?.textContent?.trim();

  it('should not allow passing until the current player has held the card', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');

    expect(passButton().disabled).toBe(true);
    const helpId = passButton().getAttribute('aria-describedby');
    const help = () => compiled.querySelector(`#${helpId}`)?.textContent?.trim();
    expect(help()).toBe('Mira tu rol en la tarjeta para continuar.');

    await holdRoleCard();
    await releaseRoleCard();
    expect(passButton().disabled).toBe(false);
    expect(help()).toBe('Ya puedes continuar.');

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Mover a Ana hacia abajo"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(passButton().disabled).toBe(false);

    await clickButton('Siguiente participante');
    expect(passButton().disabled).toBe(true);
  });

  for (const key of [' ', 'Enter']) {
    it(`should allow passing after holding the card with the keyboard (${key.trim() || 'Space'})`, async () => {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      const card = compiled.querySelector('[data-testid="impostor-card-button"]')!;

      card.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      card.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(passButton().disabled).toBe(false);
    });
  }

  it('should not skip anyone on a double click', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');
    await holdRoleCard();

    const button = passButton();
    button.click();
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(currentReviewer()).toBe('Beto');
    expect(compiled.textContent).toContain('Jugador 2 de 3');
  });

  it('should start a new round with passing disabled', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');
    await dealAllRoles(3);
    await clickButton('Iniciar votación');
    await addVotes('Ana', 1);
    await clickButton('Ver resultado');
    await clickButton('Nueva ronda');

    expect(passButton().disabled).toBe(true);
  });

  it('should announce whose turn it is after passing', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');
    const announcement = compiled.querySelector('[data-testid="turn-announcement"]');
    expect(announcement?.getAttribute('aria-live')).toBe('polite');
    expect(announcement?.getAttribute('aria-atomic')).toBe('true');
    expect(announcement?.classList.contains('sr-only')).toBe(true);

    await holdRoleCard();
    await clickButton('Siguiente participante');

    expect(compiled.querySelector('[data-testid="turn-announcement"]')).toBe(announcement);
    expect(announcement?.textContent?.trim()).toBe('Turno de Beto, jugador 2 de 3.');
  });

  it('shows a compact heading while playing', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    expect(compiled.textContent).toContain('Todos reciben una palabra secreta');

    await clickButton('Repartir roles');
    expect(compiled.textContent).not.toContain('Todos reciben una palabra secreta');
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Impostor');
    expect(
      Array.from(compiled.querySelectorAll('button')).some((button) =>
        button.textContent?.includes('¿Cómo se juega?'),
      ),
    ).toBe(true);

    await dealAllRoles(3);
    await clickButton('Iniciar votación');
    await addVotes('Ana', 1);
    await clickButton('Ver resultado');
    await clickButton('Editar participantes');
    expect(compiled.textContent).toContain('Todos reciben una palabra secreta');
  });

  it('keeps the order list folded during the deal', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');

    const front = compiled.querySelector('.flip-card-front');
    expect(front?.textContent).toContain('Pásale el celular a');
    expect(front?.querySelector('[data-testid="current-player-name"]')).toBeTruthy();

    const details = compiled.querySelector('details');
    expect(details?.open).toBe(false);
    expect(details?.querySelector('summary')?.textContent?.trim()).toBe('Cambiar orden o jugadores');
    expect(details?.querySelector('section[aria-labelledby="reveal-order-title"]')).toBeTruthy();
  });

  it('should remember the participants after reloading the page', async () => {
    await enterNames(['Ana', 'Beto', 'Cami', 'Diego']);
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Mover a Beto hacia arriba"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    await reloadPage();

    expect(compiled.textContent).toContain('Orden de participantes');
    expect(participantNames().map((name) => name.match(/(Ana|Beto|Cami|Diego)/)?.[0])).toEqual([
      'Beto',
      'Ana',
      'Cami',
      'Diego',
    ]);
  });

  it('should forget saved participants when starting over', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Empezar de cero');

    expect(compiled.textContent).toContain('¿Cuántos van a jugar?');
    await reloadPage();
    expect(compiled.textContent).toContain('¿Cuántos van a jugar?');
  });

  it('should ignore invalid saved participants', async () => {
    localStorage.setItem('impostor.participantes', '["Ana"," ana ","Beto"]');
    await reloadPage();

    expect(compiled.textContent).toContain('¿Cuántos van a jugar?');
  });

  it('should keep the screen awake from dealing roles until the results', async () => {
    const wakeLock = installFakeWakeLock();

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      expect(wakeLock.isHeld()).toBe(false);

      await clickButton('Repartir roles');
      expect(wakeLock.request).toHaveBeenCalledWith('screen');
      expect(wakeLock.isHeld()).toBe(true);

      await dealAllRoles(3);
      await clickButton('Iniciar votación');
      expect(wakeLock.isHeld()).toBe(true);

      await addVotes('Ana', 1);
      await clickButton('Ver resultado');
      await clickButton('Editar participantes');
      expect(wakeLock.isHeld()).toBe(false);
    } finally {
      wakeLock.uninstall();
    }
  });

  it('should release the screen when leaving the game', async () => {
    const wakeLock = installFakeWakeLock();

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      expect(wakeLock.isHeld()).toBe(true);

      fixture.destroy();
      await Promise.resolve();
      expect(wakeLock.isHeld()).toBe(false);
    } finally {
      wakeLock.uninstall();
    }
  });

  it('should move focus to the heading of each new stage', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);
    const focused = () => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim();

    try {
      await clickButton('Quitar un jugador');
      await clickButton('Continuar');
      expect(focused()).toBe('¿Quiénes están jugando?');

      await enterNamesInCurrentForm(['Ana', 'Beto', 'Cami']);
      await clickButton('Revisar participantes');
      expect(focused()).toBe('Orden de participantes');

      await clickButton('Repartir roles');
      expect(focused()).toBe('Jugador 1 de 3');

      await dealAllRoles(3);
      expect(focused()).toBe('¡A debatir!');

      await clickButton('Iniciar votación');
      expect(focused()).toBe('¿Quién creen que es impostor?');

      await addVotes('Ana', 1);
      await clickButton('Ver resultado');
      expect(focused()).toBe('El impostor escapó');
    } finally {
      randomSpy.mockRestore();
    }
  });

  async function enterNamesInCurrentForm(names: string[]): Promise<void> {
    const inputs = compiled.querySelectorAll<HTMLInputElement>('input[id^="player-name-"]');
    names.forEach((name, index) => {
      inputs[index].value = name;
      inputs[index].dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('should ask for player count before names', async () => {
    expect(compiled.textContent).toContain('¿Cuántos van a jugar?');
    expect(compiled.textContent).toContain('Con 4 jugadores habrá 1 impostor.');
    expect(compiled.querySelector('input[id^="player-name-"]')).toBeNull();
    for (let count = 4; count > 3; count -= 1) {
      await clickButton('Quitar un jugador');
    }
    expect(compiled.querySelector('output')?.textContent?.trim()).toBe('3');
    expect(compiled.querySelector<HTMLButtonElement>('button[aria-label="Quitar un jugador"]')?.disabled)
      .toBe(true);
    expect(compiled.textContent).toContain('Con 3 jugadores habrá 1 impostor.');
    for (let count = 3; count < 6; count += 1) {
      await clickButton('Agregar un jugador');
    }
    expect(compiled.querySelector('output')?.textContent?.trim()).toBe('6');
    expect(compiled.textContent).toContain('Con 6 jugadores habrá 1 impostor.');
    await clickButton('Agregar un jugador');
    expect(compiled.querySelector('output')?.textContent?.trim()).toBe('7');
    expect(compiled.textContent).toContain('Con 7 jugadores habrá 2 impostores.');
    for (let count = 7; count < 12; count += 1) {
      await clickButton('Agregar un jugador');
    }
    expect(compiled.querySelector('output')?.textContent?.trim()).toBe('12');
    expect(compiled.querySelector<HTMLButtonElement>('button[aria-label="Agregar un jugador"]')?.disabled)
      .toBe(true);
    await clickButton('Continuar');
    expect(compiled.querySelectorAll('input[id^="player-name-"]')).toHaveLength(12);
  });

  it('should announce two impostors when the group has seven players', async () => {
    for (let count = 4; count < 7; count += 1) {
      await clickButton('Agregar un jugador');
    }

    expect(compiled.textContent).toContain('Con 7 jugadores habrá 2 impostores.');
    expect(compiled.textContent).toContain('De 3 a 6 jugadores: 1 · De 7 a 12 jugadores: 2');
  });

  it('should assign two impostors to a group of seven players', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego', 'Eva', 'Fran', 'Gus']);
      await clickButton('Repartir roles');

      let impostorCount = 0;
      for (let index = 0; index < 7; index += 1) {
        await holdRoleCard();
        if (compiled.textContent?.includes('Eres el impostor')) {
          impostorCount += 1;
          expect(compiled.querySelector('[data-testid="impostor-hint"]')?.textContent?.trim())
            .toBeTruthy();
        } else {
          expect(compiled.querySelector('[data-testid="secret-word"]')?.textContent?.trim())
            .toBeTruthy();
        }

        await clickButton(index === 6 ? 'Terminar reparto' : 'Siguiente participante');
      }

      expect(impostorCount).toBe(2);
      await clickButton('Iniciar votación');
      await addVotes('Ana', 4);
      await addVotes('Beto', 3);
      expect(compiled.textContent).toContain('7 / 7');
      expect(compiled.querySelector<HTMLButtonElement>('button[aria-label="Agregar un voto a Ana"]')?.disabled)
        .toBe(true);
      await clickButton('Ver resultado');
      await clickButton('Revelar solución');
      expect(compiled.textContent).toContain('Los impostores eran');
      expect(compiled.querySelectorAll('li .rounded-full')).toHaveLength(2);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should provide a unique secret word bank', () => {
    const categories = Object.entries(IMPOSTOR_WORDS);
    const entries = categories.flatMap(([category, words]) =>
      words.map((entry) => ({ ...entry, category })),
    );

    expect(categories.length).toBeGreaterThanOrEqual(10);
    expect(entries.length).toBeGreaterThan(60);
    expect(entries.every((entry) =>
      entry.word.trim() &&
      entry.hints.length >= 2 &&
      entry.hints.every((hint) => hint.trim()) &&
      entry.category.trim(),
    ))
      .toBe(true);
    expect(new Set(entries.map((entry) => entry.word)).size).toBe(entries.length);
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const hints = entries.flatMap((entry) => entry.hints);

    expect(new Set(hints.map(normalize)).size).toBe(hints.length);
    expect(entries.every((entry) =>
      entry.hints.every((hint) =>
        hint.trim().split(/\s+/).length <= 5 &&
        !normalize(hint).includes(normalize(entry.word)),
      ),
    ))
      .toBe(true);
  });

  it('should require a name for every player before continuing', async () => {
    await clickButton('Continuar');
    await clickButton('Revisar participantes');

    expect(compiled.textContent).toContain('Escribe el nombre de cada participante');
    expect(compiled.querySelector('ol')).toBeNull();
  });

  it('should reject duplicate names regardless of letter case or extra spaces', async () => {
    await clickButton('Continuar');
    const inputs = compiled.querySelectorAll<HTMLInputElement>('input[id^="player-name-"]');
    ['Ana', ' ana ', 'Cami', 'Diego'].forEach((name, index) => {
      inputs[index].value = name;
      inputs[index].dispatchEvent(new Event('input'));
    });
    await fixture.whenStable();
    fixture.detectChanges();
    await clickButton('Revisar participantes');

    expect(compiled.textContent).toContain('Cada participante debe tener un nombre diferente.');
    expect(compiled.querySelector('ol[aria-label="Participantes en orden de turno"]')).toBeNull();
    expect(inputs[0].getAttribute('aria-invalid')).toBe('true');
    expect(inputs[1].getAttribute('aria-invalid')).toBe('true');
  });

  it('should let players be edited, reordered, and removed', async () => {
    await enterNames(['Ana', 'Beto', 'Cami', 'Diego']);

    const moveBetoUp = compiled.querySelector<HTMLButtonElement>(
      'button[aria-label="Mover a Beto hacia arriba"]',
    );
    moveBetoUp?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector('ol')?.textContent?.indexOf('Beto'))
      .toBeLessThan(compiled.querySelector('ol')?.textContent?.indexOf('Ana') ?? -1);

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Editar a Beto"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    const editInput = compiled.querySelector<HTMLInputElement>('input[id^="edit-player-"]');
    expect(editInput).toBeTruthy();
    if (editInput) {
      editInput.value = 'Bea';
      editInput.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    fixture.detectChanges();
    await clickButton('Guardar');
    expect(compiled.textContent).toContain('Bea');

    compiled.querySelector<HTMLButtonElement>('button[aria-label="Eliminar a Diego"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.textContent).not.toContain('Diego');
    expect(compiled.querySelectorAll('ol li')).toHaveLength(3);
  });

  it('should never give a new participant a name already in use', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('+ Agregar jugador');
    await clickButton('Cancelar edición');
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Eliminar a Ana"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    await clickButton('+ Agregar jugador');
    await clickButton('Cancelar edición');

    const names = participantNames().map((item) => item.replace(/^\d+\s*/, '').split(/[↑↓]/)[0].trim());
    expect(names).toHaveLength(4);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(4);
  });

  it('should reject a duplicate name when editing a participant', async () => {
    await enterNames(['Ana', 'Beto', 'Cami', 'Diego']);
    compiled.querySelector<HTMLButtonElement>('button[aria-label="Editar a Beto"]')?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const editInput = compiled.querySelector<HTMLInputElement>('input[id^="edit-player-"]');
    expect(editInput).toBeTruthy();
    if (editInput) {
      editInput.value = '  ANA ';
      editInput.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    fixture.detectChanges();
    await clickButton('Guardar');

    expect(compiled.textContent).toContain('Ya existe un participante con ese nombre.');
    expect(compiled.querySelector('input[id^="edit-player-"]')).toBeTruthy();
    expect(compiled.querySelector('ol[aria-label="Participantes en orden de turno"]')?.textContent)
      .toContain('Beto');
  });

  it('should keep the visible role card text as its accessible name and describe how to use it', async () => {
    await enterNames(['Ana', 'Beto', 'Cami']);
    await clickButton('Repartir roles');

    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="impostor-card-button"]');
    expect(card).toBeTruthy();
    expect(card?.hasAttribute('aria-label')).toBe(false);
    expect(card?.hasAttribute('aria-live')).toBe(false);
    const descriptionId = card?.getAttribute('aria-describedby') ?? '';
    expect(compiled.querySelector(`#${descriptionId}`)?.textContent).toContain('Mantén presionada');
  });

  it('should show the active player and allow reordering during role review', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego']);
      await clickButton('Repartir roles');

      const activeParticipant = compiled.querySelector<HTMLElement>(
        'section[aria-labelledby="reveal-order-title"] [aria-current="step"]',
      );
      expect(activeParticipant?.textContent).toContain('Revisando');
      const currentName = compiled.querySelector('[data-testid="current-player-name"]')?.textContent;
      expect(activeParticipant?.textContent).toContain(currentName);

      compiled.querySelector<HTMLButtonElement>('button[aria-label="Mover a Beto hacia arriba"]')?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(compiled.textContent).toContain(currentName);
      expect(compiled.querySelector('[aria-current="step"]')?.textContent).toContain('Revisando');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should let every participant review their role exactly once after reordering mid-round', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      const reviewers: string[] = [];
      const currentName = () =>
        compiled.querySelector('[data-testid="current-player-name"]')?.textContent?.trim() ?? '';

      reviewers.push(currentName());
      await holdRoleCard();
      await clickButton('Siguiente participante');
      expect(currentName()).toBe('Beto');

      compiled.querySelector<HTMLButtonElement>('button[aria-label="Mover a Cami hacia arriba"]')?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(currentName()).toBe('Beto');
      expect(compiled.textContent).toContain('Jugador 2 de 3');
      expect(compiled.textContent).toContain('Siguiente participante');
      expect(compiled.textContent).not.toContain('Terminar reparto');

      for (let step = 0; step < 5 && !compiled.textContent?.includes('¡A debatir!'); step += 1) {
        reviewers.push(currentName());
        await holdRoleCard();
        await clickButton(
          compiled.textContent?.includes('Terminar reparto') ? 'Terminar reparto' : 'Siguiente participante',
        );
      }

      expect(compiled.textContent).toContain('¡A debatir!');
      expect([...reviewers].sort()).toEqual(['Ana', 'Beto', 'Cami']);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should restart role assignment when a participant is removed mid-round', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego']);
      await clickButton('Repartir roles');
      await holdRoleCard();
      expect(compiled.querySelector('[data-testid="secret-word"]')).toBeTruthy();

      compiled.querySelector<HTMLButtonElement>('button[aria-label="Eliminar a Diego"]')?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(compiled.textContent)
        .toContain('Se eliminó un participante. Reparte los roles de nuevo para continuar.');
      expect(compiled.textContent).toContain('Orden de participantes');
      expect(compiled.querySelector('[data-testid="secret-word"]')).toBeNull();
      expect(compiled.querySelectorAll('ol[aria-label="Participantes en orden de turno"] li')).toHaveLength(3);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should privately deal a word or impostor role and reveal the answer after everyone', async () => {
    const randomSpy = vi
      .spyOn(Math, 'random')
      .mockReturnValueOnce(0.999999)
      .mockReturnValueOnce(0.999999)
      .mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      await holdRoleCard();

      expect(compiled.textContent).toContain('Eres el impostor');
      expect(compiled.querySelector('[data-testid="impostor-card"]')?.classList.contains('is-flipped'))
        .toBe(true);
      expect(compiled.querySelector('[data-testid="impostor-category"]')?.textContent?.trim())
        .toBe('Lugares');
      expect(compiled.querySelector('[data-testid="impostor-hint"]')?.textContent?.trim())
        .toBe(IMPOSTOR_WORDS.Lugares[0].hints[0]);
      expect(compiled.querySelector('[data-testid="secret-word"]')).toBeNull();
      await releaseRoleCard();
      expect(compiled.querySelector('[data-testid="impostor-category"]')).toBeNull();
      expect(compiled.querySelector('[data-testid="impostor-hint"]')).toBeNull();
      await clickButton('Siguiente participante');
      expect(compiled.querySelector('[data-testid="impostor-card"]')?.classList.contains('is-flipped'))
        .toBe(false);
      await holdRoleCard();
      expect(compiled.querySelector('[data-testid="secret-word"]')?.textContent?.trim())
        .toBe('Aeropuerto');
      await clickButton('Siguiente participante');
      await holdRoleCard();
      expect(compiled.querySelector('[data-testid="secret-word"]')?.textContent?.trim())
        .toBe('Aeropuerto');
      await clickButton('Terminar reparto');

      expect(compiled.textContent).toContain('¡A debatir!');
      expect(compiled.textContent).not.toContain('Aeropuerto');
      await clickButton('Iniciar votación');
      expect(compiled.querySelector('ol[aria-label="Votos por participante"]')).toBeTruthy();
      expect(compiled.querySelector<HTMLButtonElement>('button[aria-label="Quitar un voto a Beto"]')?.disabled)
        .toBe(true);
      expect(
        Array.from(compiled.querySelectorAll<HTMLButtonElement>('button'))
          .find((button) => button.textContent?.includes('Ver resultado'))?.disabled,
      ).toBe(true);
      await addVotes('Ana', 2);
      await addVotes('Beto', 1);
      expect(compiled.textContent).toContain('3 / 3');
      expect(compiled.querySelector<HTMLButtonElement>('button[aria-label="Agregar un voto a Cami"]')?.disabled)
        .toBe(true);
      await clickButton('Quitar un voto a Beto');
      expect(compiled.textContent).toContain('2 / 3');
      await clickButton('Agregar un voto a Beto');
      expect(compiled.textContent).toContain('3 / 3');
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('¡Encontraron al impostor!');
      expect(compiled.textContent).not.toContain('Los impostores');
      expect(compiled.querySelector('li')?.textContent).toContain('Impostor');
      await clickButton('Revelar solución');
      expect(compiled.textContent).toContain('Aeropuerto');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should report a tie when impostor and non-impostor share the highest vote count', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      for (let index = 0; index < 3; index += 1) {
        await holdRoleCard();
        await clickButton(index === 2 ? 'Terminar reparto' : 'Siguiente participante');
      }
      await clickButton('Iniciar votación');
      await addVotes('Ana', 1);
      await addVotes('Beto', 1);
      await addVotes('Cami', 1);
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('La votación quedó empatada');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should report that the impostor escaped when a non-impostor leads the vote', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      await clickButton('Repartir roles');
      for (let index = 0; index < 3; index += 1) {
        await holdRoleCard();
        await clickButton(index === 2 ? 'Terminar reparto' : 'Siguiente participante');
      }
      await clickButton('Iniciar votación');
      await addVotes('Ana', 2);
      await addVotes('Cami', 1);
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('El impostor escapó');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should report that both impostors were found when they share the highest vote count', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego', 'Eva', 'Fran', 'Gus']);
      await clickButton('Repartir roles');
      for (let index = 0; index < 7; index += 1) {
        await holdRoleCard();
        await clickButton(index === 6 ? 'Terminar reparto' : 'Siguiente participante');
      }
      await clickButton('Iniciar votación');
      await addVotes('Ana', 1);
      await addVotes('Beto', 3);
      await addVotes('Cami', 3);
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('¡Encontraron a todos!');
      await clickButton('Revelar solución');
      expect(compiled.textContent).toContain('Los impostores eran');
      expect(compiled.textContent).toContain('Beto');
      expect(compiled.textContent).toContain('Cami');
    } finally {
      randomSpy.mockRestore();
    }
  });
  it('should report a partial catch when only one of two impostors leads the vote', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego', 'Eva', 'Fran', 'Gus']);
      await clickButton('Repartir roles');
      await dealAllRoles(7);
      await clickButton('Iniciar votación');
      await addVotes('Beto', 3);
      await addVotes('Ana', 1);
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('Atraparon a uno de los impostores');
      expect(compiled.textContent).not.toContain('escap');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should use plural wording when two impostors escape', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego', 'Eva', 'Fran', 'Gus']);
      await clickButton('Repartir roles');
      await dealAllRoles(7);
      await clickButton('Iniciar votación');
      await addVotes('Ana', 3);
      await clickButton('Ver resultado');

      expect(compiled.textContent).toContain('Los impostores escaparon');
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should give each of two impostors a different hint', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami', 'Diego', 'Eva', 'Fran', 'Gus']);
      await clickButton('Repartir roles');
      const hints: string[] = [];
      for (let index = 0; index < 7; index += 1) {
        await holdRoleCard();
        const hint = compiled.querySelector('[data-testid="impostor-hint"]')?.textContent?.trim();
        if (hint) {
          hints.push(hint);
        }
        await clickButton(index === 6 ? 'Terminar reparto' : 'Siguiente participante');
      }

      expect(hints).toHaveLength(2);
      expect(new Set(hints).size).toBe(2);
      expect(hints.every((hint) => IMPOSTOR_WORDS.Lugares[0].hints.includes(hint))).toBe(true);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it('should not repeat the secret word in the next round', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(0);

    try {
      await enterNames(['Ana', 'Beto', 'Cami']);
      const secretWords: string[] = [];
      for (let round = 0; round < 2; round += 1) {
        await clickButton(round === 0 ? 'Repartir roles' : 'Nueva ronda');
        await holdRoleCard();
        secretWords.push(
          compiled.querySelector('[data-testid="secret-word"]')?.textContent?.trim() ?? '',
        );
        await releaseRoleCard();
        await clickButton('Siguiente participante');
        await dealAllRoles(2);
        await clickButton('Iniciar votación');
        await addVotes('Ana', 1);
        await clickButton('Ver resultado');
      }

      expect(secretWords[0]).toBe('Aeropuerto');
      expect(secretWords[1]).toBeTruthy();
      expect(secretWords[1]).not.toBe(secretWords[0]);
    } finally {
      randomSpy.mockRestore();
    }
  });
});

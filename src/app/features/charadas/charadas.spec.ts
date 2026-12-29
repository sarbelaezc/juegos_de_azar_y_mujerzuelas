import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Charadas } from './charadas';
import { CHARADES_WORDS } from './charadas-words';
import { installFakeWakeLock } from '../../../testing/fake-wake-lock';

describe('Charadas page', () => {
  it('should render the Charadas page', async () => {
    await TestBed.configureTestingModule({
      imports: [Charadas],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(Charadas);
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Charadas');
    expect(compiled.querySelector('a[routerLink="/"]')).toBeTruthy();
  });
});

describe('Charadas game', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Charadas>>;
  let compiled: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Charadas],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Charadas);
    await fixture.whenStable();
    fixture.detectChanges();
    compiled = fixture.nativeElement as HTMLElement;
  });

  it('shows a compact heading while playing', async () => {
    const button = (text: string) =>
      Array.from(compiled.querySelectorAll('button')).find((candidate) =>
        candidate.textContent?.includes(text),
      );
    expect(compiled.textContent).toContain('Actúa la palabra sin hablar');

    button('Empezar a jugar')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.textContent).not.toContain('Actúa la palabra sin hablar');
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Charadas');
    expect(button('¿Cómo se juega?')).toBeTruthy();

    button('Cambiar dificultad')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.textContent).toContain('Actúa la palabra sin hablar');
  });

  it('should provide a word bank for every difficulty', () => {
    expect(CHARADES_WORDS.facil.length).toBeGreaterThan(0);
    expect(CHARADES_WORDS.intermedio.length).toBeGreaterThan(0);
    expect(CHARADES_WORDS.dificil.length).toBeGreaterThan(0);
    expect(new Set(CHARADES_WORDS.facil).size).toBe(CHARADES_WORDS.facil.length);
    expect(new Set(CHARADES_WORDS.intermedio).size).toBe(CHARADES_WORDS.intermedio.length);
    expect(new Set(CHARADES_WORDS.dificil).size).toBe(CHARADES_WORDS.dificil.length);
    expect(Object.values(CHARADES_WORDS).flat().every((word) => word.trim().split(/\s+/).length <= 6))
      .toBe(true);
  });

  it('should reveal the word only while the card is held', async () => {
    const startButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Empezar a jugar'));
    startButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Siguiente palabra');
    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeNull();
    const nextButton = Array.from(compiled.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.includes('Siguiente palabra'));
    expect(nextButton?.disabled).toBe(true);
    expect(nextButton?.className).toContain('disabled:bg-stone-100');
    expect(compiled.querySelector('#next-word-help')?.textContent)
      .toContain('Mantén presionada la tarjeta');
    const remainingBeforeReveal = compiled.querySelector('[aria-live="polite"]')?.textContent;
    nextButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector('[aria-live="polite"]')?.textContent).toBe(remainingBeforeReveal);

    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card"]');
    card?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Siguiente palabra');
    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeTruthy();
    expect(compiled.querySelector('[data-testid="charades-card"]')?.classList.contains('is-flipped'))
      .toBe(true);
    expect(nextButton?.disabled).toBe(false);
    expect(compiled.querySelector('#next-word-help')?.textContent)
      .toContain('Ya puedes pasar a la siguiente palabra');
    const cardAnimationBeforeNext = compiled
      .querySelector<HTMLButtonElement>('[data-testid="charades-card-button"]')
      ?.classList.contains('word-change-a');

    card?.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="charades-card"]')?.classList.contains('is-flipped'))
      .toBe(false);
    expect(nextButton?.disabled).toBe(false);
    nextButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card-button"]')
      ?.classList.contains('word-change-a')).toBe(!cardAnimationBeforeNext);
    expect(compiled.querySelector('[aria-live="polite"]')?.textContent)
      .not.toBe(remainingBeforeReveal);
  });

  it('should keep the visible card text as its accessible name and describe how to use it', async () => {
    const startButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Empezar a jugar'));
    startButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card-button"]');
    expect(card).toBeTruthy();
    expect(card?.hasAttribute('aria-label')).toBe(false);
    expect(card?.hasAttribute('aria-live')).toBe(false);
    const descriptionId = card?.getAttribute('aria-describedby') ?? '';
    expect(compiled.querySelector(`#${descriptionId}`)?.textContent).toContain('Mantén presionada');
  });

  it('should hide the word when the pointer interaction is cancelled', async () => {
    const startButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Empezar a jugar'));
    startButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card"]');
    card?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeTruthy();

    card?.dispatchEvent(new Event('pointercancel', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeNull();
    expect(card?.classList.contains('is-flipped')).toBe(false);
  });

  it('should support holding and releasing the card with the keyboard', async () => {
    const startButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Empezar a jugar'));
    startButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const card = compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card-button"]');
    card?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeTruthy();

    card?.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="charades-card"]')?.classList.contains('is-flipped'))
      .toBe(false);
  });

  it('should not repeat a prompt across difficulties, ignoring accents and letter case', () => {
    const normalize = (value: string) =>
      value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
    const prompts = Object.values(CHARADES_WORDS).flat().map(normalize);

    expect(new Set(prompts).size).toBe(prompts.length);
  });

  it('should keep the screen awake only while a game is in progress', async () => {
    const wakeLock = installFakeWakeLock();

    try {
      expect(wakeLock.isHeld()).toBe(false);
      const startButton = Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes('Empezar a jugar'));
      startButton?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(wakeLock.request).toHaveBeenCalledWith('screen');
      expect(wakeLock.isHeld()).toBe(true);

      const changeDifficulty = Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes('Cambiar dificultad'));
      changeDifficulty?.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(wakeLock.isHeld()).toBe(false);
    } finally {
      wakeLock.uninstall();
    }
  });

  it('should move focus to the card when the game starts and back to the setup heading', async () => {
    const button = (text: string) =>
      Array.from(compiled.querySelectorAll('button')).find((candidate) =>
        candidate.textContent?.includes(text),
      );

    button('Empezar a jugar')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.activeElement?.getAttribute('data-testid')).toBe('charades-card-button');

    button('Cambiar dificultad')?.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(document.activeElement?.textContent?.trim()).toBe('Elige la dificultad');
  });

  it('should update the selected difficulty and word bank size', async () => {
    const intermediateButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Intermedio'));
    intermediateButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(intermediateButton?.getAttribute('aria-pressed')).toBe('true');
    expect(compiled.textContent).toContain(`${CHARADES_WORDS.intermedio.length} palabras`);
    expect(compiled.textContent).toContain('Personajes, acciones y situaciones conocidas.');
  });

  it('should not repeat a word before the selected bank is exhausted', async () => {
    const startButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Empezar a jugar'));
    startButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    const words = new Set<string>();
    const wordCount = CHARADES_WORDS.facil.length;

    for (let index = 0; index < wordCount; index += 1) {
      const card = compiled.querySelector<HTMLButtonElement>('[data-testid="charades-card"]');
      card?.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
      await fixture.whenStable();
      fixture.detectChanges();

      const word = compiled.querySelector('[data-testid="charades-word"]')?.textContent?.trim();
      expect(word).toBeTruthy();
      words.add(word ?? '');

      card?.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
      await fixture.whenStable();
      fixture.detectChanges();

      const nextButton = Array.from(compiled.querySelectorAll('button'))
        .find((button) => button.textContent?.includes('Siguiente palabra'));
      nextButton?.click();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    expect(words).toHaveLength(wordCount);
    expect(compiled.textContent).toContain('¡Banco completado!');

    const restartButton = Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Jugar de nuevo'));
    restartButton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.textContent).not.toContain('¡Banco completado!');
    expect(compiled.textContent).toContain(`${wordCount - 1} palabras restantes`);
    expect(compiled.querySelector('[data-testid="charades-word"]')).toBeNull();
  });
});

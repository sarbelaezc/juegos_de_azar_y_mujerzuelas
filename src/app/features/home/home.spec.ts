import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Home } from './home';

/** Clases de cada tarjeta de juego, para comprobar que todas comparten el mismo estilo. */
function gameCardClasses(compiled: HTMLElement): string[] {
  return Array.from(compiled.querySelectorAll('[data-testid="game-card"]')).map(
    (card) => card.className,
  );
}

describe('Home', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should render the home page and game cards', async () => {
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Elige un juego');
    expect(compiled.querySelectorAll('[data-testid="game-card"]')).toHaveLength(2);
    expect(compiled.querySelectorAll('[data-testid="game-card"] h2')).toHaveLength(2);
    expect(compiled.querySelector('h3')).toBeNull();
    expect(compiled.textContent).toContain('02 juegos');
    const [firstCard, ...otherCards] = gameCardClasses(compiled);
    expect(otherCards.every((classes) => classes === firstCard)).toBe(true);
    const gameCards = compiled.querySelectorAll<HTMLAnchorElement>('[data-testid="game-card"]');
    expect(gameCards[0].getAttribute('href')).toBe('/charadas');
    expect(gameCards[1].getAttribute('href')).toBe('/impostor');
    expect(gameCards[0].textContent).toContain('Jugar ahora');
    expect(gameCards[1].textContent).toContain('Jugar ahora');
    expect(compiled.querySelectorAll('[data-testid="game-card"] a')).toHaveLength(0);
    expect(compiled.textContent).toContain('2+ jugadores');
    expect(compiled.textContent).toContain('3–12 jugadores');
    const repositoryLink = compiled.querySelector<HTMLAnchorElement>('footer a');
    expect(repositoryLink?.getAttribute('href'))
      .toBe('https://github.com/sarbelaezc/juegos_de_azar_y_mujerzuelas');
    expect(repositoryLink?.getAttribute('rel')).toContain('noopener');
    expect(repositoryLink?.getAttribute('aria-label')).toContain('GitHub');
    expect(repositoryLink?.querySelector('svg')).toBeTruthy();
    expect(repositoryLink?.textContent?.trim()).toBe('');
  });
});

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CharadasGame } from '../../charadas-game';

@Component({
  selector: 'app-charadas-finished',
  template: `
    <div class="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8" aria-live="polite">
      <p class="mb-2 font-display text-3xl font-medium text-ink">¡Banco completado!</p>
      <p class="mb-6 text-sm leading-6 text-muted">
        Ya salieron todas las palabras de esta dificultad. Puedes volver a empezar para mezclarlas
        de nuevo o elegir otro nivel.
      </p>
      <div class="flex flex-col justify-center gap-3 sm:flex-row">
        <button
          class="rounded-xl bg-accent-dark px-5 py-3 font-bold text-white transition hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-dark"
          type="button"
          (click)="game.restartGame()"
        >
          Jugar de nuevo
        </button>
        <button
          class="rounded-xl border border-line-strong bg-white px-5 py-3 font-bold text-ink transition hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-dark"
          type="button"
          (click)="game.backToSetup()"
        >
          Cambiar dificultad
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharadasFinished {
  protected readonly game = inject(CharadasGame);
}

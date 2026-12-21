import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CharadasGame } from '../../charadas-game';

@Component({
  selector: 'app-charadas-finished',
  template: `
    <div class="card p-6 text-center sm:p-8" aria-live="polite">
      <p class="mb-2 font-display text-3xl font-medium text-ink" data-stage-focus>¡Banco completado!</p>
      <p class="mb-6 text-sm leading-6 text-muted">
        Ya salieron todas las palabras de esta dificultad. Puedes volver a empezar para mezclarlas
        de nuevo o elegir otro nivel.
      </p>
      <div class="flex flex-col justify-center gap-3 sm:flex-row">
        <button
          class="btn-primary"
          type="button"
          (click)="game.restartGame()"
        >
          Jugar de nuevo
        </button>
        <button
          class="btn-secondary"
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

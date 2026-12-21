import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-discussion',
  template: `
    <div class="card p-5 shadow-card sm:p-7">
      <p class="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-accent-dark">Todos conocen su rol</p>
      <h2 class="mb-3 font-display text-3xl font-medium text-ink sm:text-4xl" data-stage-focus>¡A debatir!</h2>
      <p class="mb-6 text-sm leading-6 text-muted">
        Den pistas sin decir la palabra exacta y conversen para descubrir quién está improvisando.
      </p>

      <div class="flex flex-col gap-3 sm:flex-row">
        <button
          class="flex-1 btn-primary"
          type="button"
          (click)="game.startVoting()"
        >
          Iniciar votación
        </button>
        <button
          class="btn-secondary"
          type="button"
          (click)="game.returnToPlayers()"
        >
          Editar participantes
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorDiscussion {
  protected readonly game = inject(ImpostorGame);
}

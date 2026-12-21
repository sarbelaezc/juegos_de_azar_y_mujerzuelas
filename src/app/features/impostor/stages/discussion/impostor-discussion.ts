import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-discussion',
  template: `
    <div class="rounded-2xl border border-line bg-surface p-5 shadow-[0_10px_30px_rgb(49_41_28_/_3%)] sm:p-7">
      <p class="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-accent-dark">Todos conocen su rol</p>
      <h2 class="mb-3 font-display text-3xl font-medium text-ink sm:text-4xl">¡A debatir!</h2>
      <p class="mb-6 text-sm leading-6 text-muted">
        Den pistas sin decir la palabra exacta y conversen para descubrir quién está improvisando.
      </p>

      <div class="flex flex-col gap-3 sm:flex-row">
        <button
          class="flex-1 rounded-xl bg-accent-dark px-5 py-3 font-bold text-white transition hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-dark"
          type="button"
          (click)="game.startVoting()"
        >
          Iniciar votación
        </button>
        <button
          class="rounded-xl border border-line-strong bg-white px-5 py-3 font-bold text-ink transition hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-dark"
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

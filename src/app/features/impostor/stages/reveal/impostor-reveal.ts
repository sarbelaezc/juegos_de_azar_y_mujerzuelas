import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { focusElement } from '../../../../shared/focus/focus';
import { HoldToReveal } from '../../../../shared/hold-to-reveal/hold-to-reveal';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-reveal',
  imports: [HoldToReveal],
  templateUrl: './impostor-reveal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorReveal {
  protected readonly game = inject(ImpostorGame);
  /** Quién ya mantuvo presionada su tarjeta; por id, para que reordenar no lo pierda. */
  private readonly injector = inject(Injector);
  private readonly turn = viewChild<ElementRef<HTMLElement>>('turn');
  private readonly heldPlayerId = signal<number | null>(null);
  protected readonly canPass = computed(
    () => this.heldPlayerId() === this.game.currentPlayer()?.id,
  );

  protected reveal(playerId: number): void {
    this.heldPlayerId.set(playerId);
    this.game.revealCard();
  }

  protected passToNextPlayer(): void {
    // El botón deshabilitado no basta: un doble toque puede llegar antes de que se repinte.
    if (!this.canPass()) {
      return;
    }

    this.game.passToNextPlayer();
    // El botón queda deshabilitado y perdería el foco: va al turno nuevo, que además lo anuncia.
    // Al terminar el reparto, el foco lo mueve el cambio de etapa.
    if (this.game.stage() === 'reveal') {
      afterNextRender(() => this.focusTurn(), { injector: this.injector });
    }
  }

  private focusTurn(): void {
    const turn = this.turn()?.nativeElement;
    if (!turn) {
      return;
    }
    // El desplazamiento propio de focus() centra el elemento y puede cortar la tarjeta que
    // está debajo; 'nearest' mueve lo justo.
    focusElement(turn, { preventScroll: true });
    turn.scrollIntoView?.({ block: 'nearest' });
  }
}

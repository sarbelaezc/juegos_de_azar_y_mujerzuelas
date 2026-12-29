import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
    if (this.canPass()) {
      this.game.passToNextPlayer();
    }
  }
}

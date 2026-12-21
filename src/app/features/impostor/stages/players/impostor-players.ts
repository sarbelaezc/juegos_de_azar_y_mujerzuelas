import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-players',
  imports: [ReactiveFormsModule],
  templateUrl: './impostor-players.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorPlayers {
  protected readonly game = inject(ImpostorGame);
  protected readonly editName = new FormControl('', { nonNullable: true });

  constructor() {
    effect(() => {
      const playerId = this.game.editingPlayerId();
      const player = untracked(() => this.game.players().find(({ id }) => id === playerId));
      if (player) {
        this.editName.setValue(player.name);
      }
    });
  }

  protected saveEditing(): void {
    this.game.saveEditing(this.editName.value);
  }
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameIcon } from '../../../../shared/game-icon/game-icon';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-results',
  imports: [GameIcon],
  templateUrl: './impostor-results.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorResults {
  protected readonly game = inject(ImpostorGame);
  protected readonly confetti = Array.from({ length: 18 });
}

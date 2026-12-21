import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-voting',
  imports: [],
  templateUrl: './impostor-voting.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorVoting {
  protected readonly game = inject(ImpostorGame);
}

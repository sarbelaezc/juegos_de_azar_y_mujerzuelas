import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ImpostorGame } from '../../impostor-game';

@Component({
  selector: 'app-impostor-results',
  imports: [],
  templateUrl: './impostor-results.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpostorResults {
  protected readonly game = inject(ImpostorGame);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
}

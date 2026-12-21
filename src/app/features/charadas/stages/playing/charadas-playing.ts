import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HoldToReveal } from '../../../../shared/hold-to-reveal/hold-to-reveal';
import { CharadasGame } from '../../charadas-game';

@Component({
  selector: 'app-charadas-playing',
  imports: [HoldToReveal],
  templateUrl: './charadas-playing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharadasPlaying {
  protected readonly game = inject(CharadasGame);
}

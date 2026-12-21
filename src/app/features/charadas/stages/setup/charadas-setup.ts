import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CharadasGame } from '../../charadas-game';

@Component({
  selector: 'app-charadas-setup',
  imports: [],
  templateUrl: './charadas-setup.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharadasSetup {
  protected readonly game = inject(CharadasGame);
}

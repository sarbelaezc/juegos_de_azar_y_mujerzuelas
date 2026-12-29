import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { focusOnStageChange } from '../../shared/focus/focus';
import { HowToPlay } from '../../shared/how-to-play/how-to-play';
import { ScreenWakeLock } from '../../shared/screen-wake-lock/screen-wake-lock';
import { SiteHeader } from '../../shared/site-header/site-header';
import { CharadasGame } from './charadas-game';
import { CharadasFinished } from './stages/finished/charadas-finished';
import { CharadasPlaying } from './stages/playing/charadas-playing';
import { CharadasSetup } from './stages/setup/charadas-setup';

@Component({
  selector: 'app-charadas',
  imports: [SiteHeader, HowToPlay, CharadasSetup, CharadasPlaying, CharadasFinished],
  providers: [CharadasGame],
  templateUrl: './charadas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Charadas {
  protected readonly game = inject(CharadasGame);

  constructor() {
    focusOnStageChange(() => this.game.stage());
    inject(ScreenWakeLock).keepAwakeWhile(() => this.game.started());
  }
}

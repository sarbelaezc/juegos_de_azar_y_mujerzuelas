import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { focusOnStageChange } from '../../shared/focus/focus';
import { GameIcon } from '../../shared/game-icon/game-icon';
import { HowToPlay } from '../../shared/how-to-play/how-to-play';
import { LeaveGame } from '../../shared/leave-game/leave-game';
import { ScreenWakeLock } from '../../shared/screen-wake-lock/screen-wake-lock';
import { SiteHeader } from '../../shared/site-header/site-header';
import { CharadasGame } from './charadas-game';
import { CharadasFinished } from './stages/finished/charadas-finished';
import { CharadasPlaying } from './stages/playing/charadas-playing';
import { CharadasSetup } from './stages/setup/charadas-setup';

@Component({
  selector: 'app-charadas',
  imports: [SiteHeader, GameIcon, HowToPlay, CharadasSetup, CharadasPlaying, CharadasFinished],
  providers: [CharadasGame],
  templateUrl: './charadas.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Charadas {
  protected readonly game = inject(CharadasGame);
  /** Con la partida en marcha el encabezado se reduce a una fila. */
  protected readonly compact = computed(() => this.game.stage() !== 'setup');

  constructor() {
    focusOnStageChange(() => this.game.stage());
    inject(ScreenWakeLock).keepAwakeWhile(() => this.game.started());
    inject(LeaveGame).confirmWhile(() => this.game.stage() === 'playing');
  }
}

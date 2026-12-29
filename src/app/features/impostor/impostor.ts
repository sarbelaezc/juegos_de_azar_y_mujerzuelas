import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { focusOnStageChange } from '../../shared/focus/focus';
import { GameIcon } from '../../shared/game-icon/game-icon';
import { HowToPlay } from '../../shared/how-to-play/how-to-play';
import { LeaveGame } from '../../shared/leave-game/leave-game';
import { ScreenWakeLock } from '../../shared/screen-wake-lock/screen-wake-lock';
import { SiteHeader } from '../../shared/site-header/site-header';
import { GameStage, ImpostorGame } from './impostor-game';
import { ImpostorDiscussion } from './stages/discussion/impostor-discussion';
import { ImpostorPlayers } from './stages/players/impostor-players';
import { ImpostorResults } from './stages/results/impostor-results';
import { ImpostorReveal } from './stages/reveal/impostor-reveal';
import { ImpostorSetup } from './stages/setup/impostor-setup';
import { ImpostorVoting } from './stages/voting/impostor-voting';

/** Etapas en las que salir de la página hace perder la ronda. */
const ROUND_STAGES = new Set<GameStage>(['reveal', 'discussion', 'voting']);
const SETUP_STAGES = new Set<GameStage>(['count', 'names', 'players']);

@Component({
  selector: 'app-impostor',
  imports: [
    SiteHeader,
    GameIcon,
    HowToPlay,
    ImpostorSetup,
    ImpostorPlayers,
    ImpostorReveal,
    ImpostorDiscussion,
    ImpostorVoting,
    ImpostorResults,
  ],
  providers: [ImpostorGame],
  templateUrl: './impostor.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Impostor {
  protected readonly game = inject(ImpostorGame);
  /** Con la partida en marcha el encabezado se reduce a una fila. */
  protected readonly compact = computed(() => !SETUP_STAGES.has(this.game.stage()));

  constructor() {
    focusOnStageChange(() => this.game.stage());
    inject(ScreenWakeLock).keepAwakeWhile(() => !SETUP_STAGES.has(this.game.stage()));
    inject(LeaveGame).confirmWhile(() => ROUND_STAGES.has(this.game.stage()));
  }
}

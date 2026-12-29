import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { focusOnStageChange } from '../../shared/focus/focus';
import { HowToPlay } from '../../shared/how-to-play/how-to-play';
import { ScreenWakeLock } from '../../shared/screen-wake-lock/screen-wake-lock';
import { SiteHeader } from '../../shared/site-header/site-header';
import { GameStage, ImpostorGame } from './impostor-game';
import { ImpostorDiscussion } from './stages/discussion/impostor-discussion';
import { ImpostorPlayers } from './stages/players/impostor-players';
import { ImpostorResults } from './stages/results/impostor-results';
import { ImpostorReveal } from './stages/reveal/impostor-reveal';
import { ImpostorSetup } from './stages/setup/impostor-setup';
import { ImpostorVoting } from './stages/voting/impostor-voting';

const SETUP_STAGES = new Set<GameStage>(['count', 'names', 'players']);

@Component({
  selector: 'app-impostor',
  imports: [
    SiteHeader,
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
  }
}

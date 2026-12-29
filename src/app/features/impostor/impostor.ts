import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { focusOnStageChange } from '../../shared/focus/focus';
import { HowToPlay } from '../../shared/how-to-play/how-to-play';
import { ScreenWakeLock } from '../../shared/screen-wake-lock/screen-wake-lock';
import { SiteHeader } from '../../shared/site-header/site-header';
import { ImpostorGame } from './impostor-game';
import { ImpostorDiscussion } from './stages/discussion/impostor-discussion';
import { ImpostorPlayers } from './stages/players/impostor-players';
import { ImpostorResults } from './stages/results/impostor-results';
import { ImpostorReveal } from './stages/reveal/impostor-reveal';
import { ImpostorSetup } from './stages/setup/impostor-setup';
import { ImpostorVoting } from './stages/voting/impostor-voting';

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

  constructor() {
    focusOnStageChange(() => this.game.stage());
    const setupStages = new Set(['count', 'names', 'players']);
    inject(ScreenWakeLock).keepAwakeWhile(() => !setupStages.has(this.game.stage()));
  }
}

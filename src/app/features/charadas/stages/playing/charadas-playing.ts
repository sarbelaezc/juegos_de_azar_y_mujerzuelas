import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';
import { FitText } from '../../../../shared/fit-text/fit-text';
import { focusInPlace } from '../../../../shared/focus/focus';
import { HoldToReveal } from '../../../../shared/hold-to-reveal/hold-to-reveal';
import { CharadasGame } from '../../charadas-game';

@Component({
  selector: 'app-charadas-playing',
  imports: [HoldToReveal, FitText],
  templateUrl: './charadas-playing.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharadasPlaying {
  protected readonly game = inject(CharadasGame);
  private readonly injector = inject(Injector);
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  protected nextWord(): void {
    this.game.nextWord();
    // El botón queda deshabilitado y perdería el foco: vuelve a la tarjeta. Al terminar el banco,
    // el foco lo mueve el cambio de etapa.
    if (this.game.stage() === 'playing') {
      afterNextRender(() => focusInPlace(this.card()?.nativeElement), { injector: this.injector });
    }
  }
}

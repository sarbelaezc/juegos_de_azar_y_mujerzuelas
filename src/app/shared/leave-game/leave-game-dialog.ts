import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';
import { LeaveGame } from './leave-game';

/** Diálogo «¿Salir de la partida?». Cerrarlo de cualquier otra forma es seguir jugando. */
@Component({
  selector: 'app-leave-game-dialog',
  template: `
    <dialog
      #dialog
      class="m-auto w-[calc(100%-2rem)] max-w-md card p-0 text-ink shadow-card backdrop:bg-black/60"
      aria-labelledby="leave-game-title"
      aria-describedby="leave-game-text"
      (close)="onClose()"
      (click)="closeFromBackdrop($event)"
    >
      @if (leaveGame.asking()) {
        <div class="p-5 sm:p-7">
          <h2 id="leave-game-title" class="mb-2 font-display text-3xl font-medium" tabindex="-1" autofocus>
            ¿Salir de la partida?
          </h2>
          <p id="leave-game-text" class="mb-6 text-base leading-7 text-muted">
            Se perderá lo que llevan jugado.
          </p>
          <div class="flex flex-col gap-3 sm:flex-row">
            <button class="flex-1 btn-primary" type="button" (click)="answer(false)">Seguir jugando</button>
            <button class="flex-1 btn-secondary" type="button" (click)="answer(true)">Salir</button>
          </div>
        </div>
      }
    </dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveGameDialog {
  protected readonly leaveGame = inject(LeaveGame);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private answered = false;

  constructor() {
    const injector = inject(Injector);
    effect(() => {
      if (this.leaveGame.asking()) {
        // Con el contenido ya pintado, para que el foco llegue al título.
        afterNextRender(
          () => {
            const dialog = this.dialog().nativeElement;
            if (!dialog.open) {
              dialog.showModal();
            }
          },
          { injector },
        );
      }
    });
  }

  protected answer(leave: boolean): void {
    this.answered = true;
    this.leaveGame.answer(leave);
    this.dialog().nativeElement.close();
  }

  /** Cerrado con Escape. Tras un botón ya hay respuesta, y este evento puede llegar tarde. */
  protected onClose(): void {
    if (!this.answered) {
      this.leaveGame.answer(false);
    }
    this.answered = false;
  }

  /** El contenido cubre todo el diálogo: un clic directo sobre él es un clic en el fondo. */
  protected closeFromBackdrop(event: Event): void {
    if (event.target === this.dialog().nativeElement) {
      this.answer(false);
    }
  }
}

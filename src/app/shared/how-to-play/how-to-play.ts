import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Botón "¿Cómo se juega?" que abre las reglas en un diálogo, sin salir de la partida. Las reglas
 * van como contenido: un `<li>` por paso.
 */
@Component({
  selector: 'app-how-to-play',
  template: `
    <button
      class="min-h-11 rounded text-sm font-bold text-accent-dark underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-dark sm:text-base"
      type="button"
      aria-haspopup="dialog"
      (click)="show()"
    >
      ¿Cómo se juega?
    </button>

    <dialog
      #dialog
      class="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto overscroll-contain card p-0 text-ink shadow-card backdrop:bg-black/60"
      aria-labelledby="how-to-play-title"
      (close)="open.set(false)"
      (click)="closeFromBackdrop($event)"
    >
      @if (open()) {
        <div class="p-5 sm:p-7">
          <!-- Recibe el foco al abrir: si lo tomara el botón del final, en pantallas pequeñas
               el diálogo se abriría desplazado hacia abajo. -->
          <h2
            id="how-to-play-title"
            class="mb-4 font-display text-3xl font-medium"
            tabindex="-1"
            autofocus
          >
            Cómo se juega {{ game() }}
          </h2>
          <ol class="mb-6 list-decimal space-y-3 pl-5 text-base leading-7 marker:font-bold marker:text-accent-dark">
            <ng-content />
          </ol>
          <button class="w-full btn-primary" type="button" (click)="dialog.close()">Entendido</button>
        </div>
      }
    </dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowToPlay {
  /** Nombre del juego, para el título del diálogo. */
  readonly game = input.required<string>();

  protected readonly open = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly injector = inject(Injector);

  protected show(): void {
    this.open.set(true);
    // Se abre con las reglas ya pintadas, para que el foco llegue al título.
    afterNextRender(() => this.dialog().nativeElement.showModal(), { injector: this.injector });
  }

  /** El contenido cubre todo el diálogo: un clic directo sobre él es un clic en el fondo. */
  protected closeFromBackdrop(event: Event): void {
    const dialog = this.dialog().nativeElement;
    if (event.target === dialog) {
      dialog.close();
    }
  }
}

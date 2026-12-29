import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { LeaveGame } from '../leave-game/leave-game';

/**
 * Avisa cuando el service worker ya descargó una versión nueva. Nunca recarga por su cuenta,
 * porque eso borraría la partida en curso.
 */
@Component({
  selector: 'app-update-notice',
  template: `
    <!-- El contenedor existe siempre para que los lectores de pantalla anuncien el aviso. -->
    <div role="status">
      @if (visible()) {
        <div class="mx-auto mb-4 flex w-[calc(100%-2rem)] max-w-[720px] flex-col gap-3 card p-4 shadow-lg sm:flex-row sm:items-center">
          <p class="mb-0 flex-1 text-sm leading-6 text-ink">
            <strong>Hay una versión nueva.</strong> Si actualizas ahora, se reinicia la partida en curso.
          </p>
          <div class="flex gap-3">
            <button class="flex-1 btn-primary" type="button" (click)="update()">Actualizar</button>
            <button class="flex-1 whitespace-nowrap btn-secondary" type="button" (click)="visible.set(false)">Ahora no</button>
          </div>
        </div>
      }
    </div>
  `,
  host: { class: 'sticky bottom-0 z-10 flow-root' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpdateNotice {
  protected readonly visible = signal(false);
  private readonly document = inject(DOCUMENT);
  private readonly leaveGame = inject(LeaveGame);

  constructor() {
    const updates = inject(SwUpdate);
    if (!updates.isEnabled) {
      return;
    }

    const subscription = updates.versionUpdates.subscribe((event) => {
      if (event.type === 'VERSION_READY') {
        this.visible.set(true);
      }
    });
    // Instalada en el celular, la aplicación puede pasar días abierta: se busca una versión nueva
    // cada vez que vuelve a primer plano. Sin conexión, la búsqueda falla y no pasa nada.
    const onVisibilityChange = () => {
      if (this.document.visibilityState === 'visible') {
        updates.checkForUpdate().catch(() => undefined);
      }
    };
    this.document.addEventListener('visibilitychange', onVisibilityChange);
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      this.document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  protected update(): void {
    // El aviso ya dice que se reinicia la partida: el navegador no debe preguntarlo otra vez.
    this.leaveGame.skipReloadWarning();
    this.document.location.reload();
  }
}

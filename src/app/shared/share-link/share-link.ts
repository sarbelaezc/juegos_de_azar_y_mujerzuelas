import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

/**
 * Botón para compartir el enlace del sitio: abre el menú de compartir del dispositivo o, si no
 * existe, copia el enlace.
 */
@Component({
  selector: 'app-share-link',
  template: `
    <button class="btn-secondary" type="button" (click)="share()">Compartir con el grupo</button>
    <p class="mb-0 mt-3 min-h-6 break-words text-sm text-muted" role="status">{{ message() }}</p>
  `,
  host: { class: 'block text-center' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShareLink {
  protected readonly message = signal('');
  private readonly document = inject(DOCUMENT);

  protected async share(): Promise<void> {
    const url = new URL('/', this.document.location.href).href;
    const navigator = this.document.defaultView?.navigator;
    this.message.set('');

    if (typeof navigator?.share === 'function') {
      try {
        await navigator.share({
          title: 'Juegos de reunión',
          text: 'Juguemos Charadas o Impostor con un solo celular.',
          url,
        });
        return;
      } catch (error) {
        // Cerrar el menú sin compartir no es un error; ante cualquier otro, se copia el enlace.
        if ((error as Error | undefined)?.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator!.clipboard.writeText(url);
      this.message.set('Enlace copiado. Pégalo en el chat del grupo.');
    } catch {
      this.message.set(`Copia este enlace: ${url}`);
    }
  }
}

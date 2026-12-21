import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, effect, inject } from '@angular/core';

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

interface WakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

/**
 * Mantiene la pantalla encendida mientras se cumpla una condición, por ejemplo mientras el
 * dispositivo pasa de mano en mano. Si el navegador no admite la Wake Lock API, no hace nada.
 */
@Injectable({ providedIn: 'root' })
export class ScreenWakeLock {
  private readonly document = inject(DOCUMENT);

  /** Debe llamarse en un contexto de inyección (por ejemplo, el constructor de un componente). */
  keepAwakeWhile(active: () => boolean): void {
    const destroyRef = inject(DestroyRef);
    let wanted = false;
    let sentinel: Promise<WakeLockSentinelLike | null> | null = null;

    const acquire = () => {
      const wakeLock = (this.document.defaultView?.navigator as { wakeLock?: WakeLockLike })
        .wakeLock;
      if (wakeLock) {
        sentinel ??= wakeLock.request('screen').catch(() => null);
      }
    };
    const release = () => {
      const current = sentinel;
      sentinel = null;
      void current?.then((lock) => lock?.release()).catch(() => undefined);
    };
    // El navegador libera el bloqueo al ocultar la pestaña; se pide de nuevo al volver.
    const onVisibilityChange = () => {
      if (this.document.visibilityState === 'visible' && wanted) {
        sentinel = null;
        acquire();
      }
    };

    this.document.addEventListener('visibilitychange', onVisibilityChange);
    effect(() => {
      wanted = active();
      if (wanted) {
        acquire();
      } else {
        release();
      }
    });
    destroyRef.onDestroy(() => {
      wanted = false;
      this.document.removeEventListener('visibilitychange', onVisibilityChange);
      release();
    });
  }
}

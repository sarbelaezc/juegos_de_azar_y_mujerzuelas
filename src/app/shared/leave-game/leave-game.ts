import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { CanDeactivateFn, NavigationSkipped, Router } from '@angular/router';

/**
 * Pide confirmación antes de perder una partida en curso. Dentro de la aplicación pregunta
 * LeaveGameDialog; al recargar o cerrar la página, el propio navegador.
 */
@Injectable({ providedIn: 'root' })
export class LeaveGame {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly askingState = signal(false);
  private playing = false;
  private resolve: ((leave: boolean) => void) | null = null;

  /** Si se está esperando la respuesta de quien juega. */
  readonly asking = this.askingState.asReadonly();

  constructor() {
    // «Atrás» y luego «adelante» con la pregunta abierta: ya no hay salida que confirmar.
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationSkipped && this.askingState()) {
        this.answer(false);
      }
    });
  }

  /** Debe llamarse en un contexto de inyección (por ejemplo, el constructor de un componente). */
  confirmWhile(playing: () => boolean): void {
    effect(() => this.setPlaying(playing()));
    inject(DestroyRef).onDestroy(() => this.setPlaying(false));
  }

  /** Resuelve si se puede salir; sin partida en curso, de inmediato. */
  confirm(): boolean | Promise<boolean> {
    if (!this.playing) {
      return true;
    }
    this.resolve?.(false);
    this.askingState.set(true);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(leave: boolean): void {
    this.askingState.set(false);
    this.resolve?.(leave);
    this.resolve = null;
  }

  /** Para recargas que ya avisaron por su cuenta que la partida se pierde. */
  skipReloadWarning(): void {
    this.window?.removeEventListener('beforeunload', this.onBeforeUnload);
  }

  private setPlaying(playing: boolean): void {
    this.playing = playing;
    if (playing) {
      this.window?.addEventListener('beforeunload', this.onBeforeUnload);
    } else {
      this.skipReloadWarning();
    }
  }

  private readonly onBeforeUnload = (event: Event) => event.preventDefault();
}

export const confirmLeavingGame: CanDeactivateFn<unknown> = () => inject(LeaveGame).confirm();

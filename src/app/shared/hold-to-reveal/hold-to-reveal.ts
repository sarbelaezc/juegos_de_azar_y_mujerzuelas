import { Directive, output } from '@angular/core';

const VIBRATION_MS = 30;
const ACTIVATION_KEYS = new Set([' ', 'Enter']);

/**
 * Emits `holdStart` while a pointer (primary button) or Space/Enter holds the element,
 * with a short vibration where supported, and `holdEnd` as soon as the hold is released, cancelled, leaves, or loses focus.
 */
@Directive({
  selector: '[appHoldToReveal]',
  host: {
    class: 'reveal-card',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointerup)': 'end()',
    '(pointercancel)': 'end()',
    '(pointerleave)': 'end()',
    '(lostpointercapture)': 'end()',
    '(keydown)': 'onKeyDown($event)',
    '(keyup)': 'onKeyUp($event)',
    '(blur)': 'end()',
  },
})
export class HoldToReveal {
  readonly holdStart = output<void>();
  readonly holdEnd = output<void>();

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }

    event.preventDefault();
    const target = event.currentTarget;
    if (
      typeof event.pointerId === 'number' &&
      target instanceof HTMLElement &&
      typeof target.setPointerCapture === 'function'
    ) {
      target.setPointerCapture(event.pointerId);
    }
    navigator.vibrate?.(VIBRATION_MS);
    this.holdStart.emit();
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (!ACTIVATION_KEYS.has(event.key)) {
      return;
    }

    event.preventDefault();
    // Una tecla que ya venía presionada desde otro control no debe revelar la tarjeta.
    if (!event.repeat) {
      this.holdStart.emit();
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (ACTIVATION_KEYS.has(event.key)) {
      this.end();
    }
  }

  protected end(): void {
    this.holdEnd.emit();
  }
}

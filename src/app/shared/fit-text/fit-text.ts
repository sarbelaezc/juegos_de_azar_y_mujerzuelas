import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

const MAX_REM = 8;
const MIN_REM = 1;
const STEP_REM = 0.25;
/** El navegador redondea los anchos que informa; sin margen, una palabra justa podría partirse. */
const MARGIN_PX = 2;

/**
 * Da al texto el mayor tamaño con el que cabe en su contenedor sin partir palabras, y lo ajusta
 * si el contenedor cambia (por ejemplo, al girar el celular). El contenedor debe tener un tamaño
 * que no dependa del texto.
 */
@Directive({ selector: '[appFitText]' })
export class FitText {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.fit();
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => this.fit());
        observer.observe(this.element.parentElement!);
        destroyRef.onDestroy(() => observer.disconnect());
      }
    });
  }

  private fit(): void {
    const { style } = this.element;
    const box = this.element.parentElement!;
    style.maxWidth = `${box.clientWidth - MARGIN_PX}px`;
    style.overflowWrap = 'normal';
    let size = MAX_REM;
    style.fontSize = `${size}rem`;
    while (
      size > MIN_REM &&
      (this.element.scrollWidth > this.element.clientWidth ||
        this.element.offsetHeight > box.clientHeight)
    ) {
      size -= STEP_REM;
      style.fontSize = `${size}rem`;
    }
    style.maxWidth = '';
    // Con el tamaño mínimo es preferible partir una palabra a que se salga.
    style.overflowWrap = '';
  }
}

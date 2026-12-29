import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';

const MAX_REM = 8;
const MIN_REM = 1.5;
const STEP_REM = 0.25;

/**
 * Al aparecer, da al texto el mayor tamaño con el que cabe en su contenedor sin partir palabras.
 * El contenedor debe tener un tamaño que no dependa del texto.
 */
@Directive({ selector: '[appFitText]' })
export class FitText {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const box = element.parentElement!;
      element.style.overflowWrap = 'normal';
      let size = MAX_REM;
      element.style.fontSize = `${size}rem`;
      while (
        size > MIN_REM &&
        (element.scrollWidth > box.clientWidth || element.offsetHeight > box.clientHeight)
      ) {
        size -= STEP_REM;
        element.style.fontSize = `${size}rem`;
      }
      // Con el tamaño mínimo es preferible partir una palabra a que se salga.
      element.style.overflowWrap = '';
    });
  }
}

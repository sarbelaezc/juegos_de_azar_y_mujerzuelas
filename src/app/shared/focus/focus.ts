import { DOCUMENT } from '@angular/common';
import { ElementRef, Injector, afterNextRender, effect, inject } from '@angular/core';

/**
 * Atributo que marca, dentro de cada etapa de un juego, el elemento que recibe el foco cuando se
 * llega a esa etapa: normalmente su título.
 */
export const STAGE_FOCUS_SELECTOR = '[data-stage-focus]';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Enfoca un elemento; si no es interactivo, lo hace enfocable solo por código (tabindex -1). */
export function focusElement(element: Element | null, options?: FocusOptions): void {
  if (!(element instanceof HTMLElement)) {
    return;
  }
  if (!element.matches(FOCUSABLE)) {
    element.setAttribute('tabindex', '-1');
  }
  element.focus(options);
}

/**
 * Enfoca un elemento desplazando la página lo justo para verlo. El desplazamiento propio de
 * focus() lo centra y puede cortar lo que tiene al lado.
 */
export function focusInPlace(element: Element | null | undefined): void {
  focusElement(element ?? null, { preventScroll: true });
  element?.scrollIntoView?.({ block: 'nearest' });
}

/**
 * Cada vez que cambia `stage`, lleva el foco a la etapa nueva (WCAG 2.4.3): así quien usa
 * teclado o lector de pantalla no queda al principio de la página cuando desaparece el botón que
 * pulsó. La primera etapa no mueve el foco. Debe llamarse en un contexto de inyección.
 */
export function focusOnStageChange(stage: () => unknown): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef);
  const injector = inject(Injector);
  let firstStage = true;

  effect(() => {
    stage();
    if (firstStage) {
      firstStage = false;
      return;
    }
    afterNextRender(() => focusElement(host.nativeElement.querySelector(STAGE_FOCUS_SELECTOR)), {
      injector,
    });
  });
}

/** Tras una navegación, lleva el foco al título principal de la página nueva. */
export function focusPageHeading(injector: Injector): void {
  const document = injector.get(DOCUMENT);
  afterNextRender(() => focusElement(document.querySelector('h1')), { injector });
}

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HowToPlay } from './how-to-play';

@Component({
  imports: [HowToPlay],
  template: `<app-how-to-play game="Prueba"><li>Primer paso</li></app-how-to-play>`,
})
class Host {}

describe('HowToPlay', () => {
  it('muestra las reglas al abrir y las quita al cerrar', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const dialog = compiled.querySelector('dialog')!;
    // El DOM de las pruebas puede no implementar el diálogo modal; e2e/how-to-play lo cubre.
    dialog.showModal = vi.fn();
    dialog.close = vi.fn(() => dialog.dispatchEvent(new Event('close')));
    expect(compiled.textContent).not.toContain('Primer paso');

    compiled.querySelector('button')!.click();
    await fixture.whenStable();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(dialog.querySelector('h2')?.textContent).toContain('Cómo se juega Prueba');
    expect(dialog.textContent).toContain('Primer paso');

    dialog.querySelector('button')!.click();
    await fixture.whenStable();
    expect(compiled.textContent).not.toContain('Primer paso');
  });
});

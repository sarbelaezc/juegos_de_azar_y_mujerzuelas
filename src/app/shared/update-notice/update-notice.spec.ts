import { TestBed } from '@angular/core/testing';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { UpdateNotice } from './update-notice';

describe('UpdateNotice', () => {
  async function render(isEnabled = true) {
    const versionUpdates = new Subject<{ type: string }>();
    const checkForUpdate = vi.fn().mockRejectedValue(new Error('sin conexión'));
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: { isEnabled, versionUpdates, checkForUpdate } }],
    });
    const fixture = TestBed.createComponent(UpdateNotice);
    await fixture.whenStable();
    return { fixture, versionUpdates, checkForUpdate, compiled: fixture.nativeElement as HTMLElement };
  }

  it('avisa solo cuando la versión nueva está lista y se puede posponer', async () => {
    const { fixture, versionUpdates, compiled } = await render();
    versionUpdates.next({ type: 'VERSION_DETECTED' });
    await fixture.whenStable();
    expect(compiled.textContent).not.toContain('versión nueva');

    versionUpdates.next({ type: 'VERSION_READY' });
    await fixture.whenStable();
    expect(compiled.querySelector('[role="status"]')?.textContent).toContain('Hay una versión nueva');

    Array.from(compiled.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Ahora no'))
      ?.click();
    await fixture.whenStable();
    expect(compiled.textContent).not.toContain('versión nueva');
  });

  it('busca una versión nueva al volver a primer plano, hasta que se destruye', async () => {
    const { fixture, checkForUpdate } = await render();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(checkForUpdate).toHaveBeenCalledOnce();

    fixture.destroy();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(checkForUpdate).toHaveBeenCalledOnce();
  });

  it('no hace nada sin service worker', async () => {
    const { checkForUpdate } = await render(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(checkForUpdate).not.toHaveBeenCalled();
  });
});

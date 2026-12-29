import { TestBed } from '@angular/core/testing';
import { ShareLink } from './share-link';

describe('ShareLink', () => {
  const url = new URL('/', document.location.href).href;

  function stubNavigator(name: 'share' | 'clipboard', value: unknown): void {
    Object.defineProperty(navigator, name, { value, configurable: true });
  }

  async function clickShare(): Promise<string> {
    const fixture = TestBed.createComponent(ShareLink);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector('button')!.click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return compiled.querySelector('[role="status"]')!.textContent!.trim();
  }

  afterEach(() => {
    delete (navigator as unknown as Record<string, unknown>)['share'];
    delete (navigator as unknown as Record<string, unknown>)['clipboard'];
  });

  it('usa el menú de compartir del dispositivo', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator('share', share);
    expect(await clickShare()).toBe('');
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url }));
  });

  it('no hace nada más si la persona cierra el menú', async () => {
    const writeText = vi.fn();
    stubNavigator('share', vi.fn().mockRejectedValue(new DOMException('', 'AbortError')));
    stubNavigator('clipboard', { writeText });
    expect(await clickShare()).toBe('');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copia el enlace si no hay menú de compartir', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator('share', undefined);
    stubNavigator('clipboard', { writeText });
    expect(await clickShare()).toContain('Enlace copiado');
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it('muestra el enlace si tampoco se puede copiar', async () => {
    stubNavigator('share', undefined);
    stubNavigator('clipboard', undefined);
    expect(await clickShare()).toContain(url);
  });
});

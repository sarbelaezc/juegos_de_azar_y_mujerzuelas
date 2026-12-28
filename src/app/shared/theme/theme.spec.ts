import { TestBed } from '@angular/core/testing';
import { Theme } from './theme';

function fakeDevice(dark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: dark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return (value: boolean) => {
    query.matches = value;
    listeners.forEach((listener) => listener());
  };
}

describe('Theme', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  it('sigue el tema del dispositivo mientras no se elija uno', () => {
    const setDeviceDark = fakeDevice(true);
    const theme = TestBed.inject(Theme);
    expect(theme.current()).toBe('dark');

    setDeviceDark(false);
    TestBed.tick();
    expect(theme.current()).toBe('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
  });

  it('guarda el tema elegido y deja de seguir al dispositivo', () => {
    const setDeviceDark = fakeDevice(false);
    const theme = TestBed.inject(Theme);

    theme.toggle();
    TestBed.tick();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(localStorage.getItem('tema')).toBe('dark');

    setDeviceDark(true);
    setDeviceDark(false);
    expect(theme.current()).toBe('dark');
  });

  it('usa el tema guardado e ignora valores no válidos', () => {
    fakeDevice(false);
    localStorage.setItem('tema', 'dark');
    expect(TestBed.inject(Theme).current()).toBe('dark');

    TestBed.resetTestingModule();
    localStorage.setItem('tema', 'morado');
    expect(TestBed.inject(Theme).current()).toBe('light');
  });

  it('funciona sin matchMedia ni almacenamiento', () => {
    vi.stubGlobal('matchMedia', undefined);
    vi.stubGlobal('localStorage', undefined);
    const theme = TestBed.inject(Theme);
    expect(theme.current()).toBe('light');
    theme.toggle();
    expect(theme.current()).toBe('dark');
    vi.unstubAllGlobals();
  });
});

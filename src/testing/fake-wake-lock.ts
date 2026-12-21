/** Simula navigator.wakeLock para comprobar cuándo se pide y se libera la pantalla encendida. */
export function installFakeWakeLock() {
  const sentinels: { released: boolean }[] = [];
  const request = vi.fn(async (type: string) => {
    const sentinel = {
      type,
      released: false,
      release: vi.fn(async () => {
        sentinel.released = true;
      }),
      addEventListener: vi.fn(),
    };
    sentinels.push(sentinel);
    return sentinel;
  });
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });

  return {
    request,
    /** Hay una pantalla encendida pedida y no liberada. */
    isHeld: () => sentinels.some((sentinel) => !sentinel.released),
    uninstall: () => {
      Reflect.deleteProperty(navigator, 'wakeLock');
    },
  };
}

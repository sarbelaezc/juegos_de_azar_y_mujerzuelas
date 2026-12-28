import { Page, expect, test as base } from '@playwright/test';

/**
 * Página con azar de semilla fija (para que las capturas sean comparables) y registro de las
 * violaciones de la Content-Security-Policy.
 */
export const test = base.extend<{ cspViolations: string[] }>({
  cspViolations: async ({ page }, use) => {
    await page.addInitScript(() => {
      let seed = 42;
      Math.random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      (window as unknown as { cspViolations: string[] }).cspViolations = [];
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { cspViolations: string[] }).cspViolations.push(
          `${event.violatedDirective}: ${event.blockedURI || 'inline'}`,
        );
      });
    });
    await use([]);
  },
});

export { expect };

export async function readCspViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
}

/** Color de fondo de cada tema: si se aplica, la hoja de estilos cargó. */
export const PAGE_BACKGROUND = {
  light: 'rgb(248, 247, 243)',
  dark: 'rgb(24, 25, 20)',
} as const;

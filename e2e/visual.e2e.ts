import { expect, test } from './fixtures';
import { SCREENS, WIDTHS, openScreen } from './screens';

// Regresión visual: detecta cambios de aspecto que las pruebas unitarias no ven, porque no
// cargan el CSS. Si un cambio es intencional, actualiza las referencias (ver README).
for (const screen of SCREENS) {
  for (const width of WIDTHS) {
    test(`${screen.name} a ${width}px se ve igual que la referencia`, async ({ page, cspViolations }) => {
      expect(cspViolations).toEqual([]);
      await openScreen(page, screen, width);
      await expect(page).toHaveScreenshot(`${screen.name}-${width}.png`, { fullPage: true });
    });
  }
}

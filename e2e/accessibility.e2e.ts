import AxeBuilder from '@axe-core/playwright';
import { PAGE_BACKGROUND, expect, readCspViolations, test } from './fixtures';
import { SCREENS, WIDTHS, openScreen } from './screens';

const THEMES = [
  { theme: 'claro', colorScheme: 'light' },
  { theme: 'oscuro', colorScheme: 'dark' },
] as const;

for (const { theme, colorScheme } of THEMES) {
  for (const screen of SCREENS) {
    for (const width of WIDTHS) {
      test(`${screen.name} a ${width}px en tema ${theme}: accesible, sin desbordes ni bloqueos de CSP`, async ({
        page,
        cspViolations,
      }) => {
        await page.emulateMedia({ colorScheme });
        await openScreen(page, screen, width);

        expect(
          await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
          'la hoja de estilos debe cargar',
        ).toBe(PAGE_BACKGROUND[colorScheme]);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, 'no debe haber desplazamiento horizontal').toBe(0);

        expect([...cspViolations, ...(await readCspViolations(page))]).toEqual([]);

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(
          violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`),
        ).toEqual([]);
      });
    }
  }
}

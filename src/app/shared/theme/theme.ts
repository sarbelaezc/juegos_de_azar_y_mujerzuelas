import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type ThemeName = 'light' | 'dark';

/** La misma clave que lee public/theme.js antes de que cargue la aplicación. */
const THEME_KEY = 'tema';

/** Color de la barra del navegador: el de `--color-page` en styles.css. */
const PAGE_COLORS: Record<ThemeName, string> = { light: '#f8f7f3', dark: '#181914' };

/** Tema de la aplicación: el elegido por la persona o, si no ha elegido, el del dispositivo. */
@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly chosen = signal<ThemeName | null>(readSavedTheme());
  private readonly deviceIsDark = signal(false);

  readonly current = computed<ThemeName>(
    () => this.chosen() ?? (this.deviceIsDark() ? 'dark' : 'light'),
  );

  constructor() {
    const query = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
    if (query) {
      const update = () => this.deviceIsDark.set(query.matches);
      update();
      query.addEventListener('change', update);
      inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    }

    effect(() => {
      const theme = this.current();
      this.document.documentElement.dataset['theme'] = theme;
      for (const meta of this.document.querySelectorAll('meta[name="theme-color"]')) {
        meta.setAttribute('content', PAGE_COLORS[theme]);
      }
    });
  }

  toggle(): void {
    const theme = this.current() === 'dark' ? 'light' : 'dark';
    this.chosen.set(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Sin almacenamiento disponible: el tema dura hasta cerrar la página.
    }
  }
}

function readSavedTheme(): ThemeName | null {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

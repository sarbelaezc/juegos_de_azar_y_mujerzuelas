import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type GameIconName = 'charadas' | 'impostor';

/** Ícono de cada juego: decorativo, toma el color del texto y el tamaño que se le dé. */
@Component({
  selector: 'app-game-icon',
  template: `
    <svg
      class="size-full"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('charadas') {
          <!-- Alguien haciendo mímica, con los brazos en movimiento. -->
          <circle cx="12" cy="5" r="2.4" />
          <path d="M5.5 7.5 9 11h6l3.5-3.5M12 11v4.5M8.5 21l3.5-5.5 3.5 5.5" />
          <path d="M2.5 6.2 3.6 4M21.5 6.2 20.4 4" />
        }
        @case ('impostor') {
          <!-- Una cara con antifaz. -->
          <circle cx="12" cy="12" r="9.2" />
          <path
            fill="currentColor"
            stroke="none"
            fill-rule="evenodd"
            d="M3.4 9.6c3-1.5 5.900-1.300 8.600.3 2.700-1.600 5.600-1.800 8.600-.3.2 3.200-1.700 5.400-4.300 5.400-1.900 0-3.200-1-4.300-2.300C10.900 14 9.600 15 7.700 15c-2.600 0-4.500-2.200-4.300-5.400Zm4.300 1.200a1.700 1.200 0 1 0 0 2.400 1.700 1.200 0 1 0 0-2.400Zm8.600 0a1.700 1.200 0 1 0 0 2.400 1.700 1.200 0 1 0 0-2.400Z"
          />
          <path d="M10 18h4" />
        }
      }
    </svg>
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameIcon {
  readonly name = input.required<GameIconName>();
}

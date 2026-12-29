import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShareLink } from '../../shared/share-link/share-link';
import { SiteHeader } from '../../shared/site-header/site-header';

interface GameCard {
  name: string;
  description: string;
  icon: string;
  status: string;
  route: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, SiteHeader, ShareLink],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly games: readonly GameCard[] = [
    {
      name: 'Charadas',
      description: 'Actúa, ríete y deja que los demás adivinen.',
      icon: '🎭',
      status: '2+ jugadores',
      route: '/charadas',
    },
    {
      name: 'Impostor',
      description: 'Descubran quién no sabe la palabra secreta.',
      icon: '🕵️',
      status: '3–12 jugadores',
      route: '/impostor',
    },
  ];
  protected readonly gameCountLabel = `${String(this.games.length).padStart(2, '0')} juegos`;
}

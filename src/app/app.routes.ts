import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Juegos de reunión',
    loadComponent: () => import('./features/home/home').then((module) => module.Home),
  },
  {
    path: 'charadas',
    title: 'Charadas · Juegos de reunión',
    loadComponent: () =>
      import('./features/charadas/charadas').then((module) => module.Charadas),
  },
  {
    path: 'impostor',
    title: 'Impostor · Juegos de reunión',
    loadComponent: () =>
      import('./features/impostor/impostor').then((module) => module.Impostor),
  },
  {
    path: '**',
    redirectTo: '',
  },
];

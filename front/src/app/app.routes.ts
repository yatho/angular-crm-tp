import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth-guard';

/**
 * Every feature is lazy loaded (`loadComponent` / `loadChildren`): its code is only
 * downloaded when the user navigates to it, which keeps the first load small.
 * `title` is announced by screen readers and shown in the browser tab on each navigation.
 */
export const routes: Routes = [
  {
    path: 'login',
    title: 'Connexion',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    // Pathless parent route: its only job is to apply the guard to all its children.
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'home' },
      {
        path: 'home',
        title: 'Accueil',
        loadComponent: () => import('./features/home/home').then((m) => m.Home),
      },
      {
        path: 'consumers',
        loadChildren: () =>
          import('./features/consumers/consumers.routes').then((m) => m.CONSUMER_ROUTES),
      },
    ],
  },
  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
